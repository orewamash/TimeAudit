import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth/guard";
import { createClient } from "@/lib/supabase/server";

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { user, response } = await requireAuth();
  if (response) return response;

  const { id } = await params;
  const supabase = await createClient();
  const { error } = await supabase
    .from("log_entries")
    .delete()
    .eq("id", id)
    .eq("user_id", user?.id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { user, response } = await requireAuth();
  if (response) return response;

  try {
    const { id } = await params;
    const json = await request.json();
    const { activity_name, duration_min, category, energy_level } = json;

    const supabase = await createClient();
    const { data, error } = await supabase
      .from("log_entries")
      .update({
        activity_name,
        duration_min,
        category,
        energy_level,
      })
      .eq("id", id)
      .eq("user_id", user?.id)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ data });
  } catch (e) {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
}
