import { useState } from "react";
import { motion } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CalendarDays, Sprout, Filter, Info, ChevronDown } from "lucide-react";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";

// 0 = January … 11 = December
type Phase = "sow" | "grow" | "harvest";
type CropEntry = {
  name: string;
  nameEn: string;
  emoji: string;
  category: "grain" | "vegetable" | "fiber" | "spice" | "oilseed";
  sow: number[];
  grow: number[];
  harvest: number[];
  notes?: string;
};

const MONTHS = ["জানু", "ফেব্রু", "মার্চ", "এপ্রিল", "মে", "জুন", "জুলাই", "আগস্ট", "সেপ্টে", "অক্টো", "নভে", "ডিসে"];
const MONTHS_FULL = ["জানুয়ারি", "ফেব্রুয়ারি", "মার্চ", "এপ্রিল", "মে", "জুন", "জুলাই", "আগস্ট", "সেপ্টেম্বর", "অক্টোবর", "নভেম্বর", "ডিসেম্বর"];

const CROPS: CropEntry[] = [
  // ── Grains ────────────────────────────────────────────────────────
  {
    name: "বোরো ধান", nameEn: "Boro Rice", emoji: "🌾", category: "grain",
    sow: [0, 1], grow: [1, 2, 3], harvest: [4, 5],
    notes: "শীতকালীন সেচ-নির্ভর ধান। বাংলাদেশে সর্বোচ্চ উৎপাদন।",
  },
  {
    name: "আমন ধান", nameEn: "Aman Rice", emoji: "🌾", category: "grain",
    sow: [6, 7], grow: [7, 8, 9, 10], harvest: [10, 11],
    notes: "বর্ষাকালীন ধান। বৃষ্টি নির্ভর, মূলত হাওর অঞ্চলে।",
  },
  {
    name: "আউশ ধান", nameEn: "Aus Rice", emoji: "🌾", category: "grain",
    sow: [3, 4], grow: [4, 5, 6], harvest: [7, 8],
    notes: "গ্রীষ্মকালীন স্বল্পমেয়াদী ধান।",
  },
  {
    name: "গম", nameEn: "Wheat", emoji: "🌿", category: "grain",
    sow: [10, 11], grow: [11, 0, 1], harvest: [2, 3],
    notes: "শীতকালীন ফসল। উত্তরবঙ্গে বেশি চাষ হয়।",
  },
  {
    name: "ভুট্টা", nameEn: "Maize", emoji: "🌽", category: "grain",
    sow: [10, 11], grow: [11, 0, 1, 2], harvest: [2, 3],
    notes: "রবি মৌসুমে চাষ বেশি। পোল্ট্রি ফিডে ব্যাপক ব্যবহার।",
  },
  // ── Oilseed ───────────────────────────────────────────────────────
  {
    name: "সরিষা", nameEn: "Mustard", emoji: "🌼", category: "oilseed",
    sow: [9, 10], grow: [10, 11, 0], harvest: [1, 2],
    notes: "বাংলাদেশের প্রধান তেলজাতীয় ফসল।",
  },
  // ── Fiber ─────────────────────────────────────────────────────────
  {
    name: "পাট", nameEn: "Jute", emoji: "🪢", category: "fiber",
    sow: [2, 3, 4], grow: [4, 5, 6, 7], harvest: [7, 8],
    notes: "সোনালি আঁশ। নদীতীরবর্তী এলাকায় সেরা হয়।",
  },
  // ── Vegetables ────────────────────────────────────────────────────
  {
    name: "আলু", nameEn: "Potato", emoji: "🥔", category: "vegetable",
    sow: [9, 10], grow: [10, 11, 0], harvest: [1, 2],
    notes: "বাংলাদেশে সবচেয়ে বেশি উৎপাদিত সবজি।",
  },
  {
    name: "টমেটো", nameEn: "Tomato", emoji: "🍅", category: "vegetable",
    sow: [8, 9], grow: [9, 10, 11], harvest: [11, 0, 1],
    notes: "শীতকালীন প্রধান সবজি। হাইব্রিড জাত সারা বছর সম্ভব।",
  },
  {
    name: "বেগুন", nameEn: "Eggplant", emoji: "🍆", category: "vegetable",
    sow: [7, 8, 9], grow: [9, 10, 11], harvest: [11, 0, 1, 2],
    notes: "সারা বছর চাষ সম্ভব। শীতকালে উৎপাদন বেশি।",
  },
  {
    name: "লাউ / কুমড়া", nameEn: "Gourd", emoji: "🎃", category: "vegetable",
    sow: [0, 1], grow: [1, 2, 3], harvest: [3, 4, 5],
    notes: "গ্রীষ্মকালীন লতাজাতীয় সবজি।",
  },
  {
    name: "ফুলকপি / বাঁধাকপি", nameEn: "Cauliflower / Cabbage", emoji: "🥦", category: "vegetable",
    sow: [8, 9], grow: [9, 10, 11], harvest: [11, 0],
    notes: "শীতকালীন সবজি। ঠান্ডা আবহাওয়ায় মানসম্পন্ন ফসল হয়।",
  },
  {
    name: "মরিচ (কাঁচা)", nameEn: "Green Chili", emoji: "🌶️", category: "spice",
    sow: [8, 9, 10], grow: [10, 11, 0], harvest: [0, 1, 2, 3],
    notes: "সারা বছর চাহিদা থাকে। পলি টানেলে গ্রীষ্মেও সম্ভব।",
  },
  {
    name: "পেঁয়াজ", nameEn: "Onion", emoji: "🧅", category: "spice",
    sow: [9, 10], grow: [10, 11, 0], harvest: [1, 2, 3],
    notes: "রবি মৌসুমের গুরুত্বপূর্ণ মশলা ফসল। পাবনা বিখ্যাত।",
  },
  {
    name: "রসুন", nameEn: "Garlic", emoji: "🧄", category: "spice",
    sow: [9, 10], grow: [10, 11, 0, 1], harvest: [2, 3],
    notes: "শীতকালীন মশলা ফসল। রাজশাহী ও মাগুরা প্রধান এলাকা।",
  },
];

