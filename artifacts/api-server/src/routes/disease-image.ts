import { Router } from "express";
import multer from "multer";
import { GoogleGenAI } from "@google/genai";

const router = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 20 * 1024 * 1024 } });

const geminiApiKeys = [
  process.env.GEMINI_API_KEY,
  process.env.GEMINI_API_BACKUP_KEY,
].filter((key): key is string => Boolean(key));

// Keep an empty-key client for a clear API error if neither secret exists.
// Never log or return the actual key values.
const geminiClients = (geminiApiKeys.length ? geminiApiKeys : [""])
  .map(apiKey => new GoogleGenAI({ apiKey }));

const GEMINI_PROMPT = `You are an expert agricultural plant disease diagnostician with deep knowledge of crop diseases in Bangladesh and South Asia.

Analyze this plant/crop image carefully. Respond ONLY with a valid JSON object — no markdown, no extra text, no code fences.

{
  "isPlant": true,
  "cropType": "rice",
  "cropTypeBn": "ধান",
  "diseaseName": "Scientific and common name in English",
  "diseaseNameBn": "রোগের নাম বাংলায়",
  "severity": "low",
  "confidence": 0.87,
  "symptoms": "Detailed symptoms in English",
  "symptomsBn": "বিস্তারিত লক্ষণ বাংলায়",
  "treatment": "Treatment in English with specific fungicide/pesticide names and doses",
  "treatmentBn": "বিস্তারিত প্রতিকার বাংলায় — নির্দিষ্ট ওষুধের নাম ও মাত্রা সহ",
  "additionalInfo": "Extra advice in English",
  "additionalInfoBn": "অতিরিক্ত পরামর্শ বাংলায়",
  "colorAnalysis": { "green": 45, "brown": 25, "yellow": 15, "white": 10, "dark": 5 },
  "dominantColor": "green"
}

Rules:
- severity must be exactly "low", "medium", or "high"
- confidence is a decimal 0.0 to 1.0
- colorAnalysis values are integers 0-100 (roughly summing to 100)
- dominantColor must be one of: green, brown, yellow, white, dark
- If NOT a plant: isPlant=false, diseaseName="Not a plant image", diseaseNameBn="উদ্ভিদের ছবি নয়", severity="low", cropType="unknown", cropTypeBn="অজানা"
- If plant is HEALTHY: diseaseName="Healthy Plant", diseaseNameBn="সুস্থ গাছ", severity="low", confidence=0.95
- Include exact fungicide names, dose (g/L or ml/L), and frequency in treatment`;

interface DiseaseResult {
  id: number; cropType: string; cropTypeBn: string;
  diseaseName: string; diseaseNameBn: string;
  severity: string; treatment: string; treatmentBn: string;
  symptoms: string; symptomsBn: string; confidence: number;
  dominantColor: string;
  colorAnalysis: { green: number; brown: number; yellow: number; white: number; dark: number };
  detectedAt: string; additionalInfo: string; additionalInfoBn: string;
  analyzedBy: "ai";
}

const imageHistory: DiseaseResult[] = [];
let nextImgId = 1;

