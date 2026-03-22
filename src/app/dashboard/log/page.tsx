"use client";

import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Button } from "@/components/ui/button";
import GlassSurface from "@/components/special/GlassSurface";
import PixelCard from "@/components/special/PixelCard";
import CountUp from "@/components/special/CountUp";
import { toast } from "sonner";
import { Send, Clock, Zap, Tag, Sparkles, ChevronDown, Bot, Pencil, Trash2, TrendingUp, Calendar, BatteryWarning } from "lucide-react";
import { calculateDailyMetrics } from "@/lib/scoring";

function TodaySummary({ entries }: { entries: any[] }) {
  const today = new Date().toISOString().split('T')[0];
  const todayEntries = entries.filter(e => e.logged_at?.startsWith(today));
  
  const totalMin = todayEntries.reduce((acc, e) => acc + (e.duration_min || 0), 0);
  
  const metrics = calculateDailyMetrics(todayEntries);
  const isExhausted = metrics.netEnergy < 50;

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
      <div className="bg-[var(--surface-1)] border border-[var(--border)] rounded-2xl p-6">
        <div className="flex items-center justify-between mb-5">
          <h3 className="text-sm font-bold text-[var(--foreground)] uppercase tracking-wider">Today's Summary</h3>
          <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--muted-foreground)] bg-[var(--surface-2)] px-2.5 py-1 rounded-full border border-[var(--border)]">
            <Calendar className="w-3.5 h-3.5" />
            {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-4">
          <PixelCard className="rounded-xl bg-[var(--surface-2)] border border-transparent hover:border-[var(--primary)]/20 transition-colors">
            <div className="p-4 text-center">
              <p className="text-3xl font-bold tracking-tight text-[#8BACFF]">
                <CountUp to={totalMin / 60} suffix="h" decimals={1} />
              </p>
              <p className="text-xs font-semibold text-[var(--muted-foreground)] mt-1 uppercase tracking-wider">Logged</p>
            </div>
          </PixelCard>
          <PixelCard className="rounded-xl bg-[var(--surface-2)] border border-transparent hover:border-[var(--primary)]/20 transition-colors">
            <div className="p-4 text-center">
              <p className="text-3xl font-bold tracking-tight text-[#6EE7B7]">
                <CountUp to={todayEntries.length} />
              </p>
              <p className="text-xs font-semibold text-[var(--muted-foreground)] mt-1 uppercase tracking-wider">Entries</p>
            </div>
          </PixelCard>
          <PixelCard className={`rounded-xl bg-[var(--surface-2)] border ${isExhausted ? 'border-[#F87171]/50' : 'border-transparent hover:border-[var(--primary)]/20'} transition-colors`}>
            <div className="p-4 text-center relative overflow-hidden">
              {isExhausted && <div className="absolute top-0 w-full h-1 bg-[#F87171] left-0 shadow-[0_0_15px_#F87171]" />}
              <p className={`text-3xl font-bold tracking-tight flex items-center justify-center gap-2 ${isExhausted ? 'text-[#F87171]' : 'text-[var(--foreground)]'} capitalize`}>
                <CountUp to={metrics.netEnergy} suffix="%" /> 
                {isExhausted && <BatteryWarning className="w-5 h-5 ml-1 animate-pulse text-[#F87171]" />}
              </p>
              <div className="flex flex-col items-center mt-1">
                <span className="text-xs font-semibold text-[var(--muted-foreground)] uppercase tracking-wider">Avg Energy</span>
                <span className={`text-[10px] font-bold ${metrics.multiplier > 1 ? 'text-[#6EE7B7]' : metrics.multiplier < 1 ? 'text-[#F87171]' : 'text-[#8BACFF]'}`}>
                  {metrics.multiplier}x Point Multiplier
                </span>
              </div>
            </div>
          </PixelCard>
        </div>
      </div>
    </motion.div>
  );
}

