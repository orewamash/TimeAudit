"use client";

import { useRef, useEffect, useState } from "react";
import { DefaultChatTransport, UIMessage } from "ai";
import { useChat } from "@ai-sdk/react";
import { motion, AnimatePresence } from "motion/react";
import { Button } from "@/components/ui/button";
import GlassSurface from "@/components/special/GlassSurface";
import { Send, Bot, User, Sparkles, Clock, TrendingUp, Zap, Target, CornerDownLeft } from "lucide-react";
import { toast } from "sonner";

const chatTransport = new DefaultChatTransport({
  api: "/api/ai/chat",
});

const suggestions = [
  "How was my focus this week?",
  "When am I most productive?",
  "How can I reduce meeting time?",
  "What's my energy pattern like?",
  "Compare this week vs last week",
];

const quickInsights = [
  { type: "win", emoji: "🏆", title: "Deep Work Up", body: "17% increase from last week — your best in 3 weeks!", color: "emerald" },
  { type: "pattern", emoji: "📊", title: "Peak Hours", body: "9 AM – 12 PM is your deep focus golden window", color: "cyan" },
  { type: "tip", emoji: "💡", title: "Quick Win", body: "Block mornings as no-meeting zones for +20% focus", color: "purple" },
  { type: "alert", emoji: "⚠️", title: "Meeting Creep", body: "23% of time in meetings vs 15-20% benchmark", color: "amber" },
];

function getMessageText(msg: any): string {
  if (msg.parts && Array.isArray(msg.parts)) {
    return msg.parts
      .filter((p: any) => p.type === "text" && p.text)
      .map((p: any) => p.text)
      .join("");
  }
  if (typeof msg.content === "string") return msg.content;
  return "";
}

