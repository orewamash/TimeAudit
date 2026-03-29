"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Button } from "@/components/ui/button";
import GlassSurface from "@/components/special/GlassSurface";
import PixelCard from "@/components/special/PixelCard";
import { FileText, Calendar, TrendingUp, Download, Sparkles, Clock, ArrowLeft, BarChart3, ChevronRight, Zap, Brain, Target, Loader2, Plus, Check } from "lucide-react";
import { toast } from "sonner";

interface WeeklyReport {
  id: string;
  weekStart: string;
  weekEnd: string;
  totalPoints: number;
  totalHours: number;
  goodHours: number;
  avgHours: number;
  badHours: number;
  activeDays: number;
  avgEnergy: number; 
  goodPoints: number;
  avgPoints: number;
  badPoints: number;
  summary: string;
  insights: { type: string; title: string; body: string; emoji: string }[];
  archivedGoals: any[];
}

import { SCORING_RULES, calculateDailyMetrics, GamificationDailyMetrics } from "@/lib/scoring";
import BreakdownModal from "@/components/special/BreakdownModal";

function buildWeeklyReports(entries: any[], allGoals: any[] = []): WeeklyReport[] {
  if (!entries || entries.length === 0) return [];

  // Group entries by 7-day rolling week from startDate
  const weeks: Record<string, any[]> = {};
  
  // Sort oldest to newest to find the start date
  const sortedEntries = [...entries].sort((a, b) => a.logged_at.localeCompare(b.logged_at));
  const startDateStr = sortedEntries[0].logged_at.split("T")[0];
  const startDate = new Date(startDateStr + "T12:00:00Z");
  startDate.setUTCHours(0, 0, 0, 0);

  entries.forEach((entry) => {
    const dStr = entry.logged_at.split("T")[0];
    const d = new Date(dStr + "T12:00:00Z");
    d.setUTCHours(0, 0, 0, 0);
    
    // Days since start
    const diffTime = d.getTime() - startDate.getTime();
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    
    // Which 7-day week index is this?
    const weekIndex = Math.floor(diffDays / 7);
    
    const weekStart = new Date(startDate);
    weekStart.setUTCDate(weekStart.getUTCDate() + (weekIndex * 7));
    
    const key = weekStart.toISOString().split("T")[0];
    if (!weeks[key]) weeks[key] = [];
    weeks[key].push(entry);
  });

  return Object.entries(weeks)
    .sort(([a], [b]) => b.localeCompare(a))
    .slice(0, 8)
    .map(([weekKey, weekEntries]) => {
      const monday = new Date(weekKey + "T12:00:00Z");
      const sunday = new Date(monday);
      sunday.setUTCDate(monday.getUTCDate() + 6);

      // Group week's entries by DAY to apply daily multipliers
      const entriesByDay: Record<string, any[]> = {};
      weekEntries.forEach(e => {
        const dayKey = new Date(e.logged_at).toISOString().split("T")[0];
        if (!entriesByDay[dayKey]) entriesByDay[dayKey] = [];
        entriesByDay[dayKey].push(e);
      });

      let totalPoints = 0;
      let goodPoints = 0;
      let avgPoints = 0;
      let badPoints = 0;
      let totalHours = 0;
      let goodHours = 0;
      let avgHours = 0;
      let badHours = 0;
      let sumEnergy = 0;
      const activeDays = Object.keys(entriesByDay).length;

      // Process each day using the shared logic
      Object.values(entriesByDay).forEach(dayEntries => {
        const metrics = calculateDailyMetrics(dayEntries);
        
        // Use the scaled points from metrics
        totalPoints += metrics.totalPoints;
        
        // For the breakdown, we need the category splits
        // To keep it simple and accurate, we sum hours and apply average multipliers for the breakdown display
        // or we can calculate category points inside calculateDailyMetrics. 
        // Let's refine the breakdown display to be more honest about the multiplier.
        
        goodHours += metrics.goodHours;
        badHours += metrics.badHours;
        avgHours += metrics.avgHours;
        sumEnergy += metrics.netEnergy;

        goodPoints += metrics.goodPoints;
        avgPoints += metrics.avgPoints;
        badPoints += metrics.badPoints;
      });

      totalHours = Math.round((goodHours + badHours + avgHours) * 10) / 10;
      const avgEnergy = Math.round(sumEnergy / Math.max(1, activeDays));

      // Calculate Historical Goals
      const archivedGoals = allGoals.filter(g => new Date(g.created_at) <= sunday).map(goal => {
        let weeklyProgress = 0;
        weekEntries.forEach(e => {
          const logTime = new Date(e.logged_at).getTime();
          const slug = e.category?.toLowerCase();
          const effectiveStart = Math.max(monday.getTime(), new Date(goal.created_at).getTime());
          
          if (slug === goal.category_slug && logTime >= effectiveStart && logTime <= sunday.getTime()) {
            weeklyProgress += (e.duration_min || 0);
          }
        });
        const met = goal.direction === "at_least" ? weeklyProgress >= goal.target_min : weeklyProgress <= goal.target_min;
        return met ? { ...goal, weeklyProgress } : null;
      }).filter(Boolean);

      const fmt = (d: Date) => d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
      const insights: { type: string; title: string; body: string; emoji: string }[] = [];
      
      if (totalPoints > 50) insights.push({ type: "win", emoji: "🏆", title: "Incredible Week", body: `You scored ${totalPoints} points! Outstanding productivity.` });
      else if (totalPoints > 0) insights.push({ type: "win", emoji: "🔥", title: "Positive Progress", body: `You finished the week with a positive score of ${totalPoints}.` });
      else insights.push({ type: "warning", emoji: "⚠️", title: "Distracted Week", body: `Your score is ${totalPoints}. Let's try to log more Good habits next week.` });

      return {
        id: `week-${weekKey}`,
        weekStart: fmt(monday),
        weekEnd: fmt(sunday),
        totalPoints,
        totalHours,
        goodHours: Math.round(goodHours * 10) / 10,
        avgHours: Math.round(avgHours * 10) / 10,
        badHours: Math.round(badHours * 10) / 10,
        activeDays,
        avgEnergy,
        goodPoints,
        avgPoints,
        badPoints,
        summary: `Weekly performance: ${totalPoints} pts total. Active for ${activeDays} days.`,
        insights,
        archivedGoals,
      };
    });
}

