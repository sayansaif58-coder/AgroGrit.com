import { useState, useEffect, useRef, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import {
  Bot, Send, Plus, Trash2, MessageSquare, Loader2,
  Leaf, Sprout, ChevronRight, User,
  Mic, MicOff, Volume2, VolumeX, Square,
} from "lucide-react";
import { toast } from "sonner";

type Conversation = { id: number; title: string; createdAt: string };
type Message = { id: number; conversationId: number; role: string; content: string; createdAt: string };

declare global {
  interface Window {
    SpeechRecognition: typeof SpeechRecognition;
    webkitSpeechRecognition: typeof SpeechRecognition;
  }
}

const QUICK_PROMPTS = [
  { icon: "🌾", text: "ধানের পাতা হলুদ হয়ে যাচ্ছে, কী করব?" },
  { icon: "🌿", text: "জৈব সার তৈরির সহজ পদ্ধতি কী?" },
  { icon: "💧", text: "সেচের পানি কম, কীভাবে সাশ্রয় করব?" },
  { icon: "🐛", text: "ফসলে পোকার আক্রমণ, কোন কীটনাশক দেব?" },
  { icon: "🌡️", text: "অতিরিক্ত গরমে ফসল রক্ষার উপায় কী?" },
  { icon: "📋", text: "এই মৌসুমে কোন ফসল চাষ করা ভালো?" },
];

function stripMarkdown(text: string) {
  return text
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/\*(.+?)\*/g, "$1")
    .replace(/`(.+?)`/g, "$1")
    .replace(/^#{1,3}\s/gm, "")
    .replace(/^[•\-]\s/gm, "")
    .replace(/<[^>]+>/g, "");
}

function formatMarkdown(text: string) {
  return text
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.+?)\*/g, "<em>$1</em>")
    .replace(/`(.+?)`/g, "<code class='bg-muted px-1 rounded text-xs font-mono'>$1</code>")
    .replace(/^#{1,3}\s(.+)$/gm, "<p class='font-bold mt-2 mb-1'>$1</p>")
    .replace(/^[•\-]\s(.+)$/gm, "<li class='ml-4 list-disc my-0.5'>$1</li>")
    .replace(/\n\n/g, "<br/><br/>")
    .replace(/\n/g, "<br/>");
}