export default function InsightsPage() {
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<{role: string, content: string}[]>([
    { role: "system", content: "AI active." }
  ]);
  const [status, setStatus] = useState<"idle" | "streaming">("idle");
  const [error, setError] = useState<Error | null>(null);
  const [showApiKeyPrompt, setShowApiKeyPrompt] = useState(false);

  const isStreaming = status === "streaming";
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!localStorage.getItem("user_gemini_key")) {
      setShowApiKeyPrompt(true);
    }
  }, []);

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function appendMessage(text: string) {
    const newMessages = [...messages, { role: "user", content: text }];
    setMessages(newMessages);
    setStatus("streaming");

    try {
      const key = localStorage.getItem("user_gemini_key");
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (key) headers["x-gemini-key"] = key;

      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers,
        body: JSON.stringify({ messages: newMessages }),
      });

      if (!res.ok) {
        const errJson = await res.json().catch(() => null);
        throw new Error(errJson?.error || "Failed to send message");
      }

      const reader = res.body?.getReader();
      const decoder = new TextDecoder();
      let done = false;
      let aiText = "";

      setMessages((prev) => [...prev, { role: "assistant", content: "" }]);

      while (reader) {
        const { value, done: doneReading } = await reader.read();
        done = doneReading;
        if (value) {
          const chunk = decoder.decode(value, { stream: true });
          aiText += chunk;
          setMessages((prev) => {
            const copy = [...prev];
            copy[copy.length - 1].content = aiText;
            return copy;
          });
        }
        if (done) break;
      }
    } catch (err: any) {
      console.error("Chat error:", err);
      toast.error(err.message || "AI is currently unavailable.");
      
      setMessages((prev) => {
        // Strip out the blank loading indicator message if it was already appended before the stream crashed
        const updated = [...prev];
        const lastMsg = updated[updated.length - 1];
        if (lastMsg?.role === "assistant" && lastMsg.content === "") {
          updated.pop();
        }
        
        const isCustomKey = !!localStorage.getItem("user_gemini_key");
        const errorMsg = isCustomKey 
          ? "⚠️ You have reached the limit on your personal Gemini API Key. Please come back later." 
          : "⚠️ Tempo AI is at capacity. Please enter your personal Gemini API key in Settings to bypass this limit.";
          
        return [...updated, { role: "assistant", content: errorMsg }];
      });
      setError(err);
    } finally {
      setStatus("idle");
    }
  }

  function handleQuickSend(text: string) {
    if (isStreaming) return;
    appendMessage(text);
  }

  function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!input.trim() || isStreaming) return;
    appendMessage(input);
    setInput("");
  }

  const showWelcome = messages.length === 0;

  return (
    <div className="max-w-7xl mx-auto h-[calc(100vh-100px)] md:h-[calc(100vh-104px)] relative">
      <AnimatePresence>
        {showApiKeyPrompt && (
          <div className="absolute inset-0 z-50 flex items-center justify-center bg-[var(--background)]/80 backdrop-blur-sm rounded-2xl">
            <motion.div initial={{ opacity: 0, scale: 0.9, y: 10 }} animate={{ opacity: 1, scale: 1, y: 0 }}
              className="w-full max-w-md bg-[var(--surface-1)] border border-[var(--border)] rounded-2xl p-8 text-center shadow-2xl relative overflow-hidden"
            >
              <div className="absolute top-0 w-full h-1 bg-gradient-to-r from-[var(--primary)] to-[#A78BFA] left-0" />
              <div className="w-16 h-16 rounded-full bg-[var(--surface-2)] flex items-center justify-center mx-auto mb-6">
                <Sparkles className="w-8 h-8 text-[#A78BFA]" />
              </div>
              <h2 className="text-xl font-bold text-[var(--foreground)] mb-3">Bring Your Own Key</h2>
              <p className="text-sm text-[var(--muted-foreground)] mb-8 leading-relaxed">
                To chat with Tempo AI and get personalized productivity insights, please enter your personal Google Gemini API key in your Settings.
              </p>
              <div className="flex gap-4 w-full">
                <Button onClick={() => setShowApiKeyPrompt(false)} className="flex-1 bg-[var(--surface-2)] text-[var(--foreground)] hover:bg-[var(--surface-3)] font-bold">
                  Cancel
                </Button>
                <Button onClick={() => window.location.href = "/dashboard/settings"} className="flex-1 bg-[var(--primary)] text-[var(--primary-foreground)] hover:opacity-90 font-bold shadow-lg shadow-[#8BACFF]/20">
                  Go to Settings
                </Button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-full pb-4">
        {/* Chat Window */}
        <div className="lg:col-span-8 flex flex-col h-full bg-[var(--surface-1)] border border-[var(--border)] rounded-2xl overflow-hidden relative shadow-lg">
          <div className="absolute top-0 right-0 w-96 h-96 bg-[#A78BFA]/5 rounded-full blur-[100px] pointer-events-none" />
          
          {/* Header */}
          <div className="p-4 border-b border-[var(--border)] flex items-center gap-4 bg-[var(--surface-0)]/50 backdrop-blur-md relative z-10">
            <motion.div animate={{ scale: [1, 1.05, 1] }} transition={{ duration: 3, repeat: Infinity }}
              className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#8BACFF] to-[#A78BFA] flex items-center justify-center shadow-lg shadow-[#A78BFA]/20 relative">
              <Bot className="w-6 h-6 text-white" />
              <div className="absolute -bottom-1 -right-1 w-3.5 h-3.5 rounded-full bg-[#6EE7B7] border-2 border-[var(--surface-0)]" />
            </motion.div>
            <div className="flex-1">
              <h3 className="text-base font-bold text-[var(--foreground)] tracking-tight">Tempo AI Coach</h3>
              <p className="text-xs font-medium text-[#6EE7B7] flex items-center gap-1.5 mt-0.5">
                Online — Powered by Gemini
              </p>
            </div>
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#A78BFA]/10 border border-[#A78BFA]/20">
              <Sparkles className="w-3.5 h-3.5 text-[#A78BFA]" />
              <span className="text-[11px] font-bold text-[#A78BFA] tracking-wider uppercase">Pro</span>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-5 md:p-6 space-y-6 scrollbar-hide relative z-10">
            {showWelcome && (
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="flex gap-4 max-w-[85%] mr-auto">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#8BACFF] to-[#A78BFA] flex items-center justify-center flex-shrink-0 shadow-md">
                  <Bot className="w-5 h-5 text-white" />
                </div>
                <div className="rounded-2xl rounded-tl-sm px-5 py-4 bg-[var(--surface-2)] text-[var(--foreground)] border border-[var(--border)]">
                  <div className="whitespace-pre-wrap">{"Hey! I'm Tempo, your AI time coach. 🚀\n\nI can analyze your time data and help you find patterns, optimize your schedule, and build better habits.\n\nHere are some things you can ask me:\n• How was my productivity this week?\n• When am I most focused?\n• How do I compare to my goals?\n\nWhat would you like to know?"}</div>
                </div>
              </motion.div>
            )}

            {messages.map((msg, idx) => {
              const text = getMessageText(msg);
              if (!text) return null;
              
              return (
                <motion.div key={idx} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}
                  className={`flex gap-4 max-w-[85%] ${msg.role === "user" ? "ml-auto flex-row-reverse" : "mr-auto"}`}
                >
                  {msg.role === "assistant" && (
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#8BACFF] to-[#A78BFA] flex items-center justify-center flex-shrink-0 shadow-md">
                      <Bot className="w-5 h-5 text-white" />
                    </div>
                  )}
                  {msg.role === "user" && (
                    <div className="w-10 h-10 rounded-xl bg-[var(--surface-3)] flex items-center justify-center flex-shrink-0 border border-[var(--border)]">
                      <User className="w-5 h-5 text-[var(--foreground)]" />
                    </div>
                  )}
                  <div className={`rounded-2xl px-5 py-4 text-[15px] leading-relaxed relative ${
                    msg.role === "user"
                      ? "bg-[var(--primary)] text-[var(--primary-foreground)] rounded-tr-sm"
                      : "bg-[var(--surface-2)] text-[var(--foreground)] border border-[var(--border)] rounded-tl-sm"
                  }`}>
                    <div className="whitespace-pre-wrap">{text}</div>
                  </div>
                </motion.div>
              );
            })}

            {isStreaming && (messages.length === 0 || messages[messages.length - 1]?.role === 'user') && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex gap-4 max-w-[85%] mr-auto">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#8BACFF] to-[#A78BFA] flex items-center justify-center flex-shrink-0 shadow-md">
                  <Bot className="w-5 h-5 text-white" />
                </div>
                <div className="bg-[var(--surface-2)] border border-[var(--border)] rounded-2xl rounded-tl-sm px-5 py-4 flex items-center">
                  <div className="flex gap-1.5">
                    {[0, 1, 2].map(i => (
                      <motion.span key={i} animate={{ y: [-3, 3, -3], opacity: [0.5, 1, 0.5] }} transition={{ duration: 0.8, repeat: Infinity, delay: i * 0.2 }}
                        className="w-2.5 h-2.5 rounded-full bg-[#A78BFA]" />
                    ))}
                  </div>
                </div>
              </motion.div>
            )}
            <div ref={scrollRef} className="h-4" />
          </div>

          {/* Input Area */}
          <div className="bg-[var(--surface-0)]/80 backdrop-blur-md border-t border-[var(--border)] p-4 relative z-10">
            <AnimatePresence>
              {(showWelcome || messages.length <= 2) && !isStreaming && (
                <motion.div initial={{ opacity: 0, y: 10, height: 0 }} animate={{ opacity: 1, y: 0, height: "auto" }} exit={{ opacity: 0, y: 10, height: 0 }}
                  className="flex flex-wrap gap-2 pb-4 overflow-hidden"
                >
                  {suggestions.map((s) => (
                    <motion.button key={s} whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} onClick={() => handleQuickSend(s)}
                      className="text-xs font-medium px-3.5 py-2 rounded-xl bg-[var(--surface-2)] text-[var(--foreground)] border border-[var(--border)] hover:border-[#8BACFF]/50 hover:bg-[#8BACFF]/10 hover:text-[#8BACFF] transition-all flex items-center gap-1.5"
                      type="button"
                    >
                      <Sparkles className="w-3 h-3 text-[var(--muted-foreground)]" />
                      {s}
                    </motion.button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>

            <form onSubmit={handleFormSubmit} className="relative group">
              <div className="absolute -inset-0.5 bg-gradient-to-r from-[#8BACFF]/30 to-[#A78BFA]/30 rounded-2xl blur opacity-0 group-focus-within:opacity-100 transition duration-500" />
              <div className="relative flex items-center bg-[var(--surface-1)] border border-[var(--border)] rounded-xl overflow-hidden shadow-inner">
                <input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Ask Tempo anything about your time..."
                  className="flex-1 h-14 pl-5 pr-2 bg-transparent text-[15px] text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] focus:outline-none"
                  disabled={isStreaming}
                />
                <div className="pr-3 flex items-center gap-2">
                  <kbd className="hidden sm:flex items-center gap-1 px-2 py-1 rounded-md bg-[var(--surface-3)] text-[10px] text-[var(--muted-foreground)] font-mono font-bold">
                    <CornerDownLeft className="w-3 h-3" /> ENTER
                  </kbd>
                  <Button type="submit" disabled={isStreaming || !input.trim()}
                    className="h-10 w-10 p-0 rounded-lg bg-[var(--primary)] text-[var(--primary-foreground)] hover:opacity-90 transition-opacity disabled:opacity-50"
                  >
                    <Send className="w-4 h-4 ml-0.5" />
                  </Button>
                </div>
              </div>
            </form>
            <p className="text-[10px] uppercase tracking-wider font-semibold text-[var(--muted-foreground)] mt-3 text-center opacity-70">
              Tempo analyzes your logged data to provide personalized insights
            </p>
          </div>
        </div>

        {/* Context Panel */}
        <div className="lg:col-span-4 hidden lg:flex flex-col gap-6 overflow-y-auto pr-2 pb-4 scrollbar-hide">
          <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 }}>
            <div className="bg-[var(--surface-1)] border border-[var(--border)] rounded-2xl p-5 shadow-sm">
              <div className="flex items-center justify-between mb-5">
                <h3 className="text-sm font-bold text-[var(--foreground)] uppercase tracking-wider">Automated Insights</h3>
                <Sparkles className="w-4 h-4 text-[#A78BFA]" />
              </div>
              <div className="space-y-3">
                {quickInsights.map((insight, i) => {
                  const colors = {
                    emerald: "bg-[#6EE7B7]/10 border-[#6EE7B7]/20 text-[#6EE7B7]",
                    cyan: "bg-[#8BACFF]/10 border-[#8BACFF]/20 text-[#8BACFF]",
                    purple: "bg-[#A78BFA]/10 border-[#A78BFA]/20 text-[#A78BFA]",
                    amber: "bg-[#FBBF24]/10 border-[#FBBF24]/20 text-[#FBBF24]"
                  };
                  const colorClass = colors[insight.color as keyof typeof colors];
                  
                  return (
                    <motion.div key={insight.title} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 + i * 0.1 }}
                      className={`p-4 rounded-xl border cursor-pointer hover:scale-[1.02] transition-transform ${colorClass}`}
                      onClick={() => handleQuickSend(`Tell me more about: ${insight.title}`)}
                    >
                      <p className="text-sm font-bold mb-1.5 flex items-center gap-2">
                        <span>{insight.emoji}</span> {insight.title}
                      </p>
                      <p className="text-xs text-[var(--foreground)] opacity-90 leading-relaxed font-medium">{insight.body}</p>
                    </motion.div>
                  );
                })}
              </div>
            </div>
          </motion.div>

          <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.5 }}>
            <GlassSurface className="p-5">
              <div className="flex items-center gap-2 mb-2">
                <Target className="w-4 h-4 text-[#A78BFA]" />
                <span className="text-xs font-bold text-[var(--foreground)] uppercase tracking-wider">Pro Tip</span>
              </div>
              <p className="text-xs text-[var(--muted-foreground)] leading-relaxed font-medium">
                Ask Tempo to create a &ldquo;weekly review&rdquo; that highlights your biggest wins and areas for improvement based on the time you logged this week.
              </p>
            </GlassSurface>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