export default function ReportsPage() {
  const [reports, setReports] = useState<WeeklyReport[]>([]);
  const [selectedReport, setSelectedReport] = useState<WeeklyReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);
  const [allEntries, setAllEntries] = useState<any[]>([]);
  const [isBreakdownOpen, setIsBreakdownOpen] = useState(false);
  const [breakdownTitle, setBreakdownTitle] = useState("Weekly Breakdown");
  const [breakdownEntries, setBreakdownEntries] = useState<any[]>([]);

  const loadReports = useCallback(async () => {
    try {
      const [entriesRes, goalsRes] = await Promise.all([
        fetch("/api/entries?per_page=200"),
        fetch("/api/goals")
      ]);
      const entriesJson = await entriesRes.json();
      const goalsJson = await goalsRes.json();
      
      const built = buildWeeklyReports(entriesJson.data || [], goalsJson.data || []);
      setReports(built);
      setAllEntries(entriesJson.data || []);
    } catch (e) {
      console.error("Failed to load reports:", e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadReports(); }, [loadReports]);

  async function handleGenerate() {
    setIsGenerating(true);
    toast.info("Refreshing your weekly reports...");
    await loadReports();
    setIsGenerating(false);
    toast.success("Reports regenerated from your latest data!");
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 text-[var(--primary)] animate-spin" />
      </div>
    );
  }

  if (selectedReport) {
    return (
      <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="max-w-6xl mx-auto space-y-6">
        <BreakdownModal 
          isOpen={isBreakdownOpen} 
          onClose={() => setIsBreakdownOpen(false)} 
          entries={breakdownEntries} 
          title={breakdownTitle}
        />
        <button onClick={() => setSelectedReport(null)} className="text-sm font-semibold text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors flex items-center gap-1.5 press-effect">
          <ArrowLeft className="w-4 h-4" /> Back to Reports
        </button>

        <div className="bg-[var(--surface-1)] border border-[var(--border)] rounded-3xl p-6 md:p-8 shadow-sm">
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-6 mb-8">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#8BACFF] to-[#A78BFA] flex items-center justify-center shadow-md">
                  <FileText className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h2 className="text-2xl font-bold text-[var(--foreground)] tracking-tight">Week of {selectedReport.weekStart}</h2>
                  <p className="text-sm font-medium text-[var(--muted-foreground)]">To {selectedReport.weekEnd}</p>
                </div>
              </div>
              <p className="text-[15px] font-medium text-[var(--foreground)] opacity-90 mt-4 leading-relaxed max-w-2xl">{selectedReport.summary}</p>
            </div>
          </div>

          {/* Stats  */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            {[
              { label: "Gamification Score", value: `${selectedReport.totalPoints} pts`, color: selectedReport.totalPoints >= 0 ? "text-[#6EE7B7]" : "text-[#F87171]", bg: selectedReport.totalPoints >= 0 ? "bg-[#6EE7B7]/10" : "bg-[#F87171]/10", icon: TrendingUp, onClick: () => {
                setBreakdownTitle(`Breakdown: ${selectedReport.weekStart}`);
                // Use the week identifier from the report id (week-YYYY-MM-DD)
                const weekStartDateStr = selectedReport.id.replace("week-", "");
                const weekStart = new Date(weekStartDateStr + "T00:00:00Z");
                const weekEnd = new Date(weekStart);
                weekEnd.setDate(weekStart.getDate() + 7);

                const filtered = allEntries.filter(e => {
                  const d = new Date(e.logged_at);
                  return d >= weekStart && d < weekEnd;
                });
                
                setBreakdownEntries(filtered);
                setIsBreakdownOpen(true);
              }},
              { label: "Good Habits (h)", value: `${selectedReport.goodHours}h`, color: "text-[#6EE7B7]", bg: "bg-[#6EE7B7]/10", icon: Zap },
              { label: "Average (h)", value: `${selectedReport.avgHours}h`, color: "text-[#8BACFF]", bg: "bg-[#8BACFF]/10", icon: Clock },
              { label: "Bad Habits (h)", value: `${selectedReport.badHours}h`, color: "text-[#F87171]", bg: "bg-[#F87171]/10", icon: BarChart3 },
            ].map((stat, i) => (
              <motion.div key={stat.label} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: i * 0.1 }} className="cursor-pointer" onClick={stat.onClick}>
                <PixelCard className="h-full bg-[var(--surface-2)] border-none">
                  <div className="p-5 text-center flex flex-col items-center justify-center h-full">
                    <div className={`w-10 h-10 rounded-xl ${stat.bg} flex items-center justify-center mb-3`}>
                      <stat.icon className={`w-5 h-5 ${stat.color}`} />
                    </div>
                    <p className={`text-3xl font-bold tracking-tight mb-1 ${stat.color}`}>{stat.value}</p>
                    <p className="text-[10px] font-bold text-[var(--muted-foreground)] uppercase tracking-wider">{stat.label}</p>
                  </div>
                </PixelCard>
              </motion.div>
            ))}
          </div>

          {/* Tri-Tier Visualization */}
          <div className="mb-10 bg-[var(--surface-2)] border border-[var(--border)] rounded-2xl p-6">
            <h3 className="text-sm font-bold text-[var(--foreground)] uppercase tracking-wider mb-6 flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-[#8BACFF]" />
              Activity Distribution
            </h3>
            
            <div className="h-8 flex rounded-full overflow-hidden mb-4 shadow-inner">
              <motion.div initial={{ width: 0 }} animate={{ width: `${(selectedReport.goodHours / Math.max(selectedReport.totalHours, 1)) * 100}%` }} transition={{ duration: 1 }} className="h-full bg-[#6EE7B7]" title={`Good: ${selectedReport.goodHours}h`} />
              <motion.div initial={{ width: 0 }} animate={{ width: `${(selectedReport.avgHours / Math.max(selectedReport.totalHours, 1)) * 100}%` }} transition={{ duration: 1, delay: 0.2 }} className="h-full bg-[#8BACFF]" title={`Average: ${selectedReport.avgHours}h`} />
              <motion.div initial={{ width: 0 }} animate={{ width: `${(selectedReport.badHours / Math.max(selectedReport.totalHours, 1)) * 100}%` }} transition={{ duration: 1, delay: 0.4 }} className="h-full bg-[#F87171]" title={`Bad: ${selectedReport.badHours}h`} />
            </div>
            
            <div className="flex justify-between text-xs font-bold uppercase tracking-wider">
              <span className="text-[#6EE7B7]">Good: {selectedReport.goodHours}h</span>
              <span className="text-[#8BACFF]">Avg: {selectedReport.avgHours}h</span>
              <span className="text-[#F87171]">Bad: {selectedReport.badHours}h</span>
            </div>
          </div>

          {/* Insights */}
          <h3 className="text-sm font-bold text-[var(--foreground)] uppercase tracking-wider mb-4 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#A78BFA]" />
            AI Weekly Insights
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {selectedReport.insights.map((insight, i) => {
              const colors: Record<string, string> = {
                win: "bg-[#6EE7B7]/10 border-[#6EE7B7]/20 text-[#6EE7B7]",
                pattern: "bg-[#8BACFF]/10 border-[#8BACFF]/20 text-[#8BACFF]",
                warning: "bg-[#FBBF24]/10 border-[#FBBF24]/20 text-[#FBBF24]",
                tip: "bg-[#A78BFA]/10 border-[#A78BFA]/20 text-[#A78BFA]",
              };
              const colorClass = colors[insight.type] || colors.tip;
              
              return (
                <motion.div key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 + i * 0.1 }}
                  className={`p-5 rounded-2xl border ${colorClass}`}
                >
                  <p className="text-[15px] font-bold mb-2 flex items-center gap-2">
                    <span>{insight.emoji}</span> {insight.title}
                  </p>
                  <p className="text-sm text-[var(--foreground)] opacity-90 leading-relaxed font-medium">{insight.body}</p>
                </motion.div>
              );
            })}
          </div>
          {/* Archived Goals */}
          {selectedReport.archivedGoals && selectedReport.archivedGoals.length > 0 && (
            <div className="mt-10 border-t border-[var(--border)] pt-8">
              <h3 className="text-sm font-bold text-[var(--foreground)] uppercase tracking-wider mb-4 flex items-center gap-2">
                <Target className="w-5 h-5 text-[#8BACFF]" />
                Achieved Goals History
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {selectedReport.archivedGoals.map((goal: any, i: number) => (
                  <div key={i} className="p-4 bg-[var(--surface-1)] border border-[#6EE7B7]/30 rounded-xl flex items-center justify-between shadow-[0_0_15px_rgba(110,231,183,0.05)]">
                    <div>
                      <p className="text-sm font-bold text-[var(--foreground)] line-clamp-1">{goal.title}</p>
                      <p className="text-xs font-semibold text-[#6EE7B7] mt-0.5 whitespace-nowrap">Target Crushed</p>
                    </div>
                    <div className="w-10 h-10 rounded-full bg-[#6EE7B7]/10 flex items-center justify-center flex-shrink-0">
                      <Check className="w-5 h-5 text-[#6EE7B7]" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </motion.div>
    );
  }

  // Empty state
  if (reports.length === 0) {
    return (
      <div className="max-w-6xl mx-auto space-y-8">
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-3xl font-bold text-[var(--foreground)] tracking-tight">Weekly Reports</h2>
            <p className="text-sm font-medium text-[var(--muted-foreground)] mt-2">AI-generated structured insights from your time data.</p>
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-20">
          <div className="w-20 h-20 mx-auto rounded-2xl bg-[var(--surface-2)] border border-[var(--border)] flex items-center justify-center mb-6">
            <FileText className="w-10 h-10 text-[var(--muted-foreground)]" />
          </div>
          <h3 className="text-xl font-bold text-[var(--foreground)] mb-2">No reports yet</h3>
          <p className="text-sm text-[var(--muted-foreground)] mb-6 max-w-md mx-auto">
            Start logging your time to generate AI-powered weekly reports. Your first report will appear once you have logged entries.
          </p>
          <Button
            onClick={() => window.location.href = "/dashboard/log"}
            className="bg-[var(--primary)] text-[var(--primary-foreground)] font-semibold rounded-xl press-effect h-11 px-6"
          >
            <Plus className="w-5 h-5 mr-2" /> Log Your First Entry
          </Button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold text-[var(--foreground)] tracking-tight">Weekly Reports</h2>
          <p className="text-sm font-medium text-[var(--muted-foreground)] mt-2">AI-generated structured insights from your time data.</p>
        </div>
        <Button onClick={handleGenerate} disabled={isGenerating}
          className="bg-[var(--primary)] text-[var(--primary-foreground)] font-semibold rounded-xl hover:opacity-90 transition-all disabled:opacity-50 press-effect h-11 px-6 w-fit"
        >
          {isGenerating ? (
            <span className="flex items-center gap-2">
              <Brain className="w-4 h-4 animate-spin" /> Generating...
            </span>
          ) : (
            <span className="flex items-center gap-2">
              <Sparkles className="w-4 h-4" /> Refresh Reports
            </span>
          )}
        </Button>
      </motion.div>

      {/* Trend Summary */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
        <GlassSurface className="p-6 md:p-8">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-xl bg-[#8BACFF]/10 flex items-center justify-center">
              <BarChart3 className="w-5 h-5 text-[#8BACFF]" />
            </div>
            <h3 className="text-sm font-bold text-[var(--foreground)] uppercase tracking-wider">Multi-Metrics Trend Analysis</h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 relative pb-8">
            {/* Split Graphs Container */}
            {(() => {
              const reversed = [...reports.slice(0, 8)].reverse();
              if (reversed.length === 0) return null;
              const maxHours = Math.max(...reversed.map(r => r.totalHours), 10);

              const MiniChart = ({ title, dataKey, color, isEnergy = false }: { title: string, dataKey: string, color: string, isEnergy?: boolean }) => {
                const maxVal = isEnergy ? 150 : Math.max(...reversed.map(r => r[dataKey as keyof typeof r] as number), 10);
                const barCount = reversed.length;
                const gap = 8;
                
                return (
                  <div className="relative h-44 border-b border-l border-[var(--border)] pl-4 pb-6">
                    <h4 className="text-[10px] uppercase font-bold tracking-widest absolute top-[-10px] left-0 mb-4" style={{ color }}>{title}</h4>
                    <div className="w-full h-full mt-6 flex items-end justify-between" style={{ gap: `${gap}px`, paddingBottom: '20px' }}>
                      {reversed.map((r, i) => {
                        const value = r[dataKey as keyof typeof r] as number;
                        const heightPercent = Math.max((value / maxVal) * 100, 3);
                        
                        return (
                          <div key={i} className="flex-1 flex flex-col items-center gap-1 h-full justify-end cursor-pointer group" onClick={() => setSelectedReport(r)}>
                            {/* Value label on hover */}
                            <span className="text-[9px] font-bold opacity-0 group-hover:opacity-100 transition-opacity" style={{ color }}>
                              {isEnergy ? `${value}` : `${value}h`}
                            </span>
                            {/* Bar */}
                            <motion.div
                              initial={{ height: 0 }}
                              animate={{ height: `${heightPercent}%` }}
                              transition={{ duration: 0.6, delay: i * 0.08, ease: "easeOut" }}
                              className="w-full rounded-t-md group-hover:brightness-125 transition-all relative"
                              style={{
                                backgroundColor: color,
                                opacity: 0.85,
                                minHeight: '3px',
                              }}
                            />
                            {/* Week label */}
                            <span className="text-[8px] font-bold text-[var(--muted-foreground)] uppercase tracking-wider whitespace-nowrap mt-1 group-hover:text-[var(--foreground)] transition-colors">
                              {r.weekStart.slice(0, 6)}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              };

              // Total Points Breakdown (Recent week)
              const latest = reversed[reversed.length - 1];
              const goodPts = latest?.goodPoints || 0;
              const avgPts = latest?.avgPoints || 0;
              const badPts = latest?.badPoints || 0;
              
              return (
                <div className="col-span-1 md:col-span-2 space-y-12 w-full">
                  <div className="flex flex-col md:flex-row gap-6 p-4 bg-[var(--surface-2)] rounded-2xl border border-[var(--border)] items-center justify-between shadow-inner">
                    <div className="flex items-center gap-2">
                       <Zap className="w-5 h-5 text-[var(--primary)]" />
                       <span className="text-sm font-bold text-[var(--foreground)] uppercase tracking-wider">Latest Point Breakdown:</span>
                    </div>
                    <div className="flex items-center gap-6 text-sm font-bold tracking-tight">
                       <span className="text-[#6EE7B7]">+{goodPts} Good</span>
                       <span className="text-[#8BACFF]">+{avgPts} Avg</span>
                       <span className="text-[#F87171]">-{badPts} Bad</span>
                       <span className="text-xl text-[var(--foreground)] border-l pl-6 border-[var(--border)]">= {latest?.totalPoints} Pts</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-16">
                    <MiniChart title="Good Habits (Hours)" dataKey="goodHours" color="#6EE7B7" />
                    <MiniChart title="Average Habits (Hours)" dataKey="avgHours" color="#8BACFF" />
                    <MiniChart title="Bad Habits (Hours)" dataKey="badHours" color="#F87171" />
                    <MiniChart title="Average Energy Rate" dataKey="avgEnergy" color="#A78BFA" isEnergy={true} />
                  </div>
                </div>
              );
            })()}
          </div>
        </GlassSurface>
      </motion.div>

      {/* Report Cards Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mt-4">
        {reports.map((report, i) => (
          <motion.div key={report.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 + i * 0.1 }}>
            <button onClick={() => setSelectedReport(report)} className="w-full text-left bg-[var(--surface-1)] hover:bg-[var(--surface-2)] border border-[var(--border)] rounded-2xl p-6 transition-all group hover:shadow-lg hover:border-[var(--primary)]/30">
              <div className="flex items-center gap-4 mb-4">
                <div className="w-12 h-12 rounded-xl bg-[var(--surface-2)] group-hover:bg-[#8BACFF]/10 flex items-center justify-center transition-colors">
                  <FileText className="w-6 h-6 text-[var(--muted-foreground)] group-hover:text-[#8BACFF] transition-colors" />
                </div>
                <div className="flex-1">
                  <h3 className="text-lg font-bold text-[var(--foreground)] group-hover:text-[var(--primary)] transition-colors">
                    {report.weekStart} — {report.weekEnd}
                  </h3>
                  <div className="flex items-center gap-4 mt-2">
                    <span className={`flex items-center gap-1.5 text-xs font-bold ${report.totalPoints >= 0 ? "text-[#6EE7B7]" : "text-[#F87171]"}`}>
                      <TrendingUp className="w-3.5 h-3.5" /> {report.totalPoints} pts
                    </span>
                    <span className="flex items-center gap-1.5 text-xs font-bold text-[#8BACFF]">
                      <Clock className="w-3.5 h-3.5" /> {report.goodHours}h Good
                    </span>
                    <span className="flex items-center gap-1.5 text-xs font-bold text-[#F87171]">
                      <Zap className="w-3.5 h-3.5" /> {report.badHours}h Bad
                    </span>
                  </div>
                </div>
                <div className="w-8 h-8 rounded-full bg-[var(--surface-0)] border border-[var(--border)] flex items-center justify-center group-hover:bg-[var(--primary)] group-hover:text-[var(--primary-foreground)] group-hover:border-[var(--primary)] transition-all">
                  <ChevronRight className="w-4 h-4 translate-x-[1px]" />
                </div>
              </div>
              
              <p className="text-sm text-[var(--muted-foreground)] line-clamp-2 leading-relaxed font-medium mb-4">
                {report.summary}
              </p>
              
              <div className="flex items-center gap-1.5 bg-[var(--surface-0)] pt-3 pb-1 px-3 rounded-lg border border-[var(--border)] w-fit mx-2 -mb-2">
                <span className="text-[10px] uppercase font-bold text-[var(--muted-foreground)] mr-1 tracking-wider">Signals:</span>
                {report.insights.map((ins, j) => (
                  <span key={j} className="text-xs" title={ins.title}>{ins.emoji}</span>
                ))}
              </div>
            </button>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
