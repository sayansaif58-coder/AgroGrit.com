import { Router } from "express";

const router = Router();

interface UsageEvent {
  feature: string;
  action: string;
  device: "mobile" | "desktop" | "unknown";
  timestamp: string;
}

const usageLog: UsageEvent[] = [];

const FEATURE_LABELS: Record<string, string> = {
  disease_image:   "রোগ নির্ণয় (ছবি)",
  disease_text:    "রোগ নির্ণয় (লক্ষণ)",
  ai_chat:         "AI কৃষি সহকারী",
  marketplace:     "কৃষি বাজার",
  marketplace_order: "অর্ডার প্রদান",
  crop_calendar:   "ফসল ক্যালেন্ডার",
  fertilizer:      "সার নির্দেশিকা",
  crop_recommend:  "ফসল সুপারিশ",
  agro_map:        "কৃষি মানচিত্র",
  weather:         "আবহাওয়া",
};

router.post("/usage/log", (req, res) => {
  const { feature, action = "view", device = "unknown" } = req.body;
  if (!feature) return res.status(400).json({ error: "feature required" });

  usageLog.unshift({
    feature,
    action,
    device,
    timestamp: new Date().toISOString(),
  });

  // Keep last 500 events
  if (usageLog.length > 500) usageLog.splice(500);

  res.json({ ok: true });
});

router.get("/usage/stats", (_req, res) => {
  const counts: Record<string, number> = {};
  const deviceCounts: Record<string, number> = { mobile: 0, desktop: 0, unknown: 0 };
  const hourly: Record<string, number> = {};

  usageLog.forEach(e => {
    counts[e.feature] = (counts[e.feature] || 0) + 1;
    deviceCounts[e.device] = (deviceCounts[e.device] || 0) + 1;
    const hour = new Date(e.timestamp).getHours();
    const label = `${hour}:00`;
    hourly[label] = (hourly[label] || 0) + 1;
  });

  // Build sorted feature list
  const features = Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .map(([key, count]) => ({ key, label: FEATURE_LABELS[key] ?? key, count }));

  // Last 20 events
  const recent = usageLog.slice(0, 20).map(e => ({
    ...e,
    label: FEATURE_LABELS[e.feature] ?? e.feature,
  }));

  // Today's count
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const todayCount = usageLog.filter(e => new Date(e.timestamp) >= todayStart).length;

  res.json({
    total: usageLog.length,
    todayCount,
    features,
    deviceCounts,
    recent,
  });
});

export default router;
