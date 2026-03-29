"use client";

import { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Button } from "@/components/ui/button";
import GlassSurface from "@/components/special/GlassSurface";
import { Sparkles, Clock, Target, CheckCircle2, ChevronRight, X, Sun, CloudRain, Trophy, TrendingDown, Target as GoalIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { calculateDailyMetrics } from "@/lib/scoring";
import { pushNotification } from "@/lib/notifications";

const TOUR_STEPS = [
  {
    title: "Welcome to TimeAudit",
    description: "Your AI-powered time intelligence companion. Let's take a quick tour of how you can reclaim your focus.",
    icon: <Sparkles className="w-8 h-8 text-[#A78BFA]" />,
  },
  {
    title: "Log Your Time Naturally",
    description: "Don't worry about stopwatches. Just type what you did, and our AI will automatically extract duration, category, and energy levels for you.",
    icon: <Clock className="w-8 h-8 text-[#60A5FA]" />,
  },
  {
    title: "Get AI Insights",
    description: "Tempo, your AI productivity coach, analyzes your patterns to give you actionable advice.",
    icon: <Sparkles className="w-8 h-8 text-[#8BACFF]" />,
  },
  {
    title: "Build Consistency",
    description: "Set daily goals like '3 hours of deep work' and watch your consistency map grow. Track your progress with our beautiful weekly reports.",
    icon: <Target className="w-8 h-8 text-emerald-400" />,
  }
];

export default function NotificationPopup({ allEntries: passedEntries = [] }: { allEntries?: any[] }) {
  const [internalEntries, setInternalEntries] = useState<any[]>([]);
  const entries = passedEntries.length > 0 ? passedEntries : internalEntries;

  const [isOpen, setIsOpen] = useState(false);
  const [step, setStep] = useState(0);
  const [notifType, setNotifType] = useState<"tour" | "morning" | "missed" | "weekly" | null>(null);
  const [weeklyAnalysis, setWeeklyAnalysis] = useState<{ category: string, color: string, msg: string } | null>(null);
  const router = useRouter();

  // Load entries if not passed
  useEffect(() => {
    if (passedEntries.length === 0) {
      const load = async () => {
        try {
          const res = await fetch("/api/entries?per_page=200");
          const json = await res.json();
          if (json.data) setInternalEntries(json.data);
        } catch (e) {
          console.error("Notifications data load fail", e);
        }
      };
      load();
    }
  }, [passedEntries.length]);

  // Dynamic current date
  const CURRENT_DATE = new Date();

  useEffect(() => {
    // Small delay to let dashboard load before popping up
    const timer = setTimeout(() => {
      // Check for Addiction Penalty (e.g. >10 hours of good habits)
      const currentStr = CURRENT_DATE.toISOString().split("T")[0];
      const todayEnt = entries.filter(e => e.logged_at.startsWith(currentStr));
      const todayMetrics = calculateDailyMetrics(todayEnt);
      if (todayMetrics.addictionPenalty) {
        const lastAddict = localStorage.getItem("timeaudit_last_addiction");
        if (lastAddict !== currentStr) {
          pushNotification("Burnout Warning", "You've been grinding Productive habits for over 10 hours today. Take a break! Points are penalized until you recharge.", "warning");
          localStorage.setItem("timeaudit_last_addiction", currentStr);
        }
      }

      const lastLogin = localStorage.getItem("timeaudit_last_login_date");
      const lastWeekly = localStorage.getItem("timeaudit_last_weekly_summary");
      
      // First: Check if it's the end of the week (Sunday)
      const isSunday = CURRENT_DATE.getDay() === 0;
      
      if (isSunday && lastWeekly !== currentStr && entries.length > 0) {
        // Find this week's Monday
        const monday = new Date(CURRENT_DATE);
        monday.setDate(CURRENT_DATE.getDate() - 6);
        const mondayStr = monday.toISOString().split("T")[0];
        
        const thisWeekEntries = entries.filter(e => {
          const d = e.logged_at.split("T")[0];
          return d >= mondayStr && d <= currentStr;
        });

        let weekPoints = 0;
        let weekEnergy = 0;
        let daysActive = new Set();
        
        thisWeekEntries.forEach(e => {
          daysActive.add(e.logged_at.split("T")[0]);
        });

        const dayKeys = Array.from(daysActive);
        dayKeys.forEach(day => {
          const dayEnt = thisWeekEntries.filter(e => e.logged_at.startsWith(day as string));
          const metrics = calculateDailyMetrics(dayEnt);
          weekPoints += metrics.totalPoints;
          weekEnergy += metrics.netEnergy;
        });

        const avgEnergy = daysActive.size > 0 ? weekEnergy / daysActive.size : 0;
        
        let cat = "Medium", col = "#8BACFF", m = "Steady progress. You kept an average pace this week.";
        if (weekPoints > 100 && avgEnergy > 10) {
           cat = "Good"; col = "#6EE7B7"; m = "Incredible discipline! Your productivity and energy were elite this week. Keep this momentum going!";
        } else if (weekPoints < 0 || avgEnergy < -10) {
           cat = "Bad"; col = "#F87171"; m = "This week was heavily distracted. Take a step back, recharge, and try to carve out dedicated Deep Work sessions next week.";
        }

        setWeeklyAnalysis({ category: cat, color: col, msg: m });
        setNotifType("weekly");
        pushNotification(`Weekly Summary: ${cat}`, m, cat === "Bad" ? "error" : cat === "Good" ? "success" : "info");
        setIsOpen(true);
        return;
      }
      
      const tourCompleted = localStorage.getItem("timeaudit_tour_completed_v2");

      // Heuristic: Only show tour to users with very few entries (truly new users)
      // and only if they haven't seen it on this browser yet.
      // This prevents "old" users from seeing the tour on every new device.
      if (!tourCompleted && entries.length < 5) {
        setNotifType("tour");
        setIsOpen(true);
      } else if (lastLogin && lastLogin !== currentStr) {
        // Calculate diff in days
        const lastDate = new Date(lastLogin as string);
        const todayDate = new Date(currentStr);
        const diffTime = Math.abs(todayDate.getTime() - lastDate.getTime());
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)); 
        
        if (diffDays === 1) {
          setNotifType("morning");
          pushNotification("Good Morning! ☀️", "You crushed it yesterday. Ready to build your streak and stay focused today?", "info");
        } else {
          setNotifType("missed");
          pushNotification("You missed a day!", "Consistency is key to reclaiming your time. Unlogged days hurt your productivity score.", "warning");
        }
        setIsOpen(true);
      }
    }, 1500);

    return () => clearTimeout(timer);
  }, [entries]); // Re-run if entries changes in case they load async

  const closePopup = () => {
    const currentStr = CURRENT_DATE.toISOString().split("T")[0];
    localStorage.setItem("timeaudit_last_login_date", currentStr);
    
    if (notifType === "tour") {
      localStorage.setItem("timeaudit_tour_completed_v2", "true");
    }
    
    if (notifType === "weekly") {
      localStorage.setItem("timeaudit_last_weekly_summary", currentStr);
    }
    setIsOpen(false);
  };

  const nextTourStep = () => {
    if (step === TOUR_STEPS.length - 1) {
      closePopup();
      router.push("/dashboard/log");
    } else {
      setStep(s => s + 1);
    }
  };

  if (!isOpen || !notifType) return null;

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} 
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={closePopup}
          />
          
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ type: "spring", bounce: 0.3, duration: 0.6 }}
            className="relative w-full max-w-md"
          >
            <GlassSurface className="overflow-hidden border-[var(--border)] shadow-2xl shrink-0 p-0 border-[0.5px]">
              
              {/* === TOUR NOTIFICATION === */}
              {notifType === "tour" && (
                <>
                  <div className="h-32 bg-gradient-to-br from-[var(--surface-2)] to-black relative flex items-center justify-center overflow-hidden">
                    <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:16px_16px]" />
                    <motion.div key={step} initial={{ opacity: 0, scale: 0.5, rotate: -10 }} animate={{ opacity: 1, scale: 1, rotate: 0 }} transition={{ type: "spring", bounce: 0.5 }} className="w-16 h-16 rounded-2xl bg-[var(--surface-3)] border border-[var(--border)] flex items-center justify-center relative z-10 shadow-lg">
                      {TOUR_STEPS[step].icon}
                    </motion.div>
                    <button onClick={closePopup} className="absolute top-4 right-4 text-[var(--muted)] hover:text-white transition-colors z-20"><X className="w-5 h-5" /></button>
                  </div>
                  <div className="p-8">
                    <motion.div key={`content-${step}`} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}>
                      <h2 className="text-2xl font-semibold text-white mb-3">{TOUR_STEPS[step].title}</h2>
                      <p className="text-[var(--foreground)] text-[15px] leading-relaxed">{TOUR_STEPS[step].description}</p>
                    </motion.div>
                    <div className="mt-10 flex items-center justify-between">
                      <div className="flex gap-2">
                        {TOUR_STEPS.map((_, i) => (<div key={i} className={`h-1.5 rounded-full transition-all duration-300 ${i === step ? "w-6 bg-[var(--primary)]" : "w-1.5 bg-[var(--border)]"}`} />))}
                      </div>
                      <div className="flex gap-3">
                        <Button variant="ghost" onClick={closePopup} className="text-[var(--muted)] hover:text-white text-sm">Skip</Button>
                        <Button onClick={nextTourStep} className="bg-[var(--primary)] text-[var(--primary-foreground)] hover:bg-[#8BACFF] transition-all group">
                          {step === TOUR_STEPS.length - 1 ? <><CheckCircle2 className="w-4 h-4 mr-2" />Start Tracking</> : <>Next<ChevronRight className="w-4 h-4 ml-1 group-hover:translate-x-1" /></>}
                        </Button>
                      </div>
                    </div>
                  </div>
                </>
              )}

              {/* === GOOD MORNING NOTIFICATION === */}
              {notifType === "morning" && (
                <>
                  <div className="h-28 bg-gradient-to-br from-[#8BACFF]/20 to-black relative flex items-center justify-center overflow-hidden">
                    <Sun className="w-12 h-12 text-[#8BACFF] relative z-10 drop-shadow-[0_0_15px_rgba(139,172,255,0.6)]" />
                    <button onClick={closePopup} className="absolute top-4 right-4 text-[var(--muted)] hover:text-white z-20"><X className="w-5 h-5" /></button>
                  </div>
                  <div className="p-7 text-center">
                    <h2 className="text-xl font-bold text-white mb-2">Good Morning! ☀️</h2>
                    <p className="text-[var(--muted-foreground)] text-sm leading-relaxed mb-6">
                      You crushed it yesterday. Ready to build your streak and stay focused today? Let's make it count.
                    </p>
                    <Button onClick={closePopup} className="w-full bg-[#8BACFF] hover:bg-[#8BACFF]/80 text-black rounded-xl font-bold h-11 transition-colors">
                      Let's Go
                    </Button>
                  </div>
                </>
              )}

              {/* === MISSED A DAY NOTIFICATION === */}
              {notifType === "missed" && (
                <>
                  <div className="h-28 bg-gradient-to-br from-[#F87171]/20 to-black relative flex items-center justify-center overflow-hidden">
                    <CloudRain className="w-12 h-12 text-[#F87171] relative z-10 drop-shadow-[0_0_15px_rgba(248,113,113,0.6)]" />
                    <button onClick={closePopup} className="absolute top-4 right-4 text-[var(--muted)] hover:text-white z-20"><X className="w-5 h-5" /></button>
                  </div>
                  <div className="p-7 text-center">
                    <h2 className="text-xl font-bold text-white mb-2">You missed a day!</h2>
                    <p className="text-[var(--muted-foreground)] text-sm leading-relaxed mb-6">
                      Consistency is key to reclaiming your time. Unlogged days hurt your productivity score. Let's get back on track today!
                    </p>
                    <Button onClick={closePopup} className="w-full bg-[#F87171] hover:bg-[#F87171]/80 text-black rounded-xl font-bold h-11 transition-colors">
                      Resume Tracking
                    </Button>
                  </div>
                </>
              )}

              {/* === WEEKLY SUMMARY NOTIFICATION === */}
              {notifType === "weekly" && weeklyAnalysis && (
                <>
                  <div className="h-32 bg-gradient-to-br from-[var(--surface-2)] to-black relative flex items-center justify-center overflow-hidden border-b border-[var(--border)]">
                    <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:16px_16px]" />
                    <div className="w-16 h-16 rounded-2xl bg-[var(--surface-3)] border border-[var(--border)] flex items-center justify-center relative z-10 shadow-lg" style={{ borderColor: weeklyAnalysis.color }}>
                      {weeklyAnalysis.category === "Good" ? <Trophy className="w-8 h-8" style={{ color: weeklyAnalysis.color }} /> :
                       weeklyAnalysis.category === "Bad" ? <TrendingDown className="w-8 h-8" style={{ color: weeklyAnalysis.color }} /> :
                       <GoalIcon className="w-8 h-8" style={{ color: weeklyAnalysis.color }} />}
                    </div>
                    <button onClick={closePopup} className="absolute top-4 right-4 text-[var(--muted)] hover:text-white z-20"><X className="w-5 h-5" /></button>
                  </div>
                  <div className="p-7 text-center">
                    <h3 className="text-[10px] font-bold uppercase tracking-wider mb-2" style={{ color: weeklyAnalysis.color }}>
                      Week Complete
                    </h3>
                    <h2 className="text-2xl font-bold text-white mb-3 tracking-tight">
                      Productivity: {weeklyAnalysis.category}
                    </h2>
                    <p className="text-[var(--muted-foreground)] text-sm leading-relaxed mb-6">
                      {weeklyAnalysis.msg}
                    </p>
                    <div className="bg-[var(--surface-2)] border border-[var(--border)] rounded-xl py-3 px-4 mb-6 text-xs text-left text-[var(--muted-foreground)] font-medium flex items-center gap-3">
                       <Sparkles className="w-4 h-4 flex-shrink-0" style={{ color: weeklyAnalysis.color }} />
                       Your full weekly report has been added to the Reports page for deeper analysis.
                    </div>
                    <Button onClick={closePopup} className="w-full bg-[var(--primary)] text-[var(--primary-foreground)] rounded-xl font-semibold h-11 group">
                      View Dashboard <ChevronRight className="w-4 h-4 ml-1 group-hover:translate-x-1 transition-transform" />
                    </Button>
                  </div>
                </>
              )}

            </GlassSurface>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
