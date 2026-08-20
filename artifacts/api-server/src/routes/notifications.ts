import { Router } from "express";

const router = Router();

const BASE_NOTIFICATIONS = [
  {
    id: 1,
    category: "disease",
    title: "রোগ সতর্কতা",
    body: "ধান ব্লাস্ট রোগের প্রাদুর্ভাব ময়মনসিংহে বাড়ছে — দ্রুত ট্রাইসাইক্লাজোল স্প্রে করুন",
    district: "ময়মনসিংহ",
    severity: "high",
    read: false,
  },
  {
    id: 2,
    category: "crop",
    title: "ফসল পরামর্শ",
    body: "এখন বোরো ধান রোপণের উপযুক্ত সময়। সার প্রয়োগ করুন সঠিক মাত্রায়।",
    district: "সারা দেশ",
    severity: "info",
    read: false,
  },
  {
    id: 3,
    category: "market",
    title: "বাজারদর আপডেট",
    body: `ধানের বাজার মূল্য আজ ৳${(28 + Math.floor(Math.random() * 5))}/কেজি — গত সপ্তাহের চেয়ে ৳৩ বেশি`,
    district: "সারা দেশ",
    severity: "info",
    read: false,
  },
  {
    id: 4,
    category: "weather",
    title: "আবহাওয়া সতর্কতা",
    body: "আগামী ৪৮ ঘণ্টায় ভারী বৃষ্টির সম্ভাবনা। ফসল সংগ্রহ করে নিন।",
    district: "উপকূলীয় অঞ্চল",
    severity: "warning",
    read: false,
  },
  {
    id: 5,
    category: "community",
    title: "নতুন উত্তর",
    body: "আপনার প্রশ্নে বিশেষজ্ঞ কৃষিবিদ ড. মাহমুদ হোসেন উত্তর দিয়েছেন",
    district: null,
    severity: "info",
    read: true,
  },
  {
    id: 6,
    category: "iot",
    title: "সেন্সর সতর্কতা",
    body: `মাটির আর্দ্রতা কম — বর্তমান মাত্রা ${(38 + Math.floor(Math.random() * 8))}%। সেচ প্রয়োজন।`,
    district: null,
    severity: "warning",
    read: false,
  },
  {
    id: 7,
    category: "government",
    title: "সরকারি ঘোষণা",
    body: "কৃষি ভর্তুকি আবেদনের শেষ তারিখ আগামী ১৫ তারিখ। এখনই আবেদন করুন।",
    district: "সারা দেশ",
    severity: "info",
    read: true,
  },
];

router.get("/notifications", (_req, res) => {
  const now = Date.now();
  const notifications = BASE_NOTIFICATIONS.map((n, i) => {
    const minutesAgo = [3, 47, 120, 8, 1440, 25, 2880];
    const mins = minutesAgo[i] ?? 60;
    let time: string;
    if (mins < 60) time = `${mins} মিনিট আগে`;
    else if (mins < 1440) time = `${Math.floor(mins / 60)} ঘণ্টা আগে`;
    else time = `${Math.floor(mins / 1440)} দিন আগে`;

    return {
      ...n,
      time,
      timestamp: new Date(now - mins * 60 * 1000).toISOString(),
    };
  });

  res.json({ notifications, updatedAt: new Date().toISOString() });
});

router.patch("/notifications/:id/read", (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) return res.status(400).json({ error: "Invalid id" });
  res.json({ success: true, id });
});

router.patch("/notifications/read-all", (_req, res) => {
  res.json({ success: true });
});

export default router;