export default function AiAssistant() {
  const [convList, setConvList] = useState<Conversation[]>([]);
  const [activeConv, setActiveConv] = useState<Conversation | null>(null);
  const [msgs, setMsgs] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [streamingContent, setStreamingContent] = useState("");
  const [loadingConvs, setLoadingConvs] = useState(true);
  const [loadingMsgs, setLoadingMsgs] = useState(false);
  const [error, setError] = useState("");
  const [mobileHistoryOpen, setMobileHistoryOpen] = useState(false);

  // Voice input state
  const [isListening, setIsListening] = useState(false);
  const [voiceSupported, setVoiceSupported] = useState(false);
  const [interimText, setInterimText] = useState("");
  const recognitionRef = useRef<SpeechRecognition | null>(null);

  // Voice output state
  const [speakingMsgId, setSpeakingMsgId] = useState<number | null>(null);
  const synthRef = useRef<SpeechSynthesisUtterance | null>(null);

  const bottomRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = useCallback(() => {
    setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: "smooth" }), 60);
  }, []);

  // Check voice support
  useEffect(() => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    setVoiceSupported(!!SR && !!window.speechSynthesis);
  }, []);

  // Stop TTS when streaming starts
  useEffect(() => {
    if (streaming) stopSpeaking();
  }, [streaming]);

  useEffect(() => {
    fetch("/api/gemini/conversations")
      .then(r => r.json())
      .then(data => { setConvList(Array.isArray(data) ? data : []); setLoadingConvs(false); })
      .catch(() => setLoadingConvs(false));
  }, []);

  useEffect(() => {
    if (!activeConv) { setMsgs([]); return; }
    setLoadingMsgs(true);
    fetch(`/api/gemini/conversations/${activeConv.id}`)
      .then(r => r.json())
      .then(data => { setMsgs(data.messages ?? []); setLoadingMsgs(false); scrollToBottom(); })
      .catch(() => setLoadingMsgs(false));
  }, [activeConv, scrollToBottom]);

  useEffect(() => { scrollToBottom(); }, [msgs, streamingContent, scrollToBottom]);

  // ── Voice Input ──────────────────────────────────────────────────────────
  const startListening = useCallback(() => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { toast.error("আপনার ব্রাউজার ভয়েস সাপোর্ট করে না।"); return; }

    stopSpeaking();
    const recognition = new SR();
    recognition.lang = "bn-BD";
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => setIsListening(true);

    recognition.onresult = (e) => {
      let interim = "";
      let final = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const transcript = e.results[i][0].transcript;
        if (e.results[i].isFinal) final += transcript;
        else interim += transcript;
      }
      setInterimText(interim);
      if (final) {
        setInput(prev => (prev ? prev + " " + final : final).trim());
        setInterimText("");
      }
    };

    recognition.onerror = (e) => {
      if (e.error === "no-speech") toast.warning("কোনো কথা শোনা যায়নি। আবার চেষ্টা করুন।");
      else if (e.error === "not-allowed") toast.error("মাইক্রোফোন অ্যাক্সেস অনুমতি দিন।");
      else toast.error("ভয়েস রেকগনিশন ত্রুটি: " + e.error);
      setIsListening(false);
      setInterimText("");
    };

    recognition.onend = () => {
      setIsListening(false);
      setInterimText("");
    };

    recognitionRef.current = recognition;
    recognition.start();
  }, []);

  const stopListening = useCallback(() => {
    recognitionRef.current?.stop();
    setIsListening(false);
    setInterimText("");
  }, []);

  const toggleListening = () => {
    if (isListening) stopListening();
    else startListening();
  };

  // ── Voice Output ─────────────────────────────────────────────────────────
  const stopSpeaking = () => {
    window.speechSynthesis?.cancel();
    setSpeakingMsgId(null);
  };

  const speakMessage = (msg: Message) => {
    if (!window.speechSynthesis) { toast.error("আপনার ব্রাউজার TTS সাপোর্ট করে না।"); return; }

    if (speakingMsgId === msg.id) { stopSpeaking(); return; }
    stopSpeaking();

    const plain = stripMarkdown(msg.content);
    const utterance = new SpeechSynthesisUtterance(plain);

    // Prefer Bengali voice, fallback to any available
    const voices = window.speechSynthesis.getVoices();
    const bnVoice = voices.find(v => v.lang.startsWith("bn")) ?? voices.find(v => v.lang.startsWith("hi")) ?? null;
    if (bnVoice) utterance.voice = bnVoice;
    utterance.lang = bnVoice?.lang ?? "bn-BD";
    utterance.rate = 0.88;
    utterance.pitch = 1.05;

    utterance.onstart = () => setSpeakingMsgId(msg.id);
    utterance.onend = () => setSpeakingMsgId(null);
    utterance.onerror = () => setSpeakingMsgId(null);

    synthRef.current = utterance;
    window.speechSynthesis.speak(utterance);
    setSpeakingMsgId(msg.id);
  };

  // ── Conversation helpers ─────────────────────────────────────────────────
  const createConv = async (firstMsg: string) => {
    const res = await fetch("/api/gemini/conversations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: firstMsg.slice(0, 60) }),
    });
    const conv = await res.json();
    setConvList(prev => [conv, ...prev]);
    setActiveConv(conv);
    setMsgs([]);
    return conv as Conversation;
  };

  const deleteConv = async (id: number, e: React.MouseEvent | React.KeyboardEvent) => {
    e.stopPropagation();
    await fetch(`/api/gemini/conversations/${id}`, { method: "DELETE" });
    setConvList(prev => prev.filter(c => c.id !== id));
    if (activeConv?.id === id) { setActiveConv(null); setMsgs([]); stopSpeaking(); }
  };

  const sendMessage = async (text?: string) => {
    const content = (text ?? input).trim();
    if (!content || streaming) return;
    stopListening();
    stopSpeaking();
    setError("");
    setInput("");

    let conv = activeConv;
    if (!conv) conv = await createConv(content);

    const tempMsg: Message = { id: Date.now(), conversationId: conv.id, role: "user", content, createdAt: new Date().toISOString() };
    setMsgs(prev => [...prev, tempMsg]);
    setStreaming(true);
    setStreamingContent("");
    scrollToBottom();

    try {
      const response = await fetch(`/api/gemini/conversations/${conv.id}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content }),
      });

      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        setError(err.error ?? "AI উত্তর দিতে পারেনি");
        setStreaming(false);
        return;
      }

      const reader = response.body!.getReader();
      const decoder = new TextDecoder();
      let accumulated = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        for (const line of decoder.decode(value).split("\n")) {
          if (!line.startsWith("data: ")) continue;
          try {
            const data = JSON.parse(line.slice(6));
            if (data.done) {
              const aiMsg: Message = { id: Date.now() + 1, conversationId: conv!.id, role: "assistant", content: accumulated, createdAt: new Date().toISOString() };
              setMsgs(prev => [...prev, aiMsg]);
              setStreamingContent("");
              setStreaming(false);
              // Auto-speak if user was using voice
            } else if (data.error) {
              setError(data.error);
              setStreaming(false);
            } else if (data.content) {
              accumulated += data.content;
              setStreamingContent(accumulated);
            }
          } catch { }
        }
      }
    } catch {
      setError("সংযোগ সমস্যা হয়েছে। আবার চেষ্টা করুন।");
      setStreaming(false);
    }
  };

  const handleKey = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); }
  };

  const showWelcome = !activeConv && msgs.length === 0 && !streaming;

  return (
    <div className="flex h-[calc(100dvh-3.5rem)] min-h-0 bg-background overflow-hidden">

      {/* ── Sidebar ── */}
      <aside className="hidden lg:flex w-64 border-r flex-col bg-muted/20 shrink-0">
        <div className="p-3 border-b">
          <Button className="w-full gap-2 rounded-xl font-semibold" size="sm"
            onClick={() => { setActiveConv(null); setMsgs([]); setStreamingContent(""); setError(""); stopSpeaking(); }}>
            <Plus className="w-4 h-4" /> নতুন চ্যাট
          </Button>
        </div>

        <ScrollArea className="flex-1 p-2">
          {loadingConvs ? (
            <div className="flex justify-center py-10"><Loader2 className="w-5 h-5 animate-spin text-muted-foreground" /></div>
          ) : convList.length === 0 ? (
            <p className="text-xs text-muted-foreground text-center py-10 px-3">এখনো কোনো কথোপকথন নেই। নতুন চ্যাট শুরু করুন।</p>
          ) : (
            <div className="space-y-1">
              {convList.map(c => (
                <div key={c.id} role="button" tabIndex={0} onClick={() => setActiveConv(c)}
                  onKeyDown={e => e.key === "Enter" && setActiveConv(c)}
                  className={`w-full text-left px-3 py-2.5 rounded-xl text-sm flex items-center gap-2 group transition-colors cursor-pointer ${
                    activeConv?.id === c.id ? "bg-primary/10 text-primary font-semibold" : "hover:bg-muted/60 text-foreground/80"
                  }`}>
                  <MessageSquare className="w-3.5 h-3.5 shrink-0 opacity-50" />
                  <span className="flex-1 truncate text-xs">{c.title}</span>
                  <div role="button" tabIndex={0} onClick={e => deleteConv(c.id, e as any)}
                    onKeyDown={e => { if (e.key === "Enter") deleteConv(c.id, e as any); }}
                    className="opacity-0 group-hover:opacity-50 hover:!opacity-100 transition-opacity p-0.5 rounded hover:text-red-500 cursor-pointer">
                    <Trash2 className="w-3 h-3" />
                  </div>
                </div>
              ))}
            </div>
          )}
        </ScrollArea>

        <div className="p-3 border-t">
          <div className="flex items-center gap-2 px-2.5 py-2 rounded-xl bg-primary/5 border border-primary/10">
            <div className="w-7 h-7 rounded-full bg-gradient-to-br from-primary to-emerald-500 flex items-center justify-center shrink-0">
              <Leaf className="w-3.5 h-3.5 text-white" />
            </div>
            <div>
              <p className="text-[11px] font-bold text-primary leading-none">Gemini 2.5 Flash</p>
              <p className="text-[10px] text-muted-foreground mt-0.5">কৃষি AI সহকারী</p>
            </div>
          </div>
          {voiceSupported && (
            <p className="text-[10px] text-muted-foreground/60 text-center mt-2 flex items-center justify-center gap-1">
              <Mic className="w-2.5 h-2.5" /> ভয়েস ইনপুট ও আউটপুট সক্রিয়
            </p>
          )}
        </div>
      </aside>

      {/* ── Main area ── */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile chat header: the desktop sidebar is replaced by a drawer */}
        <div className="lg:hidden flex items-center justify-between gap-2 px-3 py-2 border-b bg-background/95 backdrop-blur-md shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-primary to-emerald-500 flex items-center justify-center shrink-0">
              <Bot className="w-4 h-4 text-white" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold truncate">{activeConv?.title ?? "AI কৃষি সহকারী"}</p>
              <p className="text-[10px] text-muted-foreground">বাংলায় কৃষি পরামর্শ</p>
            </div>
          </div>
          <Sheet open={mobileHistoryOpen} onOpenChange={setMobileHistoryOpen}>
            <SheetTrigger asChild>
              <Button variant="outline" size="icon" className="h-9 w-9 rounded-xl shrink-0" aria-label="পুরোনো চ্যাট">
                <MessageSquare className="w-4 h-4" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-[86vw] max-w-sm p-0 flex flex-col">
              <SheetHeader className="p-4 border-b text-left">
                <SheetTitle>আপনার চ্যাট</SheetTitle>
              </SheetHeader>
              <div className="p-3">
                <Button className="w-full gap-2 rounded-xl" size="sm" onClick={() => {
                  setActiveConv(null);
                  setMsgs([]);
                  setStreamingContent("");
                  setError("");
                  stopSpeaking();
                  setMobileHistoryOpen(false);
                }}>
                  <Plus className="w-4 h-4" /> নতুন চ্যাট
                </Button>
              </div>
              <ScrollArea className="flex-1 px-3">
                {loadingConvs ? (
                  <div className="flex justify-center py-10"><Loader2 className="w-5 h-5 animate-spin text-muted-foreground" /></div>
                ) : convList.length === 0 ? (
                  <p className="text-xs text-muted-foreground text-center py-10 px-3">এখনো কোনো কথোপকথন নেই।</p>
                ) : (
                  <div className="space-y-1 pb-4">
                    {convList.map(c => (
                      <button key={c.id} type="button" onClick={() => { setActiveConv(c); setMobileHistoryOpen(false); }}
                        className={`w-full text-left px-3 py-3 rounded-xl text-sm flex items-center gap-2 transition-colors ${
                          activeConv?.id === c.id ? "bg-primary/10 text-primary font-semibold" : "hover:bg-muted/60 text-foreground/80"
                        }`}>
                        <MessageSquare className="w-3.5 h-3.5 shrink-0 opacity-50" />
                        <span className="truncate">{c.title}</span>
                      </button>
                    ))}
                  </div>
                )}
              </ScrollArea>
            </SheetContent>
          </Sheet>
        </div>
        {showWelcome ? (
          <div className="flex-1 flex flex-col items-center justify-center p-4 sm:p-8 text-center overflow-y-auto">
            <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-primary to-emerald-500 flex items-center justify-center shadow-xl shadow-primary/25 mb-5">
              <Bot className="w-10 h-10 text-white" />
            </div>
            <h1 className="text-2xl font-extrabold mb-2">AI কৃষি সহকারী</h1>
            <p className="text-muted-foreground mb-1 max-w-md text-sm">আমি Gemini AI দ্বারা চালিত একজন বিশেষজ্ঞ কৃষি পরামর্শদাতা।</p>
            <p className="text-sm text-muted-foreground mb-2 max-w-md">ফসলের রোগ, সার, সেচ, বাজার মূল্য — যেকোনো কৃষি বিষয়ে বাংলায় প্রশ্ন করুন।</p>
            {voiceSupported && (
              <p className="text-xs text-emerald-600 dark:text-emerald-400 mb-6 flex items-center gap-1.5 bg-emerald-50 dark:bg-emerald-900/20 px-3 py-1.5 rounded-full border border-emerald-200 dark:border-emerald-800">
                <Mic className="w-3 h-3" /> মাইক্রোফোন বাটনে চাপ দিয়ে বাংলায় কথা বলুন
              </p>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 w-full max-w-xl">
              {QUICK_PROMPTS.map((p, i) => (
                <button key={i} onClick={() => sendMessage(p.text)}
                  className="flex items-start gap-3 p-3.5 rounded-2xl border border-border/60 bg-card hover:border-primary/40 hover:bg-primary/[0.03] transition-all text-left group shadow-sm">
                  <span className="text-xl shrink-0 mt-0.5">{p.icon}</span>
                  <span className="text-sm text-foreground/75 group-hover:text-foreground leading-snug flex-1">{p.text}</span>
                  <ChevronRight className="w-3.5 h-3.5 text-muted-foreground shrink-0 mt-1 opacity-0 group-hover:opacity-100 transition-opacity" />
                </button>
              ))}
            </div>
          </div>
        ) : (
          <ScrollArea className="flex-1 min-h-0 px-2 sm:px-4 py-4 sm:py-5">
            <div className="max-w-3xl mx-auto space-y-5">
              {loadingMsgs ? (
                <div className="flex justify-center py-16"><Loader2 className="w-6 h-6 animate-spin text-muted-foreground" /></div>
              ) : msgs.map(msg => (
                <div key={msg.id} className={`flex gap-3 ${msg.role === "user" ? "flex-row-reverse" : "flex-row"}`}>
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 mt-0.5 shadow-sm ${
                    msg.role === "user"
                      ? "bg-primary text-primary-foreground"
                      : "bg-gradient-to-br from-primary to-emerald-500 text-white"
                  }`}>
                    {msg.role === "user" ? <User className="w-4 h-4" /> : <Sprout className="w-4 h-4" />}
                  </div>

                  <div className="flex flex-col gap-1 max-w-[82%]">
                  <div className={`rounded-2xl px-3 sm:px-4 py-3 text-sm leading-relaxed break-words [overflow-wrap:anywhere] shadow-sm ${
                      msg.role === "user"
                        ? "bg-primary text-primary-foreground rounded-tr-sm"
                        : "bg-card border border-border/50 rounded-tl-sm"
                    }`}>
                      {msg.role === "assistant"
                        ? <div dangerouslySetInnerHTML={{ __html: formatMarkdown(msg.content) }} />
                        : <p>{msg.content}</p>
                      }
                    </div>

                    {/* Speak button for AI messages */}
                    {msg.role === "assistant" && voiceSupported && (
                      <button
                        onClick={() => speakMessage(msg)}
                        title={speakingMsgId === msg.id ? "পড়া বন্ধ করুন" : "উত্তর শুনুন"}
                        className={`self-start flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full border transition-all ${
                          speakingMsgId === msg.id
                            ? "border-primary/40 bg-primary/10 text-primary"
                            : "border-border/40 text-muted-foreground hover:border-primary/30 hover:text-primary hover:bg-primary/5"
                        }`}>
                        {speakingMsgId === msg.id
                          ? <><Square className="w-2.5 h-2.5 fill-current" /> বন্ধ করুন</>
                          : <><Volume2 className="w-2.5 h-2.5" /> শুনুন</>
                        }
                      </button>
                    )}
                  </div>
                </div>
              ))}

              {/* Streaming bubble */}
              {streaming && (
                <div className="flex gap-3">
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary to-emerald-500 flex items-center justify-center shrink-0 mt-0.5 shadow-sm">
                    <Sprout className="w-4 h-4 text-white" />
                  </div>
                   <div className="max-w-[88%] sm:max-w-[82%] rounded-2xl rounded-tl-sm px-3 sm:px-4 py-3 text-sm leading-relaxed break-words [overflow-wrap:anywhere] bg-card border border-border/50 shadow-sm">
                    {streamingContent
                      ? <div dangerouslySetInnerHTML={{ __html: formatMarkdown(streamingContent) }} />
                      : (
                        <div className="flex gap-1.5 items-center py-1">
                          {[0, 150, 300].map(d => (
                            <span key={d} className="w-2 h-2 rounded-full bg-primary animate-bounce" style={{ animationDelay: `${d}ms` }} />
                          ))}
                        </div>
                      )
                    }
                  </div>
                </div>
              )}

              {error && (
                <div className="text-center">
                  <Badge variant="destructive" className="text-xs px-3 py-1">{error}</Badge>
                </div>
              )}

              <div ref={bottomRef} />
            </div>
          </ScrollArea>
        )}

        {/* ── Input ── */}
        <div className="border-t bg-background/95 backdrop-blur-md p-2 sm:p-3 shrink-0">
          <div className="max-w-3xl mx-auto">
            {/* Listening indicator */}
            {isListening && (
              <div className="flex items-center gap-2 mb-2 px-3 py-1.5 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800">
                <span className="relative flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-500 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-red-500" />
                </span>
                <span className="text-xs text-red-600 dark:text-red-400 font-medium">
                  {interimText ? `"${interimText}"` : "শুনছি… বাংলায় বলুন"}
                </span>
                <button onClick={stopListening} className="ml-auto text-red-500 hover:text-red-700">
                  <MicOff className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            <div className="flex gap-2 items-end bg-muted/40 border border-border/60 rounded-2xl px-3 py-2.5 focus-within:border-primary/50 focus-within:bg-background transition-all shadow-sm">
              {/* Voice input button */}
              {voiceSupported && (
                <button
                  onClick={toggleListening}
                  disabled={streaming}
                  title={isListening ? "রেকর্ডিং বন্ধ করুন" : "ভয়েসে প্রশ্ন করুন"}
                  className={`shrink-0 w-9 h-9 rounded-xl flex items-center justify-center transition-all border ${
                    isListening
                      ? "bg-red-500 border-red-500 text-white shadow-lg shadow-red-500/30 scale-105"
                      : "border-border/50 text-muted-foreground hover:border-primary/50 hover:text-primary hover:bg-primary/5"
                  } disabled:opacity-40 disabled:cursor-not-allowed`}>
                  {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                </button>
              )}

              <Textarea
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={handleKey}
                placeholder={isListening ? "ভয়েস শোনা হচ্ছে…" : "কৃষি বিষয়ক যেকোনো প্রশ্ন করুন… (Enter পাঠান)"}
                className="flex-1 border-0 bg-transparent resize-none shadow-none focus-visible:ring-0 min-h-[36px] max-h-36 text-sm p-0 placeholder:text-muted-foreground/50"
                rows={1}
              />

              {/* Stop speaking button (when TTS active) */}
              {speakingMsgId && (
                <button onClick={stopSpeaking} title="পড়া বন্ধ করুন"
                  className="shrink-0 w-9 h-9 rounded-xl flex items-center justify-center border border-primary/40 bg-primary/10 text-primary hover:bg-primary/20 transition-all">
                  <VolumeX className="w-4 h-4" />
                </button>
              )}

              <Button size="icon" onClick={() => sendMessage()} disabled={!input.trim() || streaming}
                className="rounded-xl h-9 w-9 shrink-0 shadow-sm">
                {streaming ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              </Button>
            </div>

            <p className="text-[10px] text-muted-foreground/60 text-center mt-2">
              Powered by Google Gemini 2.5 Flash
              {voiceSupported && " • 🎤 ভয়েস ইনপুট ও 🔊 আউটপুট সক্রিয়"}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