const CATEGORIES: Record<string, { label: string; color: string }> = {
  all:       { label: "সব ফসল",  color: "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300" },
  grain:     { label: "শস্য",    color: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-400" },
  oilseed:   { label: "তেলজাতীয়", color: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/40 dark:text-yellow-400" },
  fiber:     { label: "আঁশ",    color: "bg-brown-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-400" },
  vegetable: { label: "সবজি",   color: "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-400" },
  spice:     { label: "মশলা",   color: "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-400" },
};

const PHASE_STYLE: Record<Phase, { bg: string; label: string; dot: string }> = {
  sow:     { bg: "bg-emerald-500",                dot: "bg-emerald-500", label: "বীজ বপন" },
  grow:    { bg: "bg-amber-400",                  dot: "bg-amber-400",   label: "বৃদ্ধি" },
  harvest: { bg: "bg-orange-500",                 dot: "bg-orange-500",  label: "ফসল সংগ্রহ" },
};

function getPhase(crop: CropEntry, month: number): Phase | null {
  if (crop.harvest.includes(month)) return "harvest";
  if (crop.sow.includes(month))     return "sow";
  if (crop.grow.includes(month))    return "grow";
  return null;
}

function getCategoryStyle(cat: string) {
  return CATEGORIES[cat]?.color ?? CATEGORIES.all.color;
}

export default function CropCalendar() {
  const [selectedCat, setSelectedCat] = useState("all");
  const [hoveredCrop, setHoveredCrop] = useState<string | null>(null);

  const currentMonth = new Date().getMonth();

  const filtered = selectedCat === "all"
    ? CROPS
    : CROPS.filter(c => c.category === selectedCat);

  const hoveredCropData = CROPS.find(c => c.name === hoveredCrop);

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
      className="container mx-auto px-4 py-8 max-w-7xl">

      {/* Header */}
      <div className="mb-8">
        <div className="flex items-start justify-between flex-wrap gap-4">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-emerald-500 to-green-600 flex items-center justify-center shadow-lg">
                <CalendarDays className="w-5 h-5 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-extrabold leading-tight">ফসলের মৌসুমি ক্যালেন্ডার</h1>
                <p className="text-sm text-muted-foreground">বাংলাদেশের প্রধান ফসলের বার্ষিক চাষ তালিকা</p>
              </div>
            </div>
          </div>

          {/* Filter */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="gap-2 rounded-xl">
                <Filter className="w-3.5 h-3.5" />
                {CATEGORIES[selectedCat]?.label ?? "সব ফসল"}
                <ChevronDown className="w-3.5 h-3.5 opacity-60" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="rounded-xl">
              {Object.entries(CATEGORIES).map(([key, { label }]) => (
                <DropdownMenuItem key={key} onClick={() => setSelectedCat(key)}
                  className={`rounded-lg cursor-pointer ${selectedCat === key ? "bg-primary/10 text-primary font-semibold" : ""}`}>
                  {label}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {/* Legend */}
        <div className="flex flex-wrap items-center gap-4 mt-4 p-3 rounded-2xl bg-muted/40 border border-border/40">
          {(Object.entries(PHASE_STYLE) as [Phase, typeof PHASE_STYLE[Phase]][]).map(([, v]) => (
            <div key={v.label} className="flex items-center gap-2">
              <span className={`w-4 h-4 rounded-sm ${v.bg} opacity-90 shadow-sm shrink-0`} />
              <span className="text-xs font-medium">{v.label}</span>
            </div>
          ))}
          <div className="flex items-center gap-2">
            <span className="w-4 h-4 rounded-sm bg-primary/20 border-2 border-primary shrink-0" />
            <span className="text-xs font-medium">বর্তমান মাস</span>
          </div>
          <div className="ml-auto flex items-center gap-1 text-xs text-muted-foreground">
            <Info className="w-3 h-3" /> ফসলের নামে হোভার করুন বিস্তারিত দেখতে
          </div>
        </div>
      </div>

      {/* Current season badge */}
      <div className="mb-4 flex items-center gap-2">
        <Sprout className="w-4 h-4 text-emerald-500" />
        <span className="text-sm font-semibold">এখন চলছে:</span>
        <span className="text-sm font-bold text-primary">{MONTHS_FULL[currentMonth]}</span>
        <Badge className="bg-primary/10 text-primary border-primary/20 text-xs">
          {filtered.filter(c => getPhase(c, currentMonth) === "harvest").length} ফসল সংগ্রহের সময়
        </Badge>
        <Badge className="bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400 border-0 text-xs">
          {filtered.filter(c => getPhase(c, currentMonth) === "sow").length} ফসলে বীজ বপন
        </Badge>
      </div>

      {/* Calendar Grid */}
      <Card className="border border-border/50 shadow-sm overflow-hidden">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px]">
              <thead>
                <tr className="border-b border-border/50 bg-muted/30">
                  <th className="text-left py-3 px-4 text-sm font-bold w-44 sticky left-0 bg-muted/30 z-10">ফসল</th>
                  {MONTHS.map((m, i) => (
                    <th key={i} className={`text-center py-3 px-1 text-xs font-semibold relative ${
                      i === currentMonth ? "text-primary" : "text-muted-foreground"
                    }`}>
                      {i === currentMonth && (
                        <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-primary" />
                      )}
                      {m}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((crop, ri) => (
                  <tr key={crop.name}
                    onMouseEnter={() => setHoveredCrop(crop.name)}
                    onMouseLeave={() => setHoveredCrop(null)}
                    className={`border-b border-border/30 transition-colors ${
                      ri % 2 === 0 ? "bg-background" : "bg-muted/10"
                    } hover:bg-primary/[0.03]`}>

                    {/* Crop name cell */}
                    <td className={`py-2.5 px-4 sticky left-0 z-10 transition-colors ${
                      ri % 2 === 0 ? "bg-background" : "bg-muted/10"
                    } hover:bg-primary/[0.03]`}>
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-lg shrink-0">{crop.emoji}</span>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold leading-tight truncate">{crop.name}</p>
                          <div className="flex items-center gap-1 mt-0.5">
                            <span className={`text-[10px] px-1.5 py-0 rounded-full ${getCategoryStyle(crop.category)}`}>
                              {CATEGORIES[crop.category]?.label}
                            </span>
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Month cells */}
                    {MONTHS.map((_, mi) => {
                      const phase = getPhase(crop, mi);
                      const isCurrent = mi === currentMonth;
                      return (
                        <td key={mi} className={`text-center py-2.5 px-1 relative ${
                          isCurrent ? "bg-primary/5" : ""
                        }`}>
                          {isCurrent && (
                            <span className="absolute inset-0 border-x border-primary/20 pointer-events-none" />
                          )}
                          {phase ? (
                            <span
                              title={`${crop.name} — ${PHASE_STYLE[phase].label} (${MONTHS_FULL[mi]})`}
                              className={`block mx-auto w-8 h-6 rounded-md ${PHASE_STYLE[phase].bg} opacity-85 shadow-sm transition-all hover:opacity-100 hover:scale-105 cursor-default`}
                            />
                          ) : (
                            <span className="block mx-auto w-8 h-6 rounded-md bg-transparent" />
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Hovered crop info */}
      <div className={`mt-4 transition-all duration-200 ${hoveredCropData ? "opacity-100" : "opacity-0 pointer-events-none"}`}>
        {hoveredCropData && (
          <Card className="border border-primary/20 bg-primary/[0.03] shadow-sm">
            <CardContent className="py-3 px-4 flex items-start gap-3">
              <span className="text-3xl">{hoveredCropData.emoji}</span>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap mb-1">
                  <span className="font-bold text-base">{hoveredCropData.name}</span>
                  <span className="text-xs text-muted-foreground">({hoveredCropData.nameEn})</span>
                  <span className={`text-[10px] px-2 py-0.5 rounded-full ${getCategoryStyle(hoveredCropData.category)}`}>
                    {CATEGORIES[hoveredCropData.category]?.label}
                  </span>
                </div>
                <p className="text-sm text-muted-foreground">{hoveredCropData.notes}</p>
                <div className="flex flex-wrap gap-3 mt-2">
                  {(["sow", "grow", "harvest"] as Phase[]).map(p => {
                    const months = hoveredCropData[p];
                    if (!months.length) return null;
                    return (
                      <div key={p} className="flex items-center gap-1.5">
                        <span className={`w-3 h-3 rounded-sm ${PHASE_STYLE[p].bg}`} />
                        <span className="text-xs font-medium">{PHASE_STYLE[p].label}:</span>
                        <span className="text-xs text-muted-foreground">
                          {months.map(m => MONTHS_FULL[m]).join(", ")}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Season summary cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-6">
        {[
          { season: "রবি (শীত)", months: [10, 11, 0, 1, 2, 3], emoji: "❄️", color: "from-blue-500 to-cyan-500", desc: "অক্টো–মার্চ" },
          { season: "খরিফ-১ (গ্রীষ্ম)", months: [3, 4, 5, 6], emoji: "☀️", color: "from-orange-500 to-amber-500", desc: "এপ্রিল–জুলাই" },
          { season: "খরিফ-২ (বর্ষা)", months: [6, 7, 8, 9], emoji: "🌧️", color: "from-emerald-500 to-teal-500", desc: "জুলাই–অক্টো" },
          { season: "বর্তমান মাস", months: [currentMonth], emoji: "📅", color: "from-primary to-emerald-500", desc: MONTHS_FULL[currentMonth] },
        ].map(s => {
          const activeCrops = CROPS.filter(c => s.months.some(m => getPhase(c, m) !== null));
          return (
            <Card key={s.season} className="border border-border/40 overflow-hidden">
              <div className={`h-1.5 w-full bg-gradient-to-r ${s.color}`} />
              <CardContent className="p-4">
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-2xl">{s.emoji}</span>
                  <div>
                    <p className="font-bold text-sm leading-tight">{s.season}</p>
                    <p className="text-[11px] text-muted-foreground">{s.desc}</p>
                  </div>
                </div>
                <p className="text-2xl font-extrabold text-primary">{activeCrops.length}</p>
                <p className="text-xs text-muted-foreground">ফসল সক্রিয়</p>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </motion.div>
  );
}
