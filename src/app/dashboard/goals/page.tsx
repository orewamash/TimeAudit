"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Button } from "@/components/ui/button";
import GlassSurface from "@/components/special/GlassSurface";
import PixelCard from "@/components/special/PixelCard";
import CountUp from "@/components/special/CountUp";
import { Target, Plus, Flame, X, Trophy, TrendingUp, Clock, Calendar, Edit3, Trash2, Check, ArrowRight, Loader2, Sparkles, PartyPopper } from "lucide-react";
import { toast } from "sonner";
import { classifyActivityText } from "@/lib/scoring";
import { pushNotification } from "@/lib/notifications";

interface Goal {
  id: string;
  title: string;
  category_slug: string;
  target_min: number;
  current_progress_min: number;
  pct_complete: number;
  met_today: boolean;
  period: "daily" | "weekly";
  direction: "at_least" | "at_most";
  streak_days?: number;
  best_streak?: number;
  created_at: string;
}

const CATEGORY_COLORS: Record<string, string> = {
  deep_work: "#8BACFF",
  meetings: "#FBBF24",
  learning: "#6EE7B7",
  admin: "#F0C27A",
  shallow_work: "#F47C7C",
};

function getCategoryColor(slug: string) {
  return CATEGORY_COLORS[slug] || "#A78BFA";
}

function getCategoryLabel(slug: string) {
  return slug?.replace(/_/g, " ").replace(/\b\w/g, c => c.toUpperCase()) || "Other";
}

function AnimatedProgressRing({ progress, size = 96, index = 0, colorClass = "text-[var(--primary)]" }: { progress: number; size?: number; index?: number; colorClass?: string }) {
  const r = (size - 12) / 2;
  const circumference = 2 * Math.PI * r;
  const isComplete = progress >= 100;
  const strokeClass = isComplete ? "text-[#6EE7B7]" : colorClass;

  return (
    <div className={`relative flex items-center justify-center ${strokeClass}`} style={{ width: size, height: size }}>
      {isComplete && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="absolute inset-0 bg-[#6EE7B7]/10 rounded-full blur-md" />
      )}
      <svg className="-rotate-90 relative z-10" width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="currentColor" strokeWidth="8" className="opacity-10 text-[var(--border)]" />
        <motion.circle
          cx={size / 2} cy={size / 2} r={r} fill="none" stroke="currentColor" strokeWidth="8"
          strokeLinecap="round"
          initial={{ strokeDasharray: `0 ${circumference}`, strokeDashoffset: 0 }}
          animate={{ strokeDasharray: `${(Math.min(progress, 100) / 100) * circumference} ${circumference}` }}
          transition={{ duration: 1.5, delay: 0.3 + index * 0.15, ease: [0.16, 1, 0.3, 1] }}
          className="drop-shadow-[0_0_8px_currentColor]"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center pt-0.5">
        <span className="text-[17px] font-bold text-[var(--foreground)] tracking-tighter">
          {Math.round(progress)}<span className="text-[10px] text-[var(--muted-foreground)] ml-[1px]">%</span>
        </span>
      </div>
    </div>
  );
}

