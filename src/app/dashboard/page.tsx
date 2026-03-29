"use client";

import { useEffect, useState } from "react";
import { motion } from "motion/react";
import BorderGlow from "@/components/ui/BorderGlow";
import GlassSurface from "@/components/special/GlassSurface";
import PixelCard from "@/components/special/PixelCard";
import CountUp from "@/components/special/CountUp";
import SplitText from "@/components/special/SplitText";
import { Trophy, TrendingDown, Clock, Zap, Target } from "lucide-react";
import {
  CalendarDays, ArrowUpRight, ArrowDownRight,
  Sparkles, Timer, Brain, ChevronRight, Flame,
} from "lucide-react";
import Link from "next/link";
import { SCORING_RULES, calculateDailyMetrics } from "@/lib/scoring";
import BreakdownModal from "@/components/special/BreakdownModal";

interface StatCardProps {
  label: string;
  value: number;
  suffix?: string;
  icon: React.ReactNode;
  delta?: string;
  deltaType?: "positive" | "negative" | "neutral";
  index: number;
  color: string;
  onClick?: () => void;
}

function StatCard({ label, value, suffix = "", icon, delta, deltaType = "neutral", index, color, onClick }: StatCardProps) {
  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }} 
      animate={{ opacity: 1, y: 0 }} 
      transition={{ duration: 0.5, delay: index * 0.1 }} 
      className="h-full cursor-pointer group"
      onClick={onClick}
    >
      <PixelCard className="h-full bg-[var(--surface-1)] block w-full transition-shadow hover:shadow-[0_0_20px_rgba(255,255,255,0.05)]">
        <div className="p-6 h-full flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <span className="text-[var(--muted-foreground)] text-sm font-medium group-hover:text-white transition-colors">{label}</span>
            <div className="w-10 h-10 rounded-xl flex items-center justify-center transition-all duration-300 group-hover:scale-110"
              style={{ background: `${color}15`, color: color }}>
              {icon}
            </div>
          </div>
          <div>
            <div className="text-3xl md:text-4xl font-bold text-[var(--foreground)] tracking-tight mb-2">
              <CountUp to={value} suffix={suffix} decimals={value % 1 !== 0 ? 1 : 0} />
            </div>
            {delta && (
              <div className="flex items-center gap-1.5 bg-[var(--surface-2)] w-fit px-2 py-0.5 rounded-full border border-[var(--border)]">
                {deltaType === "positive" ? <ArrowUpRight className="w-4 h-4 text-[#6EE7B7]" /> : deltaType === "negative" ? <ArrowDownRight className="w-4 h-4 text-[#F87171]" /> : null}
                <span className={`text-[10px] font-bold uppercase tracking-wider ${deltaType === "positive" ? "text-[#6EE7B7]" : deltaType === "negative" ? "text-[#F87171]" : "text-[var(--muted-foreground)]"}`}>
                  {delta}
                </span>
              </div>
            )}
          </div>
        </div>
      </PixelCard>
    </motion.div>
  );
}

