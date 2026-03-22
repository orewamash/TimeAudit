import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth/guard";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const { user, response } = await requireAuth();
  if (response) return response;

  const url = new URL(request.url);
  const fromParam = url.searchParams.get("from");
  const toParam = url.searchParams.get("to");

  const now = new Date();
  const startOfWeek = fromParam 
    ? new Date(fromParam) 
    : new Date(now.setDate(now.getDate() - now.getDay() + (now.getDay() === 0 ? -6 : 1))); // Monday
  startOfWeek.setHours(0, 0, 0, 0);

  const endOfWeek = toParam ? new Date(toParam) : new Date();

  const supabase = await createClient();

  const { data: entries, error } = await supabase
    .from("log_entries")
    .select("*")
    .eq("user_id", user?.id)
    .gte("logged_at", startOfWeek.toISOString())
    .lte("logged_at", endOfWeek.toISOString())
    .eq("processing_status", "done");

  if (error) {
    return NextResponse.json({ error: error.message, code: "INTERNAL_ERROR" }, { status: 500 });
  }

  // Aggregate stats in TS since we don't have an RPC function installed
  let total_minutes = 0;
  let total_entries = entries.length;
  let good_min = 0, average_min = 0, bad_min = 0;
  let good_entries = 0, average_entries = 0, bad_entries = 0;
  let high_energy_min = 0, medium_energy_min = 0, low_energy_min = 0;
  let interrupted_count = 0;

  const activeDaysSet = new Set<string>();

  entries.forEach((entry) => {
    const dur = entry.duration_min || 0;
    total_minutes += dur;

    if (entry.category === "good") { good_min += dur; good_entries++; }
    else if (entry.category === "average") { average_min += dur; average_entries++; }
    else if (entry.category === "bad") { bad_min += dur; bad_entries++; }

    if (entry.energy_level === "high") high_energy_min += dur;
    else if (entry.energy_level === "medium") medium_energy_min += dur;
    else if (entry.energy_level === "low") low_energy_min += dur;

    if (entry.interrupted) interrupted_count++;

    // Track unique days for active_days
    const localDateStr = new Date(entry.logged_at).toISOString().split('T')[0];
    activeDaysSet.add(localDateStr);
  });

  const active_days = activeDaysSet.size;
  const avg_session_min = total_entries > 0 ? Number((total_minutes / total_entries).toFixed(1)) : 0;

  // Calculate percentages safely
  const safePct = (part: number, total: number) => total > 0 ? Number(((part / total) * 100).toFixed(1)) : 0;

  // Compute Focus Score (matching schema logic)
  const focus_score = Math.round(
    ((good_min / Math.max(total_minutes, 1)) * 60) +
    ((1 - (interrupted_count / Math.max(total_entries, 1))) * 20) +
    ((active_days / 5) * 20)
  );

  return NextResponse.json({
    data: {
      period: { from: startOfWeek.toISOString().split('T')[0], to: endOfWeek.toISOString().split('T')[0] },
      total_minutes,
      total_entries,
      active_days,
      avg_session_min,
      interrupted_count,
      focus_score: Math.min(Math.max(focus_score, 0), 100), // Clamp 0-100
      by_category: {
        good: { minutes: good_min, entries: good_entries, pct: safePct(good_min, total_minutes) },
        average: { minutes: average_min, entries: average_entries, pct: safePct(average_min, total_minutes) },
        bad: { minutes: bad_min, entries: bad_entries, pct: safePct(bad_min, total_minutes) },
      },
      by_energy: {
        high: { minutes: high_energy_min, pct: safePct(high_energy_min, total_minutes) },
        medium: { minutes: medium_energy_min, pct: safePct(medium_energy_min, total_minutes) },
        low: { minutes: low_energy_min, pct: safePct(low_energy_min, total_minutes) }
      },
      prev_period_delta: {
        total_minutes: "+0",
        deep_work_min: "+0",
        focus_score: "+0"
      }
    }
  });
}
