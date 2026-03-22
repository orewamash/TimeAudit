import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth/guard";
import { createClient } from "@/lib/supabase/server";

export async function GET() {
  const { user, response } = await requireAuth();
  if (response) return response;

  const supabase = await createClient();

  const { data, error } = await supabase
    .from("profiles")
    .select("full_name, timezone, work_start_hour, work_end_hour, onboarded")
    .eq("id", user?.id)
    .single();

  if (error) {
    return NextResponse.json({ error: error.message, code: "INTERNAL_ERROR" }, { status: 500 });
  }

  return NextResponse.json({ data });
}