function HeatmapGrid({ entries }: { entries: any[] }) {
  // Build point map from real logged entries
  const entriesByDay: Record<string, any[]> = {};
  (entries || []).forEach((e) => {
    const day = new Date(e.logged_at).toISOString().split("T")[0];
    if (!entriesByDay[day]) entriesByDay[day] = [];
    entriesByDay[day].push(e);
  });

  const days = Array.from({ length: 35 }, (_, i) => {
    const d = new Date(); 
    d.setDate(d.getDate() - (34 - i));
    const dateStr = d.toISOString().split("T")[0];
    const dayEntries = entriesByDay[dateStr];
    
    let intensity = 0;
    let pts = 0;

    if (dayEntries) {
      const metrics = calculateDailyMetrics(dayEntries);
      pts = metrics.totalPoints;
      
      if (pts > 40) intensity = 1; // Good
      else if (pts < 0) intensity = 3; // Bad
      else intensity = 2; // Average
    }
    
    return { date: dateStr, intensity, pts, dayName: d.toLocaleDateString('en-US', { weekday: 'short' }), dayNum: d.getDate() };
  });

  const colors = ["bg-[var(--surface-3)] font-bold", "bg-[#6EE7B7]", "bg-[#8BACFF]", "bg-[#F87171]"];
  const tooltips = ["No log", "Good Points", "Average Points", "Bad Points"];

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.3 }}>
      <BorderGlow>
        <div className="p-6 bg-[var(--surface-1)] rounded-xl">
          <div className="flex items-center justify-between mb-5">
            <h3 className="text-sm font-bold text-[var(--foreground)] uppercase tracking-wider">Activity Heatmap</h3>
            <span className="text-xs font-medium text-[var(--muted-foreground)] bg-[var(--surface-2)] px-2.5 py-1 rounded-full border border-[var(--border)]">Last 5 weeks</span>
          </div>
          <div className="grid grid-cols-7 gap-2">
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(d => (
              <div key={d} className="text-[10px] text-[var(--muted-foreground)] text-center mb-1 font-bold tracking-wider">{d}</div>
            ))}
            {days.map((day, i) => (
              <motion.div key={i} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ duration: 0.3, delay: i * 0.015 }} className="flex flex-col items-center gap-1">
                <div
                  className={`w-full aspect-square rounded-md ${colors[day.intensity]} hover:ring-2 hover:ring-[#8BACFF]/50 hover:scale-110 transition-all cursor-pointer`}
                  title={`${day.date}: ${tooltips[day.intensity]} (${day.pts} pts)`} />
                <span className="text-[9px] font-bold text-[var(--muted-foreground)] opacity-50">{day.dayNum}</span>
              </motion.div>
            ))}
          </div>
          <div className="flex justify-between items-center mt-6 p-3 bg-[var(--surface-2)] rounded-xl border border-[var(--border)]">
            <span className="text-[10px] uppercase font-bold text-[var(--muted-foreground)] tracking-wider">Legend</span>
            <div className="flex gap-4">
              <div className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 rounded-full bg-[#6EE7B7]" /><span className="text-xs text-[var(--foreground)] font-semibold">Good</span></div>
              <div className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 rounded-full bg-[#8BACFF]" /><span className="text-xs text-[var(--foreground)] font-semibold">Average</span></div>
              <div className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 rounded-full bg-[#F87171]" /><span className="text-xs text-[var(--foreground)] font-semibold">Bad</span></div>
            </div>
          </div>
        </div>
      </BorderGlow>
    </motion.div>
  );
}

function RecentEntries({ entries }: { entries: any[] }) {
  if (!entries || entries.length === 0) {
    return (
      <div className="p-6 bg-[var(--surface-1)] rounded-2xl border border-[var(--border)] text-center text-[var(--muted-foreground)] text-sm py-12">
        No recent entries. Log your time to see it here!
      </div>
    );
  }

  const categoryColors: Record<string, string> = {
    "Deep work": "#8BACFF",
    "Meetings": "#6EE7B7",
    "Admin": "#F0C27A",
    "Shallow work": "#F47C7C",
    "Learning": "#A78BFA"
  };

  return (
    <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.5, delay: 0.4 }}>
      <div className="p-6 bg-[var(--surface-1)] rounded-2xl border border-[var(--border)]">
        <div className="flex items-center justify-between mb-5">
          <h3 className="text-sm font-bold text-[var(--foreground)] uppercase tracking-wider">Recent Entries</h3>
          <Link href="/dashboard/log" className="text-xs font-semibold text-[var(--primary)] hover:underline flex items-center gap-1">
            View all <ChevronRight className="w-3 h-3" />
          </Link>
        </div>
        <div className="space-y-3">
          {entries.map((entry, i) => {
            const date = new Date(entry.logged_at);
            const timeStr = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
            
            return (
            <motion.div key={entry.id} initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.3, delay: 0.5 + i * 0.07 }}
              className="flex items-start gap-3 p-3.5 rounded-xl bg-[var(--surface-2)] hover:bg-[var(--surface-3)] transition-colors cursor-pointer group border border-transparent hover:border-[var(--border)]">
              <span className="text-xs font-mono text-[var(--muted-foreground)] w-16 pt-0.5">{timeStr}</span>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-[var(--foreground)] truncate group-hover:text-[var(--primary)] transition-colors">
                  {entry.activity_name || entry.raw_text}
                </p>
                <div className="flex items-center gap-2.5 mt-2 flex-wrap">
                  <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-[var(--surface-1)] text-[var(--foreground)]">
                    <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: categoryColors[entry.category] || "#8BACFF" }} /> {entry.category || "Uncategorized"}
                  </span>
                  <span className="text-xs font-medium text-[var(--muted-foreground)]">{entry.duration_min}m</span>
                  <span className={`w-2 h-2 rounded-full ${entry.energy_level === "high" ? "bg-[#6EE7B7] shadow-[0_0_8px_rgba(110,231,183,0.5)]" : entry.energy_level === "medium" ? "bg-[#FBBF24]" : "bg-[#F87171]"}`} />
                </div>
              </div>
            </motion.div>
          )})}
        </div>
      </div>
    </motion.div>
  );
}

