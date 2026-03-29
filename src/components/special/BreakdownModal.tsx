"use client";

import { motion, AnimatePresence } from "motion/react";
import GlassSurface from "@/components/special/GlassSurface";
import { X, Zap, Clock, TrendingUp, Info, AlertTriangle } from "lucide-react";
import { SCORING_RULES, calculateDailyMetrics } from "@/lib/scoring";

interface BreakdownEntry {
  activity_name: string;
  category: string;
  duration_min: number;
  logged_at: string;
}

interface BreakdownModalProps {
  isOpen: boolean;
  onClose: () => void;
  entries: BreakdownEntry[];
  title?: string;
}

export default function BreakdownModal({ isOpen, onClose, entries, title = "Points Breakdown" }: BreakdownModalProps) {
  // Group entries by day to calculate daily metrics (and penalties) correctly
  const entriesByDay: Record<string, any[]> = {};
  entries.forEach(e => {
    const d = e.logged_at.split("T")[0];
    if (!entriesByDay[d]) entriesByDay[d] = [];
    entriesByDay[d].push(e);
  });

  const dailyStats = Object.keys(entriesByDay).map(day => {
    return {
      day,
      metrics: calculateDailyMetrics(entriesByDay[day])
    };
  });

  const total = dailyStats.reduce((acc, s) => acc + s.metrics.totalPoints, 0);

  const calculations = entries.map(e => {
    const rule = SCORING_RULES[e.category as keyof typeof SCORING_RULES] || SCORING_RULES["admin"];
    const hrs = (e.duration_min || 0) / 60;
    const pts = Math.round(rule.pointsPerHour * hrs);
    
    return {
      ...e,
      hrs,
      pts,
      rate: rule.pointsPerHour,
      color: rule.color || "#8BACFF"
    };
  }).filter(c => c.pts !== 0 || c.duration_min > 0);

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          <motion.div 
            initial={{ opacity: 0 }} 
            animate={{ opacity: 1 }} 
            exit={{ opacity: 0 }} 
            className="absolute inset-0 bg-black/70 backdrop-blur-md"
            onClick={onClose}
          />
          
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 30 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 30 }}
            className="relative w-full max-w-lg"
          >
            <GlassSurface className="overflow-hidden border-[var(--border)] shadow-2xl p-0">
              <div className="p-6 border-b border-[var(--border)] flex items-center justify-between bg-gradient-to-r from-[var(--surface-2)] to-transparent">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[var(--primary)]/10 flex items-center justify-center">
                    <TrendingUp className="w-5 h-5 text-[var(--primary)]" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-white leading-tight">{title}</h2>
                    <p className="text-xs text-[var(--muted-foreground)] font-medium">Daily productivity performance details</p>
                  </div>
                </div>
                <button onClick={onClose} className="p-2 hover:bg-[var(--surface-3)] rounded-lg transition-colors text-[var(--muted)] hover:text-white">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 max-h-[60vh] overflow-y-auto custom-scrollbar space-y-4">
                {calculations.length === 0 ? (
                  <div className="text-center py-10">
                    <p className="text-[var(--muted-foreground)]">No scored activities found for this period.</p>
                  </div>
                ) : (
                  calculations.map((calc, i) => (
                    <motion.div 
                      key={i} 
                      initial={{ opacity: 0, x: -10 }} 
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.05 }}
                      className="group p-4 rounded-2xl bg-[var(--surface-2)] border border-[var(--border)] hover:border-[var(--primary)]/30 transition-all"
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: calc.color }} />
                            <h3 className="text-sm font-bold text-white group-hover:text-[var(--primary)] transition-colors">{calc.activity_name}</h3>
                          </div>
                          <p className="text-xs text-[var(--muted-foreground)] font-medium flex items-center gap-2">
                            <Clock className="w-3 h-3 text-[var(--muted)]" />
                            {calc.duration_min} mins = {calc.hrs.toFixed(2)}h
                          </p>
                        </div>
                        <div className="text-right">
                          <div className={`text-sm font-black mb-0.5 ${calc.pts >= 0 ? 'text-[#6EE7B7]' : 'text-[#F87171]'}`}>
                            {calc.pts >= 0 ? '+' : ''}{calc.pts} pts
                          </div>
                          <p className="text-[10px] uppercase font-bold text-[var(--muted-foreground)] tracking-tighter opacity-50">
                            {calc.hrs.toFixed(2)} * {calc.rate}
                          </p>
                        </div>
                      </div>
                    </motion.div>
                  ))
                )}

                {dailyStats.filter(s => s.metrics.addictionPenalty).map(s => (
                    <motion.div 
                      key={`penalty-${s.day}`}
                      initial={{ opacity: 0, scale: 0.95 }} 
                      animate={{ opacity: 1, scale: 1 }}
                      className="p-4 rounded-2xl bg-[#F87171]/10 border border-[#F87171]/30 flex items-center justify-between"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-[#F87171]/20 flex items-center justify-center">
                          <AlertTriangle className="w-4 h-4 text-[#F87171]" />
                        </div>
                        <div>
                          <h3 className="text-sm font-bold text-[#F87171]">Burnout Penalty ({s.day})</h3>
                          <p className="text-[10px] text-[#F87171]/70 font-bold uppercase tracking-widest">Exceeded 4h productive limit</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-sm font-black text-[#F87171]">-20 pts</div>
                      </div>
                    </motion.div>
                ))}
              </div>

              <div className="p-6 bg-[var(--surface-3)] border-t border-[var(--border)] flex items-center justify-between">
                <div>
                   <p className="text-[10px] uppercase font-bold text-[var(--muted-foreground)] tracking-wider mb-1">Total Pts</p>
                   <p className={`text-2xl font-black ${total >= 0 ? 'text-[#6EE7B7]' : 'text-[#F87171]'}`}>
                     {total > 0 ? '+' : ''}{Math.round(total)}
                   </p>
                </div>
                <div className="flex items-center gap-3 bg-black/20 p-3 rounded-xl border border-white/5">
                   <Info className="w-4 h-4 text-[var(--primary)]" />
                   <p className="text-[10px] text-[var(--muted-foreground)] font-medium max-w-[180px] leading-tight text-right">
                     Points are calculated as <span className="text-white">hours × category rate</span>.
                   </p>
                </div>
              </div>
            </GlassSurface>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
