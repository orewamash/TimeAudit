import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth/guard";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const { user, response } = await requireAuth();
  if (response) return response;

  const supabase = await createClient();

  const { data, error } = await supabase
    .from("goals")
    .select("*")
    .eq("user_id", user?.id)
    .eq("is_active", true)
    .order("created_at", { ascending: true });

  if (error) {
    return NextResponse.json({ error: error.message, code: "INTERNAL_ERROR" }, { status: 500 });
  }

  // To perfectly match api_spec.md for goals, we would compute `current_progress_min`, 
  // `pct_complete`, and `met_today`. Since we lack an RPC, we will fetch today's logs 
  // and compute this manually on the fly.
  
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  const thirtyDaysAgo = new Date(today);
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const { data: logs } = await supabase
    .from("log_entries")
    .select("category, duration_min, logged_at")
    .eq("user_id", user?.id)
    .gte("logged_at", thirtyDaysAgo.toISOString())
    .eq("processing_status", "done");

  const enhancedGoals = data.map(goal => {
    let currentProgress = 0;
    
    // Scoping check: Calculate progress for the ENTIRE current week (Monday to Sunday)
    const day = today.getDay();
    const diffToMonday = today.getDate() - day + (day === 0 ? -6 : 1);
    const startOfWeek = new Date(today);
    startOfWeek.setDate(diffToMonday);
    startOfWeek.setHours(0, 0, 0, 0);

    const startOfWeekDt = startOfWeek.getTime();
    const createdDt = new Date(goal.created_at).getTime();
    // Effective start is whichever is later: creation date or start of the current week.
    const effectiveStart = Math.max(startOfWeekDt, createdDt);
    
    // Streak tracking
    let currentStreak = 0;
    let bestStreak = 0;
    let tempStreak = 0;

    // Build day map for the past 30 days
    if (logs) {
      // 1. Calculate the explicit goal progress accumulation for the active period
      logs.forEach(l => {
        const logTime = new Date(l.logged_at).getTime();
        const slug = l.category?.toLowerCase();
        if (slug === goal.category_slug && logTime >= effectiveStart) {
          currentProgress += (l.duration_min || 0);
        }
      });

      // 2. Calculate Streaks backwards from yesterday
      const daysProgress: Record<string, number> = {};
      logs.forEach(l => {
        const dStr = l.logged_at.split("T")[0];
        const logTime = new Date(l.logged_at).getTime();
        const slug = l.category?.toLowerCase();
        
        // Only count valid logs that occurred AT OR AFTER goal creation
        if (slug === goal.category_slug && logTime >= createdDt) {
          daysProgress[dStr] = (daysProgress[dStr] || 0) + (l.duration_min || 0);
        }
      });
      
      const createdStr = new Date(goal.created_at).toISOString().split("T")[0];

      // Walk backward 30 days from yesterday
      let isStreakActive = true;
      for (let i = 1; i <= 30; i++) {
        const d = new Date(today);
        d.setDate(d.getDate() - i);
        const loopStr = d.toISOString().split("T")[0];
        
        if (loopStr < createdStr) break; // Before goal existed

        const dailySum = daysProgress[loopStr] || 0;
        const met = goal.direction === "at_least" ? dailySum >= goal.target_min : dailySum <= goal.target_min;

        if (met) {
          tempStreak++;
          if (isStreakActive) currentStreak++;
        } else {
          isStreakActive = false; // streak broken
          if (tempStreak > bestStreak) bestStreak = tempStreak;
          tempStreak = 0;
        }
      }
      if (tempStreak > bestStreak) bestStreak = tempStreak;
    }

    const pct = Math.min((currentProgress / goal.target_min) * 100, 100);
    const metToday = goal.direction === "at_least" ? currentProgress >= goal.target_min : currentProgress <= goal.target_min;

    // Add today to the streak if met
    if (metToday) {
      currentStreak++;
      if (currentStreak > bestStreak) bestStreak = currentStreak;
    }

    return {
      ...goal,
      current_progress_min: currentProgress,
      pct_complete: Number(pct.toFixed(1)),
      met_today: metToday,
      streak_days: currentStreak,
      best_streak: bestStreak
    };
  });

  return NextResponse.json({ data: enhancedGoals });
}

export async function POST(request: Request) {
  const { user, response } = await requireAuth();
  if (response) return response;

  try {
    const json = await request.json();
    const supabase = await createClient();

    const { data, error } = await supabase
      .from("goals")
      .insert({
        user_id: user?.id,
        title: json.title,
        category_slug: json.category_slug,
        target_min: json.target_min,
        period: json.period || "daily",
        direction: json.direction || "at_least",
        is_active: true
      })
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message, code: "INTERNAL_ERROR" }, { status: 500 });
    }

    return NextResponse.json({ data }, { status: 201 });
  } catch (e) {
    return NextResponse.json({ error: "Invalid JSON", code: "VALIDATION_ERROR" }, { status: 400 });
  }
}

export async function DELETE(request: Request) {
  const { user, response } = await requireAuth();
  if (response) return response;

  const url = new URL(request.url);
  const id = url.searchParams.get("id");

  if (!id) {
    return NextResponse.json({ error: "Missing goal id", code: "VALIDATION_ERROR" }, { status: 400 });
  }

  const supabase = await createClient();

  const { error } = await supabase
    .from("goals")
    .update({ is_active: false })
    .eq("id", id)
    .eq("user_id", user?.id);

  if (error) {
    return NextResponse.json({ error: error.message, code: "INTERNAL_ERROR" }, { status: 500 });
  }

  return NextResponse.json({ data: { deleted: true } });
}