function CategoryDistribution({ stats }: { stats: any }) {
  if (!stats) return null;

  const cats = [
    { name: "Good Habits", pct: Math.round((stats.by_category.good?.minutes || 0) / Math.max(stats.total_minutes, 1) * 100), color: "#6EE7B7" },
    { name: "Average", pct: Math.round((stats.by_category.average?.minutes || 0) / Math.max(stats.total_minutes, 1) * 100), color: "#8BACFF" },
    { name: "Bad Habits", pct: Math.round((stats.by_category.bad?.minutes || 0) / Math.max(stats.total_minutes, 1) * 100), color: "#F87171" },
  ].filter(c => c.pct > 0).sort((a, b) => b.pct - a.pct);

  const totalMin = stats.total_minutes;
  const displayHours = (totalMin / 60).toFixed(1);

  let adviceText = "Log more activities to unlock personalized AI analysis.";
  if (totalMin > 0) {
    const goodPct = cats.find(c => c.name === "Good Habits")?.pct || 0;
    const badPct = cats.find(c => c.name === "Bad Habits")?.pct || 0;
    
    if (badPct > 30) {
      adviceText = "Distracting tasks are consuming a large fraction of your bandwidth today. Consider aggressive site-blocking to salvage your remaining flow states.";
    } else if (goodPct > 55) {
      adviceText = "Incredible discipline. Your productive ratio is elite today. Remember to schedule a 15-minute physical reset to sustain this trajectory.";
    } else if (goodPct > 35) {
      adviceText = "Solid output. You are maintaining healthy momentum, but try to carve out one completely undisturbed 90-minute block to push your score higher.";
    } else {
      adviceText = "Your schedule feels fragmented with administrative friction. Batch your shallow tasks together so you can unlock a dedicated Deep Work session.";
    }
  }

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.2 }}>
      <div className="p-6 bg-[var(--surface-1)] rounded-2xl border border-[var(--border)]">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-sm font-bold text-[var(--foreground)] uppercase tracking-wider">Category Distribution</h3>
          <span className="text-xs font-medium text-[var(--muted-foreground)] px-2.5 py-1 rounded-full bg-[var(--surface-2)] border border-[var(--border)]">This Week</span>
        </div>
        
        <div className="flex flex-col md:flex-row items-center gap-8 mb-6">
          <div className="relative w-32 h-32 flex-shrink-0">
            <svg className="-rotate-90 w-full h-full" viewBox="0 0 100 100">
              {(() => {
                let offset = 0;
                return cats.map((cat, i) => {
                  const dashArray = (cat.pct / 100) * 282.7;
                  const el = (
                    <circle key={cat.name} cx="50" cy="50" r="45" fill="none" stroke={`color-mix(in srgb, ${cat.color} 90%, transparent)`}
                      strokeWidth="10" strokeDasharray={`${dashArray || 0} ${282.7 - dashArray}`} strokeDashoffset={-offset}
                      className="transition-all duration-1000 origin-center hover:stroke-width-12 cursor-pointer" />
                  );
                  offset += dashArray;
                  return el;
                });
              })()}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-2xl font-bold text-[var(--foreground)]">{displayHours}h</span>
              <span className="text-[10px] uppercase tracking-wider font-semibold text-[var(--muted-foreground)]">total</span>
            </div>
          </div>
          
          <div className="flex-1 w-full space-y-3">
            {cats.slice(0, 3).map((cat, i) => (
              <div key={cat.name} className="flex items-center justify-between w-full">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-md" style={{ backgroundColor: cat.color }} />
                  <span className="text-sm font-medium text-[var(--foreground)]">{cat.name}</span>
                </div>
                <span className="text-sm font-bold text-[var(--foreground)]">{cat.pct}%</span>
              </div>
            ))}
            {cats.length === 0 && (
              <p className="text-sm text-[var(--muted-foreground)] italic">No time logged yet.</p>
            )}
          </div>
          
          <div className="flex-1 w-full bg-[var(--surface-2)] rounded-2xl p-4 md:p-5 border border-[#8BACFF]/20 shadow-inner relative overflow-hidden">
             <div className="absolute -top-10 -right-10 w-32 h-32 bg-[#8BACFF]/10 rounded-full blur-2xl pointer-events-none" />
             <div className="flex items-center gap-2 mb-3">
                <Sparkles className="w-4 h-4 text-[#8BACFF]" />
                <span className="text-[11px] font-bold text-[var(--foreground)] uppercase tracking-wider">AI Advice</span>
             </div>
             <p className="text-sm font-medium text-[var(--foreground)] opacity-90 leading-relaxed relative z-10">
               {adviceText}
             </p>
          </div>
        </div>

        <div className="space-y-4">
          {cats.map((cat, i) => (
            <motion.div key={cat.name} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4 + i * 0.1 }}>
              <div className="flex items-center justify-between text-xs mb-2">
                <span className="font-semibold text-[var(--muted-foreground)]">{cat.name}</span>
                <span className="font-bold text-[var(--foreground)]">{cat.pct}%</span>
              </div>
              <div className="h-2 rounded-full bg-[var(--surface-3)] overflow-hidden">
                <motion.div initial={{ width: 0 }} animate={{ width: `${cat.pct}%` }} transition={{ duration: 1, delay: 0.5 + i * 0.1, ease: "easeOut" }}
                  className="h-full rounded-full" style={{ backgroundColor: cat.color }} />
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </motion.div>
  );
}

