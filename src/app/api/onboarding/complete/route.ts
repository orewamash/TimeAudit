import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth/guard";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const { user, response } = await requireAuth();
  if (response) return response;

  try {
    const json = await request.json();
    const supabase = await createClient();

    // 1. Update Profile
    const { error: profileError } = await supabase
      .from("profiles")
      .update({
        timezone: json.timezone || "UTC",
        work_start_hour: json.work_start_hour || 9,
        work_end_hour: json.work_end_hour || 18,
        onboarded: true
      })
      .eq("id", user?.id);

    if (profileError) {
      return NextResponse.json({ error: profileError.message, code: "PROFILE_ERROR" }, { status: 500 });
    }

    // 2. Seed Default Categories
    const defaultCategories = [
      { user_id: user?.id, name: 'Deep work', slug: 'deep_work', color: '#8BACFF', description: 'Focused, cognitively demanding work', is_default: true, sort_order: 1 },
      { user_id: user?.id, name: 'Meetings', slug: 'meetings', color: '#6EE7B7', description: 'Calls, standups, 1:1s', is_default: true, sort_order: 2 },
      { user_id: user?.id, name: 'Admin', slug: 'admin', color: '#F0C27A', description: 'Email, scheduling, expenses', is_default: true, sort_order: 3 },
      { user_id: user?.id, name: 'Shallow work', slug: 'shallow_work', color: '#F47C7C', description: 'Low-value tasks: quick replies', is_default: true, sort_order: 4 },
      { user_id: user?.id, name: 'Learning', slug: 'learning', color: '#A78BFA', description: 'Reading, courses, research', is_default: true, sort_order: 5 }
    ];

    // Check if they already exist to be safe
    const { data: existingCats } = await supabase.from("categories").select("*").eq("user_id", user?.id);
    if (!existingCats || existingCats.length === 0) {
      await supabase.from("categories").insert(defaultCategories);
    }

    // 3. Create initial deep work goal if requested
    if (json.deep_work_goal && json.deep_work_goal > 0) {
      await supabase.from("goals").insert({
        user_id: user?.id,
        title: `${Math.round(json.deep_work_goal / 60)}h deep work daily`,
        category_slug: "deep_work",
        target_min: json.deep_work_goal,
        period: "daily",
        direction: "at_least",
        is_active: true
      });
    }

    return NextResponse.json({
      data: {
        onboarded: true,
        redirect_to: "/dashboard"
      }
    });
  } catch (error) {
    return NextResponse.json({ error: "Invalid JSON", code: "VALIDATION_ERROR" }, { status: 400 });
  }
}