function OverallStats({ goals }: { goals: Goal[] }) {
  const onTrack = goals.filter(g => !g.met_today && g.current_progress_min > 0).length;
  const bestStreak = goals.length > 0 ? Math.max(...goals.map(g => g.best_streak || 0)) : 0;
  const currentStreak = goals.length > 0 ? Math.max(...goals.map(g => g.streak_days || 0)) : 0;
  const completionRate = goals.length > 0 ? Math.round((onTrack / goals.length) * 100) : 0;

  const stats = [
    { label: "Total Goals", value: String(goals.length), suffix: "", icon: Target, color: "text-[#8BACFF]" },
    { label: "Current Streak", value: String(currentStreak), suffix: " days", icon: Flame, color: "text-[#FBBF24]" },
    { label: "Best Streak", value: String(bestStreak), suffix: " days", icon: Trophy, color: "text-[#A78BFA]" },
    { label: "Completion Rate", value: String(completionRate), suffix: "%", icon: TrendingUp, color: "text-[#6EE7B7]" },
  ];

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {stats.map((stat, i) => (
          <motion.div key={stat.label} initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.15 + i * 0.08 }}>
            <PixelCard className="bg-[var(--surface-1)] h-full">
              <div className="p-5 text-center flex flex-col items-center justify-center min-h-[120px]">
                <stat.icon className={`w-6 h-6 mx-auto mb-3 ${stat.color} drop-shadow-[0_0_8px_currentColor]`} />
                <p className="text-3xl font-bold tracking-tight text-[var(--foreground)] flex items-baseline gap-0.5">
                  <CountUp to={parseInt(stat.value)} />
                  <span className="text-sm font-semibold text-[var(--muted-foreground)]">{stat.suffix}</span>
                </p>
                <p className="text-[10px] font-bold text-[var(--muted-foreground)] uppercase tracking-wider mt-1">{stat.label}</p>
              </div>
            </PixelCard>
          </motion.div>
        ))}
      </div>
    </motion.div>
  );
}