export default function LogPage() {
  const [text, setText] = useState("");
  const [isLogging, setIsLogging] = useState(false);
  const [showAllTags, setShowAllTags] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const [categories, setCategories] = useState<any[]>([]);
  const [entries, setEntries] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Edit State
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editData, setEditData] = useState<any>({});
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    textareaRef.current?.focus();
    loadData();
  }, []);

  // Poll for updates if any entry is still pending
  useEffect(() => {
    if (entries.some(e => e.processing_status === 'pending')) {
      const timer = setInterval(() => {
        loadData(true);
      }, 5000);
      return () => clearInterval(timer);
    }
  }, [entries]);

  async function loadData(silent = false) {
    try {
      if (!silent) setLoading(true);
      const [catsRes, entriesRes] = await Promise.all([
        fetch("/api/user/categories"),
        fetch("/api/entries?per_page=20")
      ]);
      const catsData = await catsRes.json();
      const entriesData = await entriesRes.json();
      
      setCategories(catsData.data || []);
      setEntries(entriesData.data || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }

  async function handleLog() {
    if (text.trim().length < 3) {
      toast.error("Entry must be at least 3 characters");
      return;
    }
    setIsLogging(true);
    try {
      const key = localStorage.getItem("user_gemini_key");
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (key) headers["x-gemini-key"] = key;

      const res = await fetch("/api/entries", {
        method: "POST",
        headers,
        body: JSON.stringify({ raw_text: text, logged_at: new Date().toISOString() })
      });
      const data = await res.json();
      
      if (!res.ok) throw new Error(data.error);

      // Extract details
      const entry = data.data;
      const hrs = (entry.duration_min || 0) / 60;
      let points = 0;
      if (entry.category === "good") points = Math.round(10 * hrs);
      else if (entry.category === "average") points = Math.round(2 * hrs);
      else if (entry.category === "bad") points = -Math.round(8 * hrs);

      if (points >= 30) {
        toast.success(`🎉 INSANE PRODUCTIVITY! You just earned +${points} points for this session! Keep it up!`, {
          duration: 5000,
          style: { background: "#6EE7B7", color: "#000", fontWeight: "bold", border: "none" },
          icon: '🚀'
        });
      } else if (points >= 15) {
         toast.success(`Way to go! +${points} points added to your score. ✨`);
      } else if (points > 0) {
         toast.success(`Entry logged! +${points} points earning. 🎯`);
      } else if (points < 0) {
         toast.error(`Entry logged. ${points} points. Try to limit distractions! ⚠️`);
      } else {
         toast.success("Entry logged!");
      }

      setText("");
      // Add optimistically to top of list
      setEntries([data.data, ...entries]);
      
      // Re-calculate today's metrics to check for battery exhaustion AFTER a successful log
      const today = new Date().toISOString().split('T')[0];
      const todayLogs = [data.data, ...entries].filter(e => e.logged_at?.startsWith(today));
      const latestMetrics = calculateDailyMetrics(todayLogs);
      
      if (latestMetrics.netEnergy < 50) {
        toast.error("⚠️ ENERGY CRITICAL! Your average energy has dropped below 50%. You need to step away from the screen, do some stretches, or take a walk to restore your focus output!");
      }

      // 100-Point Milestone Gamification popup
      const lastNotified = parseInt(localStorage.getItem(`milestone_${today}`) || "0");
      const currentHundreds = Math.floor(latestMetrics.totalPoints / 100);
      if (currentHundreds > lastNotified) {
         toast.success(`🎉 INCREDIBLE! You passed ${currentHundreds * 100} points today! Keeping this pace up will skyrocket your weekly grade.`);
         localStorage.setItem(`milestone_${today}`, currentHundreds.toString());
      }

    } catch (e: any) {
      toast.error(e.message || "Failed to log entry");
    } finally {
      setIsLogging(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this entry?")) return;
    try {
      const res = await fetch(`/api/entries/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete");
      setEntries(entries.filter(e => e.id !== id));
      toast.success("Entry deleted");
    } catch (err) {
      toast.error("Could not delete entry");
    }
  }

  async function handleEditSave() {
    if (!editingId) return;
    setIsSaving(true);
    try {
      const res = await fetch(`/api/entries/${editingId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editData),
      });
      if (!res.ok) throw new Error("Failed to update");
      const { data } = await res.json();
      setEntries(entries.map(e => e.id === editingId ? { ...e, ...data } : e));
      setEditingId(null);
      toast.success("Entry updated");
    } catch (err) {
      toast.error("Could not update entry");
    } finally {
      setIsSaving(false);
    }
  }

  const quickTags = categories.map(c => c.name);
  if (quickTags.length === 0) quickTags.push("Deep work", "Meetings", "Admin", "Learning", "Shallow work");
  
  const displayTags = showAllTags ? quickTags : quickTags.slice(0, 5);

  const categoryColors: Record<string, string> = {};
  categories.forEach(c => categoryColors[c.name] = c.color);

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Log Input */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <GlassSurface opacity={0.5} className="p-6 relative overflow-visible">
          {/* Subtle glow behind input */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-[150%] bg-[var(--primary)]/5 blur-[80px] pointer-events-none" />
          
          <div className="relative z-10">
            <div className="flex items-start gap-4 mb-5">
              <motion.div
                animate={{ rotate: isLogging ? 360 : 0, scale: isLogging ? 1.05 : 1 }}
                transition={{ duration: 1, repeat: isLogging ? Infinity : 0, ease: "linear" }}
                className="w-12 h-12 rounded-[14px] bg-gradient-to-br from-[#8BACFF] to-[#A78BFA] flex items-center justify-center flex-shrink-0 shadow-lg shadow-[#8BACFF]/20"
              >
                {isLogging ? <Bot className="w-6 h-6 text-white" /> : <Clock className="w-6 h-6 text-white" />}
              </motion.div>
              <div className="flex-1 mt-0.5">
                <h2 className="text-xl font-bold text-[var(--foreground)] tracking-tight">What did you work on?</h2>
                <p className="text-sm text-[var(--muted-foreground)] flex items-center gap-1.5 mt-1">
                  <Sparkles className="w-3.5 h-3.5 text-[#A78BFA]" />
                  AI extracts duration, category, and energy level automatically
                </p>
              </div>
            </div>

            <div className="relative group">
              <div className="absolute -inset-0.5 bg-gradient-to-r from-[#8BACFF]/30 to-[#A78BFA]/30 rounded-2xl blur opacity-0 group-focus-within:opacity-100 transition duration-500" />
              <textarea
                ref={textareaRef}
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => { if ((e.metaKey || e.ctrlKey) && e.key === "Enter") handleLog(); }}
                placeholder="e.g. Spent 2 hours on the auth module with high energy, lots of slack interruptions..."
                rows={4}
                className="relative w-full bg-[var(--surface-0)]/80 backdrop-blur-sm border border-[var(--border)] rounded-xl px-5 py-4 text-base text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] focus:outline-none focus:ring-1 focus:ring-[var(--primary)]/50 focus:border-transparent resize-none transition-all leading-relaxed"
                disabled={isLogging}
              />
            </div>

            <div className="flex items-center justify-between mt-5">
              <div className="flex items-center gap-2 flex-wrap max-w-[65%]">
                <Tag className="w-4 h-4 text-[var(--muted-foreground)] mr-1" />
                <AnimatePresence>
                  {displayTags.map((tag) => (
                    <motion.button
                      key={tag}
                      initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }}
                      onClick={() => setText((prev) => prev + (prev ? " — " : "") + tag)}
                      className="text-xs font-medium px-3 py-1.5 rounded-full bg-[var(--surface-2)] text-[var(--foreground)] hover:bg-[#8BACFF]/15 hover:text-[#8BACFF] border border-[var(--border)] hover:border-[#8BACFF]/30 transition-all press-effect"
                      disabled={isLogging}
                    >
                      {tag}
                    </motion.button>
                  ))}
                </AnimatePresence>
                {quickTags.length > 5 && (
                  <button onClick={() => setShowAllTags(!showAllTags)} className="text-xs font-semibold text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors flex items-center gap-1 px-2 py-1" disabled={isLogging}>
                    <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showAllTags ? 'rotate-180' : ''}`} />
                    {showAllTags ? 'Less' : 'More'}
                  </button>
                )}
              </div>
              <div className="flex items-center gap-4">
                <span className="text-xs font-mono text-[var(--muted-foreground)]">{text.length} / 2000</span>
                <Button
                  onClick={handleLog} disabled={isLogging || text.length < 3}
                  className="h-11 px-6 bg-[var(--primary)] text-[var(--primary-foreground)] font-semibold rounded-xl hover:opacity-90 transition-all disabled:opacity-50 press-effect group"
                >
                  {isLogging ? (
                    <span className="flex items-center gap-2">
                      <Zap className="w-4 h-4 animate-pulse" /> Processing
                    </span>
                  ) : (
                    <span className="flex items-center gap-2">
                      <Send className="w-4 h-4" /> Log Entry
                    </span>
                  )}
                </Button>
              </div>
            </div>
          </div>
        </GlassSurface>
      </motion.div>

      {/* Summary */}
      {!loading && <TodaySummary entries={entries} />}

      {/* Today's Entries */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="space-y-4">
        <div className="flex items-center justify-between pb-2 border-b border-[var(--border)]">
          <h3 className="text-base font-bold text-[var(--foreground)]">Recent Logbook</h3>
          <span className="text-xs font-bold text-[var(--muted-foreground)] uppercase tracking-wider">{entries.length} entries shown</span>
        </div>

        {loading ? (
          <div className="p-8 text-center text-[var(--muted-foreground)] animate-pulse">Loading logs...</div>
        ) : entries.length === 0 ? (
          <div className="p-8 text-center text-[var(--muted-foreground)]">No logs yet. Create your first entry above!</div>
        ) : (
          <div className="space-y-3">
            {entries.map((entry, i) => {
              const date = new Date(entry.logged_at);
              const timeStr = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
              const isPending = entry.processing_status === 'pending';
              
              if (editingId === entry.id) {
                return (
                  <motion.div key={entry.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="bg-[var(--surface-1)] border border-[var(--primary)] rounded-2xl p-4 md:p-5 shadow-lg shadow-[var(--primary)]/10">
                    <div className="flex flex-col gap-3">
                      <input 
                        value={editData.activity_name || ""} 
                        onChange={e => setEditData({...editData, activity_name: e.target.value})}
                        className="bg-[var(--surface-2)] border border-[var(--border)] focus:border-[var(--primary)] outline-none rounded-xl px-4 py-2.5 text-sm font-medium text-[var(--foreground)]"
                        placeholder="Activity name"
                      />
                      <div className="flex gap-3">
                        <div className="relative w-32">
                          <Clock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted-foreground)]" />
                          <input 
                            type="number"
                            value={editData.duration_min || 0} 
                            onChange={e => setEditData({...editData, duration_min: parseInt(e.target.value) || 0})}
                            className="w-full bg-[var(--surface-2)] border border-[var(--border)] focus:border-[var(--primary)] outline-none rounded-xl pl-9 pr-3 py-2.5 text-sm font-medium text-[var(--foreground)]"
                            placeholder="Mins"
                          />
                        </div>
                        <div className="relative flex-1">
                          <Tag className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted-foreground)]" />
                          <select 
                            value={editData.category || ""} 
                            onChange={e => setEditData({...editData, category: e.target.value})}
                            className="w-full bg-[var(--surface-2)] border border-[var(--border)] focus:border-[var(--primary)] outline-none rounded-xl pl-9 pr-3 py-2.5 text-sm font-medium text-[var(--foreground)] appearance-none"
                          >
                            {categories.map(c => <option key={c.slug} value={c.slug}>{c.name}</option>)}
                          </select>
                        </div>
                      </div>
                      <div className="flex justify-end gap-2 mt-2">
                        <Button variant="ghost" onClick={() => setEditingId(null)} className="rounded-xl px-5 text-[var(--muted-foreground)] hover:text-[var(--foreground)]">Cancel</Button>
                        <Button onClick={handleEditSave} disabled={isSaving} className="rounded-xl px-6 bg-[var(--primary)] text-white hover:bg-[var(--primary)]/90 shadow-md">
                          {isSaving ? "Saving..." : "Save Changes"}
                        </Button>
                      </div>
                    </div>
                  </motion.div>
                );
              }

              return (
              <motion.div key={entry.id} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.4, delay: 0.1 + i * 0.05 }}>
                <div className="bg-[var(--surface-1)] hover:bg-[var(--surface-2)] border border-[var(--border)] rounded-2xl p-4 md:p-5 group cursor-pointer transition-colors relative overflow-hidden">
                  {isPending && (
                    <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-[#8BACFF] via-[#A78BFA] to-[#8BACFF] animate-gradient-x" style={{ backgroundSize: '200% 200%' }} />
                  )}
                  
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-4 flex-1">
                      <div className="flex flex-col items-center gap-2 mt-0.5">
                        <span className="text-xs font-bold font-mono text-[var(--muted-foreground)] whitespace-nowrap bg-[var(--surface-2)] px-2 py-1 rounded-md">{timeStr}</span>
                        {!isPending && entry.energy_level && (
                          <div className={`w-2.5 h-2.5 rounded-full ${entry.energy_level === "high" ? "bg-[#6EE7B7] shadow-[0_0_8px_rgba(110,231,183,0.5)]" : entry.energy_level === "medium" ? "bg-[#FBBF24]" : "bg-[#F87171]"}`} title={`${entry.energy_level} energy`} />
                        )}
                      </div>
                      <div className="flex-1">
                        <p className="text-[15px] font-medium text-[var(--foreground)] group-hover:text-[var(--primary)] transition-colors leading-relaxed">
                          {entry.activity_name || entry.raw_text}
                        </p>
                        
                        {isPending ? (
                          <div className="mt-3 flex items-center gap-2 text-xs text-[#A78BFA] animate-pulse font-medium">
                            <Bot className="w-3.5 h-3.5" /> AI is classifying...
                          </div>
                        ) : (
                          <div className="flex items-center gap-3 mt-3 flex-wrap">
                            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-md bg-[var(--surface-2)] border border-[var(--border)] text-[var(--foreground)]">
                              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: categoryColors[entry.category] || "#8BACFF" }} />
                              {entry.category || "Uncategorized"}
                            </span>
                            <span className="text-xs font-medium text-[var(--muted-foreground)] flex items-center gap-1.5">
                              <Clock className="w-3.5 h-3.5 text-[var(--foreground)]/60" /> {entry.duration_min}m
                            </span>
                            {entry.ai_confidence && (
                              <span className="text-[11px] font-bold text-[#A78BFA] flex items-center gap-1 bg-[#A78BFA]/10 px-2 py-0.5 rounded-md border border-[#A78BFA]/20">
                                <Bot className="w-3 h-3" /> {Math.round(entry.ai_confidence * 100)}% AI
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                    
                    <div className="opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1.5 self-center">
                      <button onClick={(e) => { e.preventDefault(); e.stopPropagation(); setEditingId(entry.id); setEditData(entry); }} className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--surface-3)] transition-all">
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button onClick={(e) => { e.preventDefault(); e.stopPropagation(); handleDelete(entry.id); }} className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--muted-foreground)] hover:text-[#F87171] hover:bg-[#F87171]/10 transition-all">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </motion.div>
            )})}
          </div>
        )}
      </motion.div>
    </div>
  );
}
