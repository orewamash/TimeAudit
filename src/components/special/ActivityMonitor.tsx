"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "motion/react";
import { AlertOctagon, TrendingDown, Target, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function ActivityMonitor() {
  const pathname = usePathname();
  const [badHours, setBadHours] = useState(0);
  const [goodHours, setGoodHours] = useState(0);
  const [showWarning, setShowWarning] = useState(false);
  const [hasDismissedWarning, setHasDismissedWarning] = useState(false);

  useEffect(() => {
    async function checkDailyActivity() {
      try {
        const res = await fetch("/api/entries?per_page=100");
        const json = await res.json();
        if (json.data) {
          const today = new Date().toISOString().split("T")[0];
          
          let totalBadMin = 0;
          let totalGoodMin = 0;

          json.data.forEach((entry: any) => {
            if (entry.logged_at.startsWith(today)) {
              if (entry.category === "bad") totalBadMin += (entry.duration_min || 0);
              if (entry.category === "good") totalGoodMin += (entry.duration_min || 0);
            }
          });

          const calculatedBadHours = totalBadMin / 60;
          setBadHours(calculatedBadHours);
          setGoodHours(totalGoodMin / 60);

          // Trigger Addiction Warning if bad habits > 4 hours
          if (calculatedBadHours >= 4 && !hasDismissedWarning) {
            setShowWarning(true);
          }
        }
      } catch (err) {
        console.error("Activity Monitor error:", err);
      }
    }

    // Check activity on mount and every time navigation happens
    checkDailyActivity();
  }, [pathname, hasDismissedWarning]);

  if (!showWarning) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center px-4 bg-black/60 backdrop-blur-sm">
        <motion.div 
          initial={{ opacity: 0, scale: 0.9, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9, y: 20 }}
          className="bg-[var(--surface-1)] border border-[#F87171]/50 w-full max-w-md rounded-2xl shadow-[0_0_50px_rgba(248,113,113,0.15)] overflow-hidden relative"
        >
          {/* Pulsing red background glow */}
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-32 bg-[#F87171]/10 blur-[50px] pointer-events-none animate-pulse" />
          
          <div className="p-6 md:p-8 relative z-10 flex flex-col items-center text-center">
            <div className="w-16 h-16 rounded-full bg-[#F87171]/20 flex items-center justify-center mb-5 border border-[#F87171]/30 text-[#F87171]">
              <AlertOctagon className="w-8 h-8" />
            </div>
            
            <h2 className="text-2xl font-bold text-[var(--foreground)] tracking-tight mb-2">
              Addiction Warning
            </h2>
            
            <p className="text-[15px] text-[var(--muted-foreground)] mb-6 leading-relaxed">
              You have logged <span className="text-[#F87171] font-bold">{Math.round(badHours * 10) / 10} hours</span> of distracting and low-value activities today. This is severely impacting your Daily Score.
            </p>

            <div className="w-full bg-[var(--surface-2)] border border-[var(--border)] rounded-xl p-4 mb-8 flex justify-between items-center">
              <div className="flex items-center gap-3">
                <TrendingDown className="w-5 h-5 text-[#F87171]" />
                <div className="flex flex-col text-left">
                  <span className="text-xs font-bold text-[var(--muted-foreground)] uppercase">Penalties Total</span>
                  <span className="text-sm font-bold text-[#F87171] leading-tight">-{Math.round(badHours * 5)} Points</span>
                </div>
              </div>
              <div className="h-8 w-px bg-[var(--border)]" />
              <div className="flex items-center gap-3">
                <Zap className="w-5 h-5 text-[#6EE7B7]" />
                <div className="flex flex-col text-left">
                  <span className="text-xs font-bold text-[var(--muted-foreground)] uppercase">Good Habits</span>
                  <span className="text-sm font-bold text-[#6EE7B7] leading-tight flex items-center gap-1">{Math.round(goodHours * 10) / 10}h</span>
                </div>
              </div>
            </div>

            <Button 
              onClick={() => { setShowWarning(false); setHasDismissedWarning(true); }}
              className="w-full h-12 bg-[#F87171] hover:bg-[#F87171]/90 text-white font-bold rounded-xl text-[15px] shadow-lg shadow-[#F87171]/20"
            >
              I Understand, I Will Improve
            </Button>
            <p className="text-xs text-[var(--muted-foreground)] mt-4">
              Try to balance this out by logging some Deep Work or Studying.
            </p>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
