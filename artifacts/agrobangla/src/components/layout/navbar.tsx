import { Link, useLocation } from "wouter";
import { useTheme } from "@/components/theme-provider";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Moon, Sun, Menu, Leaf, Map, Activity, MessageSquare, TestTube,
  Users, Sprout, ShoppingBag, Bell,
  ChevronDown, CheckCheck, Bot, Home, BarChart3, X, MoreHorizontal,
  CloudRain, Gauge, Heart, Radio,
  Plane, TrendingUp, Droplets, Sliders, CalendarDays,
} from "lucide-react";
import { Sheet, SheetContent, SheetTrigger, SheetTitle } from "@/components/ui/sheet";
import { useState, useEffect } from "react";

// ── রিয়েল টাইম তথ্য (IoT) dropdown ────────────────────────────────
const realtimeLinks = [
  { href: "/weather", label: "আবহাওয়া", icon: CloudRain },
  { href: "/sensor-dashboard", label: "সেন্সর ড্যাশবোর্ড", icon: Gauge },
  { href: "/animal-health", label: "পশু স্বাস্থ্য", icon: Heart },
  { href: "/live-chat", label: "AI লাইভ চ্যাট", icon: Radio },
  { href: "/precision-ag", label: "নির্ভুল কৃষি", icon: Sprout },
  { href: "/drone-monitoring", label: "ড্রোন পর্যবেক্ষণ", icon: Plane },
  { href: "/market-intelligence", label: "বাজার গোয়েন্দা", icon: TrendingUp },
  { href: "/smart-irrigation", label: "স্মার্ট সেচ", icon: Droplets },
  { href: "/iot-admin", label: "ম্যানুয়াল কন্ট্রোল", icon: Sliders },
];

// ── Main nav links (shown on desktop) ────────────────────────────────
const flatNav = [
  { href: "/", label: "হোম", icon: Home },
  { href: "/agro-map", label: "মানচিত্র", icon: Map },
  { href: "/disease-detector", label: "রোগ নির্ণয়", icon: Activity },
  { href: "/consultancy", label: "বিশেষজ্ঞ পরামর্শ", icon: Users },
  { href: "/marketplace", label: "বাজার", icon: ShoppingBag, highlight: true },
  { href: "/crop-recommendation", label: "ফসল সুপারিশ", icon: Sprout },
  { href: "/fertilizer-guide", label: "সার নির্দেশিকা", icon: TestTube },
  { href: "/ai-assistant", label: "AI সহকারী", icon: Bot, badge: "NEW" },
];

const cropRecommendationNav = [
  { href: "/crop-recommendation", label: "ফসল সুপারিশ", icon: Sprout },
  { href: "/crop-calendar", label: "ফসল ক্যালেন্ডার", icon: CalendarDays },
];

// ── "আরও" dropdown items (desktop) ───────────────────────────────────
const moreNav = [
  { href: "/qa", label: "কমিউনিটি", icon: MessageSquare },
  { href: "/dashboard", label: "ড্যাশবোর্ড", icon: BarChart3 },
];

// ── Mobile bottom nav (5 main items) ─────────────────────────────────
const mobileBottomNav = [
  { href: "/", label: "হোম", icon: Home },
  { href: "/disease-detector", label: "রোগ নির্ণয়", icon: Activity },
  { href: "/marketplace", label: "বাজার", icon: ShoppingBag },
  { href: "/ai-assistant", label: "AI", icon: Bot },
];

type Notification = {
  id: number;
  icon: typeof Activity;
  color: string;
  title: string;
  body: string;
  time: string;
  read: boolean;
};