function GoalProgress({ goals }: { goals: any[] }) {
  if (!goals || goals.length === 0) {
    return (
      <div className="p-6 bg-[var(--surface-1)] rounded-2xl border border-[var(--border)] text-center text-[var(--muted-foreground)] text-sm py-12">
        No active goals. Head to Settings to create one!
      </div>
    );
  }

  return (
    <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.5, delay: 0.3 }}>
      <div className="p-6 bg-[var(--surface-1)] rounded-2xl border border-[var(--border)]">
        <div className="flex items-center justify-between mb-5">
          <h3 className="text-sm font-bold text-[var(--foreground)] uppercase tracking-wider">Goal Progress</h3>
          <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-[#6EE7B7]/10 text-[#6EE7B7]">
            {goals.filter(g => g.met_today).length}/{goals.length} on track
          </span>
        </div>
        <div className="space-y-4">
          {goals.map((goal, i) => {
            const progress = goal.pct_complete || 0;
            const color = progress >= 100 ? "var(--primary)" : progress >= 75 ? "#6EE7B7" : progress >= 50 ? "#FBBF24" : "#F87171";
            
            const currentHours = Math.floor(goal.current_progress_min / 60);
            const currentMins = goal.current_progress_min % 60;
            const targetHours = Math.floor(goal.target_min / 60);
            const targetMins = goal.target_min % 60;

            const currentStr = currentHours > 0 ? `${currentHours}h ${currentMins > 0 ? currentMins + 'm' : ''}` : `${currentMins}m`;
            const targetStr = targetHours > 0 ? `${targetHours}h ${targetMins > 0 ? targetMins + 'm' : ''}` : `${targetMins}m`;

            return (
              <motion.div key={goal.id} initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.4 + i * 0.1 }}
                className="flex items-center gap-4 py-2 hover:bg-[var(--surface-2)] rounded-xl -mx-2 px-2 transition-colors cursor-pointer group">
                <div className="relative w-12 h-12 flex-shrink-0">
                  <svg className="w-12 h-12 -rotate-90" viewBox="0 0 56 56">
                    <circle cx="28" cy="28" r="24" fill="none" stroke="currentColor" strokeWidth="4" className="text-[var(--surface-3)]" />
                    <motion.circle cx="28" cy="28" r="24" fill="none" stroke={color} strokeWidth="4" strokeLinecap="round"
                      initial={{ strokeDasharray: "0 150.7", strokeDashoffset: 0 }}
                      animate={{ strokeDasharray: `${(progress / 100) * 150.7} 150.7` }}
                      transition={{ duration: 1.2, delay: 0.5 + i * 0.15, ease: "easeOut" }} />
                  </svg>
                  <span className="absolute inset-0 flex items-center justify-center text-[10px] font-bold text-[var(--foreground)]">{progress}%</span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-[var(--foreground)] truncate group-hover:text-[var(--primary)] transition-colors">{goal.title}</p>
                  <p className="text-xs font-medium text-[var(--muted-foreground)] mt-0.5">{currentStr} / {targetStr}</p>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </motion.div>
  );
}

function AIInsightBanner() {
  return (
    <motion.div initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.6, delay: 0.6 }}>
      <GlassSurface opacity={0.3} borderColor="rgba(167, 139, 250, 0.2)" className="p-6 group cursor-pointer">
        <div className="absolute top-0 right-0 w-48 h-48 bg-[#A78BFA]/10 rounded-full blur-3xl group-hover:bg-[#A78BFA]/20 transition-colors" />
        <div className="relative z-10 flex items-start gap-5">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#A78BFA] to-[#818CF8] flex items-center justify-center flex-shrink-0 shadow-lg shadow-[#A78BFA]/20 group-hover:scale-105 transition-transform">
            <Sparkles className="w-6 h-6 text-white" />
          </div>
          <div className="flex-1">
            <h4 className="text-sm font-bold text-[var(--foreground)] mb-1">AI Daily Insight</h4>
            <p className="text-xs text-[var(--muted-foreground)] leading-relaxed max-w-3xl">
              Tempo analyzes your week and generates insights automatically based on the data you log. Visit the <Link href="/dashboard/insights" className="text-[#8BACFF] font-semibold hover:underline">Insights tab</Link> to chat with your coach.
            </p>
          </div>
          <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--surface-2)]/80 border border-[var(--border)]">
            <Flame className="w-4 h-4 text-[#FBBF24]" />
            <span className="text-xs text-[#FBBF24] font-bold">Live AI</span>
          </div>
        </div>
      </GlassSurface>
    </motion.div>
  );
}

