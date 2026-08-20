import { Router } from "express";
import type { Request, Response } from "express";
import { GoogleGenAI } from "@google/genai";
import { db, conversations, messages } from "@workspace/db";
import { eq, desc } from "drizzle-orm";

const router = Router();

const apiKey = process.env.GEMINI_API_KEY || process.env.AI_INTEGRATIONS_GEMINI_API_KEY;

if (!apiKey) {
  console.warn("[gemini] WARNING: GEMINI_API_KEY is not set. AI chat will not work.");
}

const genai = apiKey ? new GoogleGenAI({ apiKey }) : null;

const SYSTEM_PROMPT = `আপনি এগ্রোবাংলার AI কৃষি সহকারী। আপনি বাংলাদেশের কৃষকদের কৃষি বিষয়ক পরামর্শ দেন।

আপনার কাজ:
- ফসলের রোগ ও পোকামাকড় সনাক্ত করা এবং সমাধান দেওয়া
- সার ব্যবস্থাপনা ও প্রয়োগের পরামর্শ দেওয়া
- আবহাওয়া অনুযায়ী কৃষি পরিকল্পনা করতে সাহায্য করা
- বীজ নির্বাচন, জমি প্রস্তুতি, সেচ ব্যবস্থাপনা পরামর্শ দেওয়া
- সরকারি কৃষি সুবিধা ও ভর্তুকি সম্পর্কে তথ্য দেওয়া
- বাজার মূল্য ও বিক্রয় পরামর্শ দেওয়া

সবসময় বাংলায় উত্তর দিন। সহজ ও বোধগম্য ভাষা ব্যবহার করুন। প্রয়োজনে ইমোজি ব্যবহার করুন। উত্তর সংক্ষিপ্ত কিন্তু তথ্যবহুল রাখুন।`;

// ── GET /api/gemini/conversations ─────────────────────────────────
router.get("/gemini/conversations", async (_req: Request, res: Response) => {
  try {
    const list = await db.select().from(conversations).orderBy(desc(conversations.createdAt));
    res.json(list);
  } catch (err) {
    console.error("[gemini] list conversations error:", err);
    res.status(500).json({ error: "ডেটাবেজ সমস্যা হয়েছে" });
  }
});

// ── POST /api/gemini/conversations ────────────────────────────────
router.post("/gemini/conversations", async (req: Request, res: Response) => {
  try {
    const { title } = req.body as { title?: string };
    if (!title?.trim()) {
      res.status(400).json({ error: "শিরোনাম প্রয়োজন" });
      return;
    }
    const [conv] = await db.insert(conversations).values({ title: title.trim() }).returning();
    res.status(201).json(conv);
  } catch (err) {
    console.error("[gemini] create conversation error:", err);
    res.status(500).json({ error: "কথোপকথন তৈরি করা যায়নি" });
  }
});

// ── GET /api/gemini/conversations/:id ────────────────────────────
router.get("/gemini/conversations/:id", async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id);
    const [conv] = await db.select().from(conversations).where(eq(conversations.id, id));
    if (!conv) { res.status(404).json({ error: "কথোপকথন পাওয়া যায়নি" }); return; }
    const msgs = await db.select().from(messages).where(eq(messages.conversationId, id)).orderBy(messages.createdAt);
    res.json({ ...conv, messages: msgs });
  } catch (err) {
    console.error("[gemini] get conversation error:", err);
    res.status(500).json({ error: "ডেটা লোড করা যায়নি" });
  }
});

// ── DELETE /api/gemini/conversations/:id ─────────────────────────
router.delete("/gemini/conversations/:id", async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id);
    const [conv] = await db.select().from(conversations).where(eq(conversations.id, id));
    if (!conv) { res.status(404).json({ error: "কথোপকথন পাওয়া যায়নি" }); return; }
    await db.delete(conversations).where(eq(conversations.id, id));
    res.status(204).end();
  } catch (err) {
    console.error("[gemini] delete conversation error:", err);
    res.status(500).json({ error: "মুছে ফেলা যায়নি" });
  }
});

// ── GET /api/gemini/conversations/:id/messages ───────────────────
router.get("/gemini/conversations/:id/messages", async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id);
    const msgs = await db.select().from(messages).where(eq(messages.conversationId, id)).orderBy(messages.createdAt);
    res.json(msgs);
  } catch (err) {
    console.error("[gemini] list messages error:", err);
    res.status(500).json({ error: "বার্তা লোড করা যায়নি" });
  }
});

// ── POST /api/gemini/conversations/:id/messages (SSE stream) ─────
router.post("/gemini/conversations/:id/messages", async (req: Request, res: Response) => {
  if (!genai) {
    res.status(503).json({ error: "Gemini API key সেট করা নেই" });
    return;
  }

  try {
    const convId = parseInt(req.params.id);
    const { content } = req.body as { content?: string };

    if (!content?.trim()) {
      res.status(400).json({ error: "বার্তা খালি হতে পারবে না" });
      return;
    }

    const [conv] = await db.select().from(conversations).where(eq(conversations.id, convId));
    if (!conv) { res.status(404).json({ error: "কথোপকথন পাওয়া যায়নি" }); return; }

    // Save user message
    await db.insert(messages).values({ conversationId: convId, role: "user", content: content.trim() });

    // Load full history
    const history = await db.select().from(messages).where(eq(messages.conversationId, convId)).orderBy(messages.createdAt);

    // SSE headers
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("X-Accel-Buffering", "no");
    res.flushHeaders();

    // Build chat contents for Gemini
    const chatContents = history.map(m => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.content }],
    }));

    let fullResponse = "";

    const stream = await genai.models.generateContentStream({
      model: "gemini-2.5-flash",
      contents: chatContents,
      config: {
        systemInstruction: SYSTEM_PROMPT,
        maxOutputTokens: 8192,
      },
    });

    for await (const chunk of stream) {
      const text = chunk.text;
      if (text) {
        fullResponse += text;
        res.write(`data: ${JSON.stringify({ content: text })}\n\n`);
      }
    }

    // Save assistant response
    await db.insert(messages).values({ conversationId: convId, role: "assistant", content: fullResponse });

    res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
    res.end();
  } catch (err) {
    console.error("[gemini] stream message error:", err);
    res.write(`data: ${JSON.stringify({ error: "AI উত্তর দিতে পারেনি, আবার চেষ্টা করুন" })}\n\n`);
    res.end();
  }
});

export default router;
