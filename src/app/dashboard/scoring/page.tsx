"use client";

import { motion } from "motion/react";
import GlassSurface from "@/components/special/GlassSurface";
import { Trophy, TrendingUp, TrendingDown, Target } from "lucide-react";
import { SCORING_RULES } from "@/lib/scoring";

export default function ScoringPage() {
  const good = Object.entries(SCORING_RULES).filter(([_, rule]) => rule.classification === "good");
  const average = Object.entries(SCORING_RULES).filter(([_, rule]) => rule.classification === "average");
  const bad = Object.entries(SCORING_RULES).filter(([_, rule]) => rule.classification === "bad");

  const sections = [
    {
      title: "Good Habits",
      icon: TrendingUp,
      color: "emerald",
      bgClass: "from-[#6EE7B7]/20 to-transparent",
      textClass: "text-[#6EE7B7]",
      borderClass: "border-[#6EE7B7]/30",
      items: good
    },
    {
      title: "Average Activities",
      icon: Target,
      color: "blue",
      bgClass: "from-[#8BACFF]/20 to-transparent",
      textClass: "text-[#8BACFF]",
      borderClass: "border-[var(--border)]",
      items: average
    },
    {
      title: "Bad Habits (Distractions)",
      icon: TrendingDown,
      color: "red",
      bgClass: "from-[#F87171]/20 to-transparent",
      textClass: "text-[#F87171]",
      borderClass: "border-[#F87171]/30",
      items: bad
    }
  ];

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      {/* Introduction */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col md:flex-row gap-6 items-start md:items-center justify-between">
        <div className="flex-1">
          <p className="text-[var(--muted-foreground)] leading-relaxed max-w-3xl text-sm md:text-base">
            TimeAudit operates on a gamified point-scoring engine. The AI categorizes your log entries against these rules to calculate your Daily Score. Accumulate high points to build streaks.
          </p>
        </div>
        <div className="flex gap-4">
          <div className="flex items-center gap-3 bg-[var(--surface-1)] border border-[var(--border)] px-4 py-2.5 rounded-xl shadow-inner">
            <Trophy className="w-5 h-5 text-[#FBBF24]" />
            <div className="flex flex-col">
              <span className="text-xs font-bold text-[var(--muted-foreground)] uppercase tracking-wider leading-none">Scoring Engine</span>
              <span className="text-sm font-bold text-[#FBBF24] leading-tight mt-0.5">Active</span>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Columns */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {sections.map((section, idx) => (
          <motion.div key={section.title} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 * idx }}>
            <GlassSurface opacity={0.5} className={`h-full border-t border-t-2 border-l border-r border-b rounded-2xl p-5 ${section.borderClass}`}>
              <div className="flex items-center gap-3 border-b border-[var(--border)] pb-4 mb-4">
                <div className={`w-10 h-10 rounded-xl bg-[var(--surface-2)] flex items-center justify-center ${section.textClass}`}>
                  <section.icon className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-[var(--foreground)] tracking-tight">{section.title}</h3>
                  <p className="text-xs text-[var(--muted-foreground)] font-medium">Auto-classified by AI</p>
                </div>
              </div>
              
              <div className="space-y-3">
                {section.items.map(([key, rule]) => (
                  <div key={key} className="flex justify-between items-center group">
                    <div className="flex flex-col">
                      <span className="text-sm font-semibold text-[var(--foreground)] capitalize">{key.replace("_", " ")}</span>
                      <span className="text-[10px] text-[var(--muted-foreground)] max-w-[150px] truncate group-hover:whitespace-normal group-hover:w-auto transition-all" title={rule.keywords.join(", ")}>
                        {rule.keywords.join(", ")}
                      </span>
                    </div>
                    <span className={`text-[13px] font-bold px-2.5 py-1 rounded-md bg-[var(--surface-2)] ${section.textClass}`}>
                      {rule.pointsPerHour > 0 ? "+" : ""}{rule.pointsPerHour} pts/hr
                    </span>
                  </div>
                ))}
              </div>
            </GlassSurface>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