export default function DashboardPage() {
  const [greeting, setGreeting] = useState("");
  const [userName, setUserName] = useState("");
  const [stats, setStats] = useState<any>(null);
  const [entries, setEntries] = useState<any[]>([]);
  const [allEntries, setAllEntries] = useState<any[]>([]);
  const [goals, setGoals] = useState<any[]>([]);
  const [isBreakdownOpen, setIsBreakdownOpen] = useState(false);
  const [breakdownTitle, setBreakdownTitle] = useState("Weekly Breakdown");

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const hour = new Date().getHours();
    if (hour < 12) setGreeting("Good morning");
    else if (hour < 17) setGreeting("Good afternoon");
    else setGreeting("Good evening");

    async function loadData() {
      try {
        const [statsRes, entriesRes, goalsRes, profileRes, allEntriesRes] = await Promise.all([
          fetch("/api/stats/summary"),
          fetch("/api/entries?per_page=5"),
          fetch("/api/goals"),
          fetch("/api/user/profile"),
          fetch("/api/entries?per_page=200"),
        ]);

        const [statsData, entriesData, goalsData, profileData, allEntriesData] = await Promise.all([
          statsRes.json(),
          entriesRes.json(),
          goalsRes.json(),
          profileRes.json(),
          allEntriesRes.json(),
        ]);

        setStats(statsData.data);
        setEntries(entriesData.data || []);
        setAllEntries(allEntriesData.data || []);
        setGoals(goalsData.data || []);
        if (profileData.data?.full_name) setUserName(profileData.data.full_name.split(' ')[0]);
      } catch (err) {
        console.error("Failed to load dashboard data:", err);
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, []);

  const handleOpenBreakdown = (title: string) => {
    setBreakdownTitle(title);
    setIsBreakdownOpen(true);
  };

  if (loading || !stats) {
    return (
      <div className="min-h-[50vh] flex flex-col items-center justify-center">
        <div className="w-8 h-8 rounded-full border-2 border-[var(--primary)] border-t-transparent animate-spin mb-4" />
        <p className="text-sm text-[var(--muted-foreground)] animate-pulse">Loading intelligence...</p>
      </div>
    );
  }

  const today = new Date();
  const todayStr = today.toISOString().split("T")[0];
  
  // Find Monday of this week so we can aggregate the "Weekly Score"
  const refDate = new Date();
  const monday = new Date(refDate);
  const dayOfWeek = refDate.getDay() === 0 ? 6 : refDate.getDay() - 1; // 0 for Monday, 6 for Sunday
  monday.setDate(refDate.getDate() - dayOfWeek);
  monday.setHours(0,0,0,0);
  const mondayStr = monday.toISOString().split("T")[0];

  const thisWeekEntries = allEntries.filter(e => {
    const d = e.logged_at.split("T")[0];
    return d >= mondayStr && d <= todayStr;
  });

  let weekPoints = 0;
  let weekGoodHours = 0;
  let weekBadHours = 0;

  // Have to process it per-day to get correct metrics
  const daysActive = new Set<string>();
  thisWeekEntries.forEach(e => daysActive.add(e.logged_at.split("T")[0]));
  Array.from(daysActive).forEach(day => {
    const subset = thisWeekEntries.filter(e => e.logged_at.startsWith(day));
    const m = calculateDailyMetrics(subset);
    weekPoints += m.totalPoints;
    weekGoodHours += m.goodHours;
    weekBadHours += m.badHours;
  });

  const displayPoints = weekPoints;
  const displayGood = Math.round(weekGoodHours * 10) / 10;
  const displayBad = Math.round(weekBadHours * 10) / 10;

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <BreakdownModal 
        isOpen={isBreakdownOpen} 
        onClose={() => setIsBreakdownOpen(false)} 
        entries={thisWeekEntries} 
        title={breakdownTitle}
      />
      {/* Greeting Banner */}
      <motion.div
        initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-2"
      >
        <div>
          <h2 className="text-3xl font-bold text-[var(--foreground)] tracking-tight">
            {greeting ? <SplitText text={`${greeting}${userName ? `, ${userName}` : ""}`} /> : "Welcome back"} 👋
          </h2>
          <p className="text-[var(--muted-foreground)] mt-2 font-medium">Here's your productivity overview for this week.</p>
        </div>
        <motion.div
          animate={{ opacity: [0.6, 1, 0.6] }} transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#A78BFA]/10 border border-[#A78BFA]/20 w-fit"
        >
          <span className="w-2 h-2 rounded-full bg-[#A78BFA] shadow-[0_0_8px_rgba(167,139,250,0.8)]" />
          <span className="text-xs text-[#A78BFA] font-bold tracking-wider uppercase">Tempo AI Active</span>
        </motion.div>
      </motion.div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard index={0} label="Weekly Score" value={displayPoints} suffix=" pts" icon={<Trophy className="w-5 h-5" />} delta={displayPoints >= 0 ? "On track" : "Needs work"} deltaType={displayPoints >= 0 ? "positive" : "negative"} color="#FBBF24" onClick={() => handleOpenBreakdown("Weekly Breakdown")} />
        <StatCard index={1} label="Good Habits" value={displayGood} suffix="h" icon={<Zap className="w-5 h-5" />} delta="Productive" deltaType="positive" color="#6EE7B7" onClick={() => handleOpenBreakdown("Productive Hours")} />
        <StatCard index={2} label="Bad Habits" value={displayBad} suffix="h" icon={<TrendingDown className="w-5 h-5" />} delta="Distractions" deltaType={displayBad > 1 ? "negative" : "neutral"} color="#F87171" onClick={() => handleOpenBreakdown("Distraction Breakdown")} />
        <StatCard index={3} label="Total Hours" value={stats.total_minutes / 60} suffix="h" icon={<Clock className="w-5 h-5" />} delta="This week" deltaType="neutral" color="#8BACFF" onClick={() => handleOpenBreakdown("Full Analysis")} />
      </div>

      {/* AI Insight Banner */}
      <AIInsightBanner />

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-6">
          <CategoryDistribution stats={stats} />
          <HeatmapGrid entries={allEntries} />
        </div>
        <div className="lg:col-span-4 space-y-6">
          <GoalProgress goals={goals} />
          <RecentEntries entries={entries} />
        </div>
      </div>
    </div>
  );
}