const CATEGORY_META: Record<string, { icon: typeof Activity; color: string }> = {
  disease:    { icon: Activity,      color: "bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400" },
  crop:       { icon: Sprout,        color: "bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400" },
  market:     { icon: BarChart3,     color: "bg-purple-100 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400" },
  weather:    { icon: CloudRain,     color: "bg-sky-100 text-sky-600 dark:bg-sky-900/30 dark:text-sky-400" },
  community:  { icon: MessageSquare, color: "bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400" },
  iot:        { icon: Activity,      color: "bg-orange-100 text-orange-600 dark:bg-orange-900/30 dark:text-orange-400" },
  government: { icon: Sprout,        color: "bg-teal-100 text-teal-600 dark:bg-teal-900/30 dark:text-teal-400" },
};

export function Navbar() {
  const { theme, setTheme } = useTheme();
  const [location] = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [scrolled, setScrolled] = useState(false);
  const [realtimeOpen, setRealtimeOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [cropRecommendationOpen, setCropRecommendationOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setRealtimeOpen(false);
    setMobileOpen(false);
    setMoreOpen(false);
    setCropRecommendationOpen(false);
  }, [location]);

  useEffect(() => {
    const fetchNotifications = async () => {
      try {
        const res = await fetch("/api/notifications");
        if (!res.ok) return;
        const data = await res.json();
        const mapped: Notification[] = (data.notifications ?? []).map((n: { id: number; category: string; title: string; body: string; time: string; read: boolean }) => {
          const meta = CATEGORY_META[n.category] ?? CATEGORY_META["crop"];
          return { id: n.id, icon: meta.icon, color: meta.color, title: n.title, body: n.body, time: n.time, read: n.read };
        });
        setNotifications(mapped);
      } catch { }
    };
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 60_000);
    return () => clearInterval(interval);
  }, []);

  const unreadCount = notifications.filter(n => !n.read).length;
  const isActive = (href: string) => location === href;
  const isRealtimeActive = realtimeLinks.some(l => isActive(l.href));
  const isMoreActive = moreNav.some(l => isActive(l.href));
  const isCropRecommendationActive = cropRecommendationNav.some(l => isActive(l.href));

  return (
    <>
      <header className={`sticky top-0 z-50 w-full transition-all duration-300 ${
        scrolled ? "bg-background/96 backdrop-blur-xl border-b border-border/60 shadow-sm" : "bg-background/90 backdrop-blur-md border-b border-transparent"
      }`}>
        <div className="container mx-auto px-3 lg:px-4 h-14 flex items-center gap-2">

          {/* ── Logo ── */}
          <Link href="/" className="flex items-center gap-2 shrink-0 group mr-1">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-primary to-primary/80 flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform">
              <Leaf className="h-[17px] w-[17px] text-white" />
            </div>
            <span className="font-extrabold text-lg tracking-tight hidden sm:block">AgroGrit</span>
          </Link>

          {/* ── Desktop nav — scrollable ── */}
          <nav className="hidden lg:flex items-center flex-1 overflow-x-auto scrollbar-none gap-0.5">

            {/* হোম — always first */}
            {(() => {
              const home = flatNav[0];
              const Icon = home.icon;
              const active = isActive(home.href);
              return (
                <Link href={home.href}
                  className={`relative flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all shrink-0 ${
                    active ? "text-primary bg-primary/10" : "text-foreground/70 hover:text-foreground hover:bg-muted/70"
                  }`}>
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  {home.label}
                  {active && <span className="absolute bottom-0.5 left-1/2 -translate-x-1/2 w-3 h-[2px] rounded-full bg-primary" />}
                </Link>
              );
            })()}

            {/* রিয়েল টাইম তথ্য dropdown — second */}
            <DropdownMenu open={realtimeOpen} onOpenChange={setRealtimeOpen}>
              <DropdownMenuTrigger asChild>
                <button className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all outline-none shrink-0 ${
                  isRealtimeActive ? "text-primary bg-primary/10" : "text-foreground/70 hover:text-foreground hover:bg-muted/70"
                }`}>
                  <CloudRain className="w-3.5 h-3.5 shrink-0" />
                  রিয়েল টাইম তথ্য
                  <ChevronDown className={`w-3 h-3 opacity-50 transition-transform duration-200 ${realtimeOpen ? "rotate-180" : ""}`} />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" sideOffset={8} className="w-56 rounded-2xl shadow-2xl border-border/50 p-1.5 bg-background/95 backdrop-blur-xl">
                <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground px-3 py-1.5">IoT ও মনিটরিং</p>
                {realtimeLinks.map(link => {
                  const Icon = link.icon;
                  const active = isActive(link.href);
                  const isAdmin = link.href === "/iot-admin";
                  return (
                    <DropdownMenuItem key={link.href} asChild className="rounded-xl p-0 focus:bg-transparent">
                      <Link href={link.href}
                        className={`flex items-center gap-3 px-3 py-2.5 rounded-xl cursor-pointer transition-colors ${
                          isAdmin ? "mt-1 border-t border-border/50 pt-2.5 text-orange-600 dark:text-orange-400 hover:bg-orange-50 dark:hover:bg-orange-950/20"
                          : active ? "bg-primary/10 text-primary" : "hover:bg-muted/70 text-foreground/80"
                        }`}>
                        <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                          isAdmin ? "bg-orange-100 dark:bg-orange-900/30"
                          : active ? "bg-primary/15" : "bg-muted"
                        }`}>
                          <Icon className={`w-3.5 h-3.5 ${isAdmin ? "text-orange-500" : active ? "text-primary" : "text-muted-foreground"}`} />
                        </div>
                        <span className="text-sm font-medium">{link.label}</span>
                        {active && !isAdmin && <span className="ml-auto w-1.5 h-1.5 rounded-full bg-primary" />}
                      </Link>
                    </DropdownMenuItem>
                  );
                })}
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Separator */}
            <div className="w-px h-4 bg-border/60 mx-1 shrink-0" />

            {/* Flat nav links (skip হোম which is index 0) */}
            {flatNav.slice(1).map(link => {
              const Icon = link.icon;
              const active = isActive(link.href);
              const isAI = link.href === "/ai-assistant";
              const isMarket = (link as any).highlight;

              if (link.href === "/crop-recommendation") {
                return (
                  <DropdownMenu key={link.href} open={cropRecommendationOpen} onOpenChange={setCropRecommendationOpen}>
                    <DropdownMenuTrigger asChild>
                      <button className={`relative flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all outline-none shrink-0 ${
                        isCropRecommendationActive ? "text-primary bg-primary/10" : "text-foreground/70 hover:text-foreground hover:bg-muted/70"
                      }`}>
                        <Sprout className="w-3.5 h-3.5 shrink-0" />
                        ফসল সুপারিশ
                        <ChevronDown className={`w-3 h-3 opacity-50 transition-transform duration-200 ${cropRecommendationOpen ? "rotate-180" : ""}`} />
                        {isCropRecommendationActive && <span className="absolute bottom-0.5 left-1/2 -translate-x-1/2 w-3 h-[2px] rounded-full bg-primary" />}
                      </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="start" sideOffset={8} className="w-52 rounded-2xl shadow-2xl border-border/50 p-1.5 bg-background/95 backdrop-blur-xl">
                      {cropRecommendationNav.map(subLink => {
                        const SubIcon = subLink.icon;
                        const subActive = isActive(subLink.href);
                        return (
                          <DropdownMenuItem key={subLink.href} asChild className="rounded-xl p-0 focus:bg-transparent">
                            <Link href={subLink.href}
                              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl cursor-pointer transition-colors ${
                                subActive ? "bg-primary/10 text-primary" : "hover:bg-muted/70 text-foreground/80"
                              }`}>
                              <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${subActive ? "bg-primary/15" : "bg-muted"}`}>
                                <SubIcon className={`w-3.5 h-3.5 ${subActive ? "text-primary" : "text-muted-foreground"}`} />
                              </div>
                              <span className="text-sm font-medium">{subLink.label}</span>
                              {subActive && <span className="ml-auto w-1.5 h-1.5 rounded-full bg-primary" />}
                            </Link>
                          </DropdownMenuItem>
                        );
                      })}
                    </DropdownMenuContent>
                  </DropdownMenu>
                );
              }

              return (
                <Link key={link.href} href={link.href}
                  className={`relative flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs whitespace-nowrap transition-all shrink-0 ${
                    isMarket
                      ? active
                        ? "font-bold text-white bg-primary shadow-sm shadow-primary/30"
                        : "font-bold text-primary bg-primary/10 hover:bg-primary/15 ring-1 ring-primary/30"
                      : isAI
                        ? active
                          ? "font-semibold text-primary bg-primary/10"
                          : "font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/30 hover:bg-emerald-100 dark:hover:bg-emerald-900/40"
                        : active
                          ? "font-semibold text-primary bg-primary/10"
                          : "font-medium text-foreground/70 hover:text-foreground hover:bg-muted/70"
                  }`}>
                  <Icon className={`w-3.5 h-3.5 shrink-0 ${
                    isMarket && !active ? "text-primary" : isMarket && active ? "text-white" : ""
                  }`} />
                  {link.label}
                  {(link as any).badge && (
                    <span className="text-[8px] px-1.5 py-0.5 rounded-full bg-emerald-500 text-white font-bold leading-none">{(link as any).badge}</span>
                  )}
                  {active && !isMarket && <span className="absolute bottom-0.5 left-1/2 -translate-x-1/2 w-3 h-[2px] rounded-full bg-primary" />}
                </Link>
              );
            })}

            {/* ── "আরও" dropdown: কমিউনিটি ও ড্যাশবোর্ড ── */}
            <DropdownMenu open={moreOpen} onOpenChange={setMoreOpen}>
              <DropdownMenuTrigger asChild>
                <button className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all outline-none shrink-0 ${
                  isMoreActive ? "text-primary bg-primary/10" : "text-foreground/70 hover:text-foreground hover:bg-muted/70"
                }`}>
                  <MoreHorizontal className="w-3.5 h-3.5 shrink-0" />
                  আরও
                  <ChevronDown className={`w-3 h-3 opacity-50 transition-transform duration-200 ${moreOpen ? "rotate-180" : ""}`} />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" sideOffset={8} className="w-44 rounded-2xl shadow-2xl border-border/50 p-1.5 bg-background/95 backdrop-blur-xl">
                {moreNav.map(link => {
                  const Icon = link.icon;
                  const active = isActive(link.href);
                  return (
                    <DropdownMenuItem key={link.href} asChild className="rounded-xl p-0 focus:bg-transparent">
                      <Link href={link.href}
                        className={`flex items-center gap-3 px-3 py-2.5 rounded-xl cursor-pointer transition-colors ${
                          active ? "bg-primary/10 text-primary" : "hover:bg-muted/70 text-foreground/80"
                        }`}>
                        <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${active ? "bg-primary/15" : "bg-muted"}`}>
                          <Icon className={`w-3.5 h-3.5 ${active ? "text-primary" : "text-muted-foreground"}`} />
                        </div>
                        <span className="text-sm font-medium">{link.label}</span>
                        {active && <span className="ml-auto w-1.5 h-1.5 rounded-full bg-primary" />}
                      </Link>
                    </DropdownMenuItem>
                  );
                })}
              </DropdownMenuContent>
            </DropdownMenu>
          </nav>

          {/* ── Right controls ── */}
          <div className="flex items-center gap-1 ml-auto">

            {/* Notifications */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="relative h-8 w-8 rounded-xl">
                  <Bell className="h-[17px] w-[17px]" />
                  {unreadCount > 0 && (
                    <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-red-500 ring-2 ring-background" />
                  )}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" sideOffset={6} className="w-80 rounded-2xl shadow-2xl border-border/60 p-0 overflow-hidden">
                <div className="flex items-center justify-between px-4 py-3 border-b">
                  <div>
                    <p className="font-semibold text-sm">বিজ্ঞপ্তি</p>
                    {unreadCount > 0 && <p className="text-xs text-muted-foreground">{unreadCount}টি অপঠিত</p>}
                  </div>
                  {unreadCount > 0 && (
                    <button onClick={() => setNotifications(prev => prev.map(n => ({ ...n, read: true })))}
                      className="text-xs text-primary hover:underline flex items-center gap-1">
                      <CheckCheck className="w-3.5 h-3.5" /> সব পড়া হয়েছে
                    </button>
                  )}
                </div>
                <div className="divide-y">
                  {notifications.map(n => {
                    const Icon = n.icon;
                    return (
                      <div key={n.id}
                        onClick={() => setNotifications(prev => prev.map(x => x.id === n.id ? { ...x, read: true } : x))}
                        className={`flex gap-3 px-4 py-3 cursor-pointer transition-colors hover:bg-muted/50 ${!n.read ? "bg-primary/[0.03]" : ""}`}>
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${n.color}`}>
                          <Icon className="w-4 h-4" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-sm font-semibold leading-tight">{n.title}</p>
                            {!n.read && <span className="w-2 h-2 rounded-full bg-primary shrink-0 mt-1" />}
                          </div>
                          <p className="text-xs text-muted-foreground leading-snug mt-0.5 line-clamp-2">{n.body}</p>
                          <p className="text-[10px] text-muted-foreground mt-1">{n.time}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div className="px-4 py-2.5 border-t text-center">
                  <button className="text-xs text-primary hover:underline font-medium">সব বিজ্ঞপ্তি দেখুন</button>
                </div>
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Theme toggle */}
            <Button variant="ghost" size="icon" className="h-8 w-8 rounded-xl"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}>
              <Sun className="h-[17px] w-[17px] rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
              <Moon className="absolute h-[17px] w-[17px] rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
            </Button>

            {/* Mobile hamburger */}
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="lg:hidden h-8 w-8 rounded-xl">
                  <Menu className="h-4.5 w-4.5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-72 p-0 flex flex-col">
                <SheetTitle className="sr-only">নেভিগেশন মেনু</SheetTitle>

                <div className="flex items-center justify-between px-4 py-4 border-b">
                  <Link href="/" onClick={() => setMobileOpen(false)} className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-primary to-primary/80 flex items-center justify-center">
                      <Leaf className="h-[17px] w-[17px] text-white" />
                    </div>
                    <span className="font-extrabold text-lg text-primary">AgroGrit</span>
                  </Link>
                  <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg" onClick={() => setMobileOpen(false)}>
                    <X className="w-4 h-4" />
                  </Button>
                </div>

                <div className="flex-1 overflow-y-auto p-3 space-y-1">

                  {/* রিয়েল টাইম তথ্য section */}
                  <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground px-2 pt-2 pb-1">রিয়েল টাইম তথ্য</p>
                  {realtimeLinks.map(link => {
                    const Icon = link.icon;
                    const active = isActive(link.href);
                    const isAdmin = link.href === "/iot-admin";
                    return (
                      <Link key={link.href} href={link.href} onClick={() => setMobileOpen(false)}
                        className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors mb-0.5 ${
                          isAdmin ? "text-orange-600 dark:text-orange-400 hover:bg-orange-50 dark:hover:bg-orange-950/20"
                          : active ? "text-primary bg-primary/8" : "text-foreground hover:bg-muted/60"
                        }`}>
                        <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                          isAdmin ? "bg-orange-100 dark:bg-orange-900/30"
                          : active ? "bg-primary/15" : "bg-muted"
                        }`}>
                          <Icon className={`w-3.5 h-3.5 ${isAdmin ? "text-orange-500" : active ? "text-primary" : "text-muted-foreground"}`} />
                        </div>
                        {link.label}
                        {active && !isAdmin && <span className="ml-auto w-1.5 h-1.5 rounded-full bg-primary" />}
                      </Link>
                    );
                  })}

                  <Separator className="my-2" />

                  {/* Flat nav */}
                  <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground px-2 pb-1">সকল পাতা</p>
                   {flatNav.map(link => {
                    const Icon = link.icon;
                    const active = isActive(link.href);
                    const isAI = link.href === "/ai-assistant";
                    return (
                       <div key={link.href}>
                         <Link href={link.href} onClick={() => setMobileOpen(false)}
                           className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors mb-0.5 ${
                             isAI ? (active ? "text-primary bg-primary/8" : "text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/30")
                             : active ? "text-primary bg-primary/8" : "text-foreground hover:bg-muted/60"
                           }`}>
                           <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                             isAI ? "bg-emerald-100 dark:bg-emerald-900/40"
                             : active ? "bg-primary/15" : "bg-muted"
                           }`}>
                             <Icon className={`w-3.5 h-3.5 ${isAI ? "text-emerald-600 dark:text-emerald-400" : active ? "text-primary" : "text-muted-foreground"}`} />
                           </div>
                           {link.label}
                           {link.badge && <span className="ml-auto text-[9px] px-1.5 py-0.5 rounded-full bg-emerald-500 text-white font-bold">{link.badge}</span>}
                           {active && !link.badge && <span className="ml-auto w-1.5 h-1.5 rounded-full bg-primary" />}
                         </Link>
                         {link.href === "/crop-recommendation" && (
                           <div className="ml-10 mt-0.5 mb-1 border-l-2 border-primary/20 pl-2">
                             <Link href="/crop-calendar" onClick={() => setMobileOpen(false)}
                               className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                                 isActive("/crop-calendar") ? "text-primary bg-primary/8" : "text-muted-foreground hover:text-foreground hover:bg-muted/60"
                               }`}>
                               <CalendarDays className="w-3.5 h-3.5" />
                               ফসল ক্যালেন্ডার
                               {isActive("/crop-calendar") && <span className="ml-auto w-1.5 h-1.5 rounded-full bg-primary" />}
                             </Link>
                           </div>
                         )}
                       </div>
                    );
                  })}
                </div>

              </SheetContent>
            </Sheet>
          </div>
        </div>
      </header>

      {/* ── Mobile bottom navigation bar ── */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-50 bg-background/95 backdrop-blur-xl border-t border-border/60 shadow-[0_-4px_20px_rgba(0,0,0,0.08)]">
        <div className="flex items-stretch h-16">
          {mobileBottomNav.map(item => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link key={item.href} href={item.href}
                className={`flex-1 flex flex-col items-center justify-center gap-0.5 transition-all ${
                  active ? "text-primary" : "text-muted-foreground"
                }`}>
                <div className={`w-9 h-7 rounded-xl flex items-center justify-center transition-all ${active ? "bg-primary/15" : ""}`}>
                  <Icon className={`w-5 h-5 transition-transform ${active ? "scale-110" : ""}`} />
                </div>
                <span className="text-[10px] font-semibold leading-none">{item.label}</span>
              </Link>
            );
          })}
          {/* মেনু button — opens hamburger sheet */}
          <button
            onClick={() => setMobileOpen(true)}
            className={`flex-1 flex flex-col items-center justify-center gap-0.5 transition-all ${
              mobileOpen ? "text-primary" : "text-muted-foreground"
            }`}>
            <div className={`w-9 h-7 rounded-xl flex items-center justify-center transition-all ${mobileOpen ? "bg-primary/15" : ""}`}>
              <Menu className="w-5 h-5" />
            </div>
            <span className="text-[10px] font-semibold leading-none">মেনু</span>
          </button>
        </div>
      </nav>

    </>
  );
}