router.post("/disease/detect-image", upload.single("image"), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: "ছবি দেওয়া হয়নি" });
  }

  const imageData = req.file.buffer.toString("base64");
  const mimeType = req.file.mimetype as "image/jpeg" | "image/png" | "image/webp";

  // gemini-1.5-flash is no longer available on the configured API version.
  // Keep the current vision-capable model first, with a legacy fallback only
  // for transient quota/model availability issues.
  const MODELS = ["gemini-2.5-flash", "gemini-2.0-flash"];
  let lastError: any = null;

  for (let clientIndex = 0; clientIndex < geminiClients.length; clientIndex++) {
    const ai = geminiClients[clientIndex];
    for (const model of MODELS) {
      try {
      // @google/genai SDK-এর সঠিক এবং সুপার-ফাস্ট ফরম্যাট
      const response = await ai.models.generateContent({
        model: model,
        contents: [
          GEMINI_PROMPT,
          {
            inlineData: {
              mimeType: mimeType,
              data: imageData
            }
          }
        ],
        config: {
          temperature: 0.2 // স্পিড বাড়ানোর জন্য ক্রিয়েটিভিটি কিছুটা কমানো হলো
        }
      });

      const responseText = response.text?.trim() ?? "";
      if (!responseText) throw new Error("Empty response");

      let parsed: any;
      try {
        const jsonMatch = responseText.match(/\{[\s\S]*\}/);
        parsed = JSON.parse(jsonMatch ? jsonMatch[0] : responseText);
      } catch {
        throw new Error("JSON parse failed: " + responseText.slice(0, 200));
      }

      const ca = parsed.colorAnalysis ?? {};
      const colorAnalysis = {
        green:  Math.min(100, Math.max(0, Math.round(Number(ca.green)  || 40))),
        brown:  Math.min(100, Math.max(0, Math.round(Number(ca.brown)  || 20))),
        yellow: Math.min(100, Math.max(0, Math.round(Number(ca.yellow) || 15))),
        white:  Math.min(100, Math.max(0, Math.round(Number(ca.white)  || 15))),
        dark:   Math.min(100, Math.max(0, Math.round(Number(ca.dark)   || 10))),
      };

      const result: DiseaseResult = {
        id: nextImgId++,
        cropType:       parsed.cropType    || "unknown",
        cropTypeBn:     parsed.cropTypeBn  || "অজানা",
        diseaseName:    parsed.diseaseName    || "Unknown Disease",
        diseaseNameBn:  parsed.diseaseNameBn  || "অজানা রোগ",
        severity: ["low", "medium", "high"].includes(parsed.severity) ? parsed.severity : "medium",
        treatment:      parsed.treatment      || "",
        treatmentBn:    parsed.treatmentBn    || "",
        symptoms:       parsed.symptoms       || "",
        symptomsBn:     parsed.symptomsBn     || "",
        additionalInfo:   parsed.additionalInfo   || "",
        additionalInfoBn: parsed.additionalInfoBn || "",
        confidence: Math.min(1, Math.max(0, Number(parsed.confidence) || 0.85)),
        dominantColor: parsed.dominantColor || "green",
        colorAnalysis,
        detectedAt: new Date().toISOString(),
        analyzedBy: "ai",
      };

      imageHistory.unshift(result);
      if (imageHistory.length > 50) imageHistory.pop();

      return res.json(result);
    } catch (err: any) {
      lastError = err;
      const msg = String(err?.message ?? "");
      const isQuota = msg.includes("429") || msg.includes("quota") || msg.includes("RESOURCE_EXHAUSTED");
      const isModelUnavailable = msg.includes("404") || msg.includes("NOT_FOUND") || msg.includes("not found");
      const isAuthenticationError = msg.includes("401") || msg.includes("403") ||
        msg.includes("UNAUTHENTICATED") || msg.toLowerCase().includes("api key");
      if (!isQuota && !isModelUnavailable && !isAuthenticationError) break;
      req.log.warn(
        { clientIndex, model, errorType: isAuthenticationError ? "authentication" : isQuota ? "quota" : "model_unavailable" },
        isAuthenticationError ? "Gemini key failed, trying backup key" :
          isQuota ? "Quota hit, trying next Gemini key/model" : "Model unavailable, trying next model",
      );
      // Authentication failure means this key cannot work; move to the next key.
      if (isAuthenticationError) break;
      }
    }
  }

  // All models failed
  req.log.error(lastError, "All AI models failed");
  const msg = String(lastError?.message ?? "");
  if (msg.includes("429") || msg.includes("quota") || msg.includes("RESOURCE_EXHAUSTED")) {
    return res.status(429).json({ error: "AI সার্ভার এখন ব্যস্ত। ৩০ সেকেন্ড পর আবার চেষ্টা করুন।" });
  }
  res.status(500).json({ error: "ছবি বিশ্লেষণ ব্যর্থ হয়েছে। আবার চেষ্টা করুন।" });
});

router.get("/disease/image-history", (_req, res) => {
  res.json(imageHistory);
});

export default router;