export default function GoalsPage() {
  const [goals, setGoals] = useState<Goal[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [creating, setCreating] = useState(false);
  const [showConfettiGoal, setShowConfettiGoal] = useState<Goal | null>(null);

  // Form state
  const [formTitle, setFormTitle] = useState("");
  const [formTarget, setFormTarget] = useState("180");
  const [formPeriod, setFormPeriod] = useState<"daily" | "weekly">("daily");
  const [formDirection, setFormDirection] = useState<"at_least" | "at_most">("at_least");

  const [logs, setLogs] = useState<any[]>([]);

  const fetchGoals = useCallback(async () => {
    try {
      const [res, logRes] = await Promise.all([
        fetch("/api/goals"),
        fetch("/api/entries?per_page=500")
      ]);
      const json = await res.json();
      const logJson = await logRes.json();
      
      if (json.data) {
        setGoals(json.data);
        
        // Check for newly completed goals that haven't been acknowledged
        const acknowledged = JSON.parse(localStorage.getItem("acknowledged_goals") || "[]");
        const unseenCompleted = json.data.find((g: Goal) => g.pct_complete >= 100 && !acknowledged.includes(g.id));
        if (unseenCompleted) {
          setShowConfettiGoal(unseenCompleted);
          pushNotification("Goal Crushed! 🎉", `You successfully completed "${unseenCompleted.title}". Incredible focus!`, "success");
        }
      }
      if (logJson.data) setLogs(logJson.data);
    } catch (err) {
      console.error("Failed to fetch data:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchGoals(); }, [fetchGoals]);

  async function handleCreateGoal() {
    if (!formTitle.trim()) return toast.error("Please enter a goal name");
    
    // Check if the user is creating a "Bad" goal 
    const classificationParams = classifyActivityText(formTitle);
    if (classificationParams.classification === "bad") {
      const proceed = window.confirm(
        "⚠️ CAUTION: This goal involves a distracting activity. Completing this will REDUCE your Daily Score. Are you sure you want to track this?"
      );
      if (!proceed) return;
    }

    setCreating(true);

    try {
      const res = await fetch("/api/goals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: formTitle,
          category_slug: classificationParams.classification,
          target_min: parseInt(formTarget) || 180,
          period: formPeriod,
          direction: formDirection,
        }),
      });

      if (res.ok) {
        toast.success("Goal created!");
        setShowForm(false);
        setFormTitle(""); setFormTarget("180");
        fetchGoals();
      } else {
        const err = await res.json();
        toast.error(err.error || "Failed to create goal");
      }
    } catch {
      toast.error("Network error");
    } finally {
      setCreating(false);
    }
  }

  async function handleDeleteGoal(id: string) {
    try {
      const res = await fetch(`/api/goals?id=${id}`, { method: "DELETE" });
      if (res.ok) {
        toast.success("Goal removed");
        setGoals(prev => prev.filter(g => g.id !== id));
      }
    } catch {
      toast.error("Failed to delete goal");
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 text-[var(--primary)] animate-spin" />
      </div>
    );
  }

  function handleAcknowledgeGoal() {
    if (!showConfettiGoal) return;
    const acknowledged = JSON.parse(localStorage.getItem("acknowledged_goals") || "[]");
    acknowledged.push(showConfettiGoal.id);
    localStorage.setItem("acknowledged_goals", JSON.stringify(acknowledged));
    
    setShowConfettiGoal(null);
    setShowForm(true); // Open the form to recommend adding new goals
    toast.success("Momentum check! Try setting 2 new productive goals to keep the streak alive!");
  }

  function handleDismissCongratulation() {
    if (!showConfettiGoal) return;
    const acknowledged = JSON.parse(localStorage.getItem("acknowledged_goals") || "[]");
    acknowledged.push(showConfettiGoal.id);
    localStorage.setItem("acknowledged_goals", JSON.stringify(acknowledged));
    setShowConfettiGoal(null);
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      {/* Confetti Completion Modal */}
      <AnimatePresence>
        {showConfettiGoal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-md">
            <motion.div 
              initial={{ opacity: 0, scale: 0.8, y: 30 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.8, y: 30 }}
              className="w-full max-w-lg bg-[var(--surface-1)] border border-[#A78BFA]/50 rounded-2xl shadow-[0_0_80px_rgba(167,139,250,0.2)] overflow-hidden relative"
            >
              <div className="absolute inset-0 bg-gradient-to-b from-[#A78BFA]/10 to-transparent pointer-events-none" />
              <div className="p-8 relative z-10 text-center flex flex-col items-center">
                <div className="w-20 h-20 rounded-full bg-gradient-to-br from-[#8BACFF] to-[#A78BFA] flex items-center justify-center mb-6 shadow-xl shadow-[#A78BFA]/30">
                  <PartyPopper className="w-10 h-10 text-white" />
                </div>
                
                <h2 className="text-3xl font-extrabold text-[var(--foreground)] tracking-tight mb-2">Goal Crushed! 🎉</h2>
                <p className="text-lg font-medium text-[var(--muted-foreground)] mb-6">
                  You successfully completed <span className="text-[#A78BFA] font-bold">"{showConfettiGoal.title}"</span>. Incredible focus!
                </p>
                
                <div className="w-full bg-[var(--surface-2)] border border-[var(--border)] rounded-xl p-5 mb-8 text-left">
                  <div className="flex gap-3">
                    <Sparkles className="w-5 h-5 text-[#6EE7B7] flex-shrink-0" />
                    <p className="text-sm font-medium text-[var(--foreground)] leading-relaxed">
                      AI Recommendation: The secret to high productivity is never losing momentum. <span className="text-[#6EE7B7] font-bold">Set 2 new stretch goals right now</span> to maximize your Gamification points.
                    </p>
                  </div>
                </div>

                <div className="flex gap-3 w-full">
                  <Button onClick={handleDismissCongratulation} className="flex-1 bg-[var(--surface-2)] text-[var(--foreground)] hover:bg-[var(--surface-3)] h-12 rounded-xl border border-[var(--border)] font-bold">
                    Maybe Later
                  </Button>
                  <Button onClick={handleAcknowledgeGoal} className="flex-1 bg-gradient-to-r from-[#8BACFF] to-[#A78BFA] hover:opacity-90 text-white h-12 rounded-xl font-bold shadow-lg shadow-[#A78BFA]/25">
                    <Plus className="w-5 h-5 mr-2" /> Set New Goals
                  </Button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold text-[var(--foreground)] tracking-tight">Your Goals</h2>
          <p className="text-sm font-medium text-[var(--muted-foreground)] mt-2">Track daily and weekly targets, build streaks, and stay consistent.</p>
        </div>
        <Button onClick={() => setShowForm(true)}
          className="bg-[var(--primary)] text-[var(--primary-foreground)] font-semibold rounded-xl hover:opacity-90 transition-all press-effect h-11 px-6 w-fit shadow-[0_0_20px_rgba(139,172,255,0.3)] hover:shadow-[0_0_30px_rgba(139,172,255,0.5)]"
        >
          <Plus className="w-5 h-5 mr-2" /> Create Goal
        </Button>
      </motion.div>

      {/* Stats Overview */}
      <OverallStats goals={goals} />

      {/* Empty state */}
      {goals.length === 0 && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-16">
          <div className="w-20 h-20 mx-auto rounded-2xl bg-[var(--surface-2)] border border-[var(--border)] flex items-center justify-center mb-6">
            <Target className="w-10 h-10 text-[var(--muted-foreground)]" />
          </div>
          <h3 className="text-xl font-bold text-[var(--foreground)] mb-2">No goals yet</h3>
          <p className="text-sm text-[var(--muted-foreground)] mb-6">Create your first goal to start tracking your progress.</p>
          <Button onClick={() => setShowForm(true)}
            className="bg-[var(--primary)] text-[var(--primary-foreground)] font-semibold rounded-xl press-effect h-11 px-6"
          >
            <Plus className="w-5 h-5 mr-2" /> Create Your First Goal
          </Button>
        </motion.div>
      )}

      {/* Goal Cards Grid */}
      {goals.filter(g => g.pct_complete < 100).length > 0 && (
        <div className="mt-10 mb-4 flex items-center gap-2 text-[var(--muted-foreground)]">
          <Target className="w-5 h-5" />
          <h3 className="text-xl font-bold text-[var(--foreground)] tracking-tight">Goals In Progress</h3>
        </div>
      )}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mt-4">
        {goals.filter(g => g.pct_complete < 100).map((goal, i) => {
          const progress = goal.pct_complete || 0;
          const isComplete = goal.met_today;
          const ringColor = `text-[${getCategoryColor(goal.category_slug)}]`;

          return (
            <motion.div key={goal.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 + i * 0.1 }}>
              <div className={`p-6 bg-[var(--surface-1)] hover:bg-[var(--surface-2)] border rounded-2xl transition-all group relative overflow-hidden ${
                isComplete ? "border-[#6EE7B7]/30 shadow-[0_0_30px_rgba(110,231,183,0.05)]" : "border-[var(--border)]"
              }`}>
                {isComplete && <div className="absolute top-0 right-0 w-64 h-64 bg-[#6EE7B7]/5 rounded-full blur-[60px] pointer-events-none" />}
                
                <div className="flex flex-col sm:flex-row sm:items-center gap-6 relative z-10">
                  <div className="flex-shrink-0 mx-auto sm:mx-0">
                    <AnimatedProgressRing progress={progress} index={i} colorClass={ringColor} />
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <h3 className="text-xl font-bold text-[var(--foreground)] tracking-tight">{goal.title}</h3>
                        {isComplete && (
                          <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", delay: 0.5 }}
                            className="w-6 h-6 rounded-full bg-[#6EE7B7]/20 border border-[#6EE7B7]/30 flex items-center justify-center">
                            <Check className="w-3.5 h-3.5 text-[#6EE7B7]" />
                          </motion.span>
                        )}
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2 flex-wrap mb-4">
                      <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded-md bg-[var(--surface-2)] border border-[var(--border)] text-[var(--foreground)]">
                        <span className="w-2 h-2 rounded-full" style={{ backgroundColor: getCategoryColor(goal.category_slug) }} />
                        {getCategoryLabel(goal.category_slug)}
                      </span>
                      <span className="text-[10px] font-bold text-[var(--muted-foreground)] uppercase tracking-wider px-2 py-1 rounded-md bg-[var(--surface-2)] border border-[var(--border)]">
                        {goal.period}
                      </span>
                      <span className="text-[10px] font-bold text-[var(--muted-foreground)] uppercase tracking-wider px-2 py-1 rounded-md bg-[var(--surface-2)] border border-[var(--border)]">
                        {goal.direction === "at_least" ? "Min Target" : "Max Limit"}
                      </span>
                    </div>
                    
                    <div className="flex items-center gap-3 mb-4">
                      <div className="flex-1 h-2.5 rounded-full bg-[var(--surface-3)] overflow-hidden shadow-inner flex">
                        <motion.div initial={{ width: 0 }} animate={{ width: `${Math.min(progress, 100)}%` }} transition={{ duration: 1.2, delay: 0.4 + i * 0.15, ease: "easeOut" }}
                          className="h-full rounded-full"
                          style={{ backgroundColor: isComplete ? "#6EE7B7" : getCategoryColor(goal.category_slug) }}
                        />
                      </div>
                      <span className="text-xs font-bold text-[var(--foreground)] whitespace-nowrap min-w-[100px] text-right">
                        <span className={isComplete ? "text-[#6EE7B7]" : ""}>{Math.floor(goal.current_progress_min / 60)}h{goal.current_progress_min % 60 > 0 ? ` ${goal.current_progress_min % 60}m` : ""}</span> 
                        <span className="text-[var(--muted-foreground)] mx-1">/</span> 
                        {Math.floor(goal.target_min / 60)}h{goal.target_min % 60 > 0 ? ` ${goal.target_min % 60}m` : ""}
                      </span>
                    </div>
                    
                    <div className="flex items-center justify-between pt-1">
                      <div className="flex items-center gap-4 border border-[var(--border)] bg-[var(--surface-0)] rounded-lg px-3 py-1.5 w-fit">
                        <span className="text-[11px] font-bold uppercase tracking-wider flex items-center gap-1.5">
                          <Flame className={`w-3.5 h-3.5 ${(goal.streak_days || 0) > 0 ? "text-[#FBBF24]" : "text-[var(--muted-foreground)]"}`} />
                          <span className={(goal.streak_days || 0) > 0 ? "text-[var(--foreground)]" : "text-[var(--muted-foreground)]"}>{goal.streak_days || 0} Days</span>
                        </span>
                        <div className="w-[1px] h-3 bg-[var(--border)]" />
                        <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--muted-foreground)] flex items-center gap-1.5 w-fit">
                          <Trophy className="w-3.5 h-3.5 text-[#A78BFA]" />
                          Best: {goal.best_streak || 0}
                        </span>
                      </div>
                      
                      <div className="opacity-0 md:group-hover:opacity-100 flex gap-1.5 transition-opacity">
                        <button onClick={() => handleDeleteGoal(goal.id)} className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--muted-foreground)] bg-[var(--surface-2)] hover:text-[#F87171] hover:bg-[#F87171]/10 border border-transparent hover:border-[#F87171]/20 transition-all">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Goal History Section */}
      {(() => {
        const historyGoals = goals.filter(g => g.pct_complete >= 100);
        if (historyGoals.length === 0) return null;
        return (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }} className="mt-12 pt-8 border-t border-[var(--border)]">
            <div className="flex items-center gap-2 mb-6 text-[var(--muted-foreground)]">
              <Check className="w-5 h-5" />
              <h3 className="text-xl font-bold text-[var(--foreground)] tracking-tight">Goal History</h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 opacity-75">
              {historyGoals.map((goal: any, i: number) => (
                <div key={goal.id} className="p-4 bg-[var(--surface-1)] border border-[#6EE7B7]/20 rounded-xl flex items-center justify-between">
                  <div>
                    <p className="text-sm font-bold text-[var(--foreground)] line-clamp-1">{goal.title}</p>
                    <p className="text-xs font-semibold text-[#6EE7B7] mt-0.5 whitespace-nowrap">Completed {goal.period}</p>
                  </div>
                  <div className="w-10 h-10 rounded-full bg-[#6EE7B7]/10 flex items-center justify-center flex-shrink-0">
                    <Trophy className="w-5 h-5 text-[#6EE7B7]" />
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        );
      })()}

      {/* Streak Calendar */}
      {goals.length > 0 && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}>
          <GlassSurface className="p-6 md:p-8">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-base font-bold text-[var(--foreground)] flex items-center gap-2">
                <Calendar className="w-5 h-5 text-[#8BACFF]" />
                Consistency Map
              </h3>
              <span className="text-xs font-bold text-[var(--muted-foreground)] uppercase tracking-wider px-3 py-1 bg-[var(--surface-2)] rounded-md">Last 30 days</span>
            </div>
            <div className="grid grid-cols-6 sm:grid-cols-10 md:grid-cols-15 gap-2 md:gap-3">
              {Array.from({ length: 30 }, (_, i) => {
                const isToday = i === 29;
                const d = new Date();
                d.setDate(d.getDate() - (29 - i));

                // Calculate Gamified Streak Logic: Points > 0 for that day
                const dayLogs = logs.filter(l => l.logged_at.startsWith(d.toISOString().split("T")[0]));
                let dailyPoints = 0;
                dayLogs.forEach(l => {
                  const hrs = (l.duration_min || 0) / 60;
                  if (l.category === "good") dailyPoints += Math.round(10 * hrs);
                  else if (l.category === "average") dailyPoints += Math.round(2 * hrs);
                  else if (l.category === "bad") dailyPoints -= Math.round(8 * hrs);
                });
                const met = dailyPoints > 0;
                
                return (
                  <motion.div key={i} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.6 + i * 0.015, type: "spring" }}
                    className={`aspect-square rounded-xl transition-all hover:scale-110 cursor-pointer flex items-center justify-center relative overflow-hidden group border ${
                      met 
                        ? "bg-[#6EE7B7]/10 border-[#6EE7B7]/30 hover:bg-[#6EE7B7]/20 text-[#6EE7B7]" 
                        : "bg-[var(--surface-1)] border-[var(--border)] hover:bg-[var(--surface-2)] text-[var(--muted-foreground)]"
                    }`}
                    title={`${d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}: ${met ? "+" + dailyPoints + " Points" : "No positive score"}`}
                  >
                    {met && (
                      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.8 + i * 0.015 }} className="w-full h-full flex justify-center items-center">
                        <div className="absolute inset-0 bg-[#6EE7B7]/10" />
                        <Flame className="w-1/2 h-1/2 opacity-80" />
                      </motion.div>
                    )}
                    {isToday && !met && (
                      <div className="absolute inset-x-0 bottom-1 flex justify-center">
                        <div className="w-1.5 h-1.5 rounded-full bg-[var(--foreground)] animate-pulse" />
                      </div>
                    )}
                    <div className="absolute -top-10 left-1/2 -translate-x-1/2 bg-[var(--surface-3)] text-[var(--foreground)] px-2.5 py-1 rounded-lg text-xs font-bold opacity-0 group-hover:opacity-100 transition-all border border-[var(--border)] shadow-xl whitespace-nowrap z-10 pointer-events-none transform group-hover:-translate-y-1">
                      {d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </GlassSurface>
        </motion.div>
      )}

      {/* Add Goal Modal */}
      <AnimatePresence>
        {showForm && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-[#000000]/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-hidden"
            onClick={() => setShowForm(false)}
          >
            <motion.div initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: -20 }} transition={{ type: "spring", stiffness: 400, damping: 25 }}
              className="bg-[var(--surface-0)]/95 backdrop-blur-xl border border-[var(--border)] rounded-2xl p-7 w-full max-w-lg shadow-[0_0_50px_rgba(139,172,255,0.1)] relative"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Decorative top border */}
              <div className="absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-transparent via-[#8BACFF] to-transparent opacity-50" />
              
              <div className="flex items-center justify-between mb-8">
                <h3 className="text-xl font-bold text-[var(--foreground)] flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#8BACFF]/10 flex items-center justify-center">
                    <Target className="w-5 h-5 text-[#8BACFF]" />
                  </div>
                  New Goal
                </h3>
                <button onClick={() => setShowForm(false)} className="text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors w-8 h-8 rounded-lg hover:bg-[var(--surface-2)] flex items-center justify-center">
                  <X className="w-5 h-5" />
                </button>
              </div>
              
              <div className="space-y-6">
                <div>
                  <label className="text-xs font-bold text-[var(--foreground)] uppercase tracking-wider mb-2 block pl-1">Name</label>
                  <input value={formTitle} onChange={e => setFormTitle(e.target.value)} placeholder="e.g. 3h deep work daily" className="w-full h-12 px-5 rounded-xl bg-[var(--surface-1)] border border-[var(--border)] text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] focus:outline-none focus:border-[var(--primary)]/50 focus:ring-1 focus:ring-[var(--primary)]/50 text-sm transition-all" />
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-bold text-[var(--foreground)] uppercase tracking-wider mb-2 block pl-1">Target (min)</label>
                    <input type="number" value={formTarget} onChange={e => setFormTarget(e.target.value)} placeholder="180" className="w-full h-12 px-5 rounded-xl bg-[var(--surface-1)] border border-[var(--border)] text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] focus:outline-none focus:border-[var(--primary)]/50 focus:ring-1 focus:ring-[var(--primary)]/50 text-sm transition-all" />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-[var(--foreground)] uppercase tracking-wider mb-2 block pl-1">Frequency</label>
                    <div className="relative">
                      <select value={formPeriod} onChange={e => setFormPeriod(e.target.value as "daily" | "weekly")} className="appearance-none w-full h-12 px-5 rounded-xl bg-[var(--surface-1)] border border-[var(--border)] text-[var(--foreground)] focus:outline-none focus:border-[var(--primary)]/50 focus:ring-1 focus:ring-[var(--primary)]/50 text-sm transition-all font-medium cursor-pointer">
                        <option value="daily">Daily</option>
                        <option value="weekly">Weekly</option>
                      </select>
                      <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-[var(--muted-foreground)]">
                        <ArrowRight className="w-4 h-4 rotate-90" />
                      </div>
                    </div>
                  </div>
                </div>
                
                <div>
                   <label className="text-xs font-bold text-[var(--foreground)] uppercase tracking-wider mb-2 block pl-1">Logic</label>
                  <div className="grid grid-cols-2 gap-4">
                    <button onClick={() => setFormDirection("at_least")}
                      className={`h-12 rounded-xl text-sm font-bold transition-all ${
                        formDirection === "at_least" 
                          ? "bg-[#8BACFF]/10 border border-[#8BACFF]/30 text-[#8BACFF] shadow-[0_0_10px_rgba(139,172,255,0.1)]" 
                          : "bg-[var(--surface-1)] border border-[var(--border)] text-[var(--muted-foreground)] hover:bg-[var(--surface-2)]"
                      }`}>
                      At Least (≥)
                    </button>
                    <button onClick={() => setFormDirection("at_most")} 
                      className={`h-12 rounded-xl text-sm font-bold transition-all ${
                        formDirection === "at_most" 
                          ? "bg-[#8BACFF]/10 border border-[#8BACFF]/30 text-[#8BACFF] shadow-[0_0_10px_rgba(139,172,255,0.1)]" 
                          : "bg-[var(--surface-1)] border border-[var(--border)] text-[var(--muted-foreground)] hover:bg-[var(--surface-2)]"
                      }`}>
                      At Most (≤)
                    </button>
                  </div>
                  <p className="text-[10px] uppercase font-bold text-[var(--muted-foreground)] mt-2 pl-1.5 opacity-80">
                    Will trigger logic to track a minimum or maximum limit.
                  </p>
                </div>
                
                <div className="pt-2">
                  <Button onClick={handleCreateGoal} disabled={creating}
                    className="w-full h-12 bg-[var(--primary)] text-[var(--primary-foreground)] font-bold rounded-xl text-base hover:opacity-90 transition-opacity press-effect shadow-[0_0_20px_rgba(139,172,255,0.2)] disabled:opacity-50">
                    {creating ? (
                      <span className="flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> Creating...</span>
                    ) : "Create Goal"}
                  </Button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
