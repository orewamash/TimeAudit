import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth/guard";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const { user, response } = await requireAuth();
  if (response) return response;

  const supabase = await createClient();

  const { data, error } = await supabase
    .from("categories")
    .select("*")
    .eq("user_id", user?.id)
    .order("sort_order", { ascending: true });

  if (error) {
    return NextResponse.json({ error: error.message, code: "INTERNAL_ERROR" }, { status: 500 });
  }

  return NextResponse.json({ data });
}

export async function POST(request: Request) {
  const { user, response } = await requireAuth();
  if (response) return response;

  try {
    const json = await request.json();
    const supabase = await createClient();

    // Basic slug generation
    const slug = json.name.toLowerCase().trim().replace(/[^a-z0-9]+/g, '_');

    const { data, error } = await supabase
      .from("categories")
      .insert({
        user_id: user?.id,
        name: json.name,
        slug,
        color: json.color || "#A78BFA",
        description: json.description,
        is_default: false,
        sort_order: 10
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
    return NextResponse.json({ error: "Missing category id", code: "VALIDATION_ERROR" }, { status: 400 });
  }

  const supabase = await createClient();

  const { error } = await supabase
    .from("categories")
    .delete()
    .eq("id", id)
    .eq("user_id", user?.id);

  if (error) {
    return NextResponse.json({ error: error.message, code: "INTERNAL_ERROR" }, { status: 500 });
  }

  return NextResponse.json({ data: { deleted: true } });
}
