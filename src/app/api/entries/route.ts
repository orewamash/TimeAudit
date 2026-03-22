import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth/guard";
import { createClient } from "@/lib/supabase/server";
import { generateText } from "ai";
import { createGoogleGenerativeAI, google } from "@ai-sdk/google";
import { classifyActivityText } from "@/lib/scoring";

export async function GET(request: Request) {
  const { user, response } = await requireAuth();
  if (response) return response;

  const url = new URL(request.url);
  const page = parseInt(url.searchParams.get("page") || "1");
  const limit = parseInt(url.searchParams.get("per_page") || "20");
  const offset = (page - 1) * limit;

  const supabase = await createClient();

  const { data, count, error } = await supabase
    .from("log_entries")
    .select("*", { count: "exact" })
    .eq("user_id", user?.id)
    .order("logged_at", { ascending: false })
    .range(offset, offset + limit - 1);

  if (error) {
    return NextResponse.json({ error: error.message, code: "INTERNAL_ERROR" }, { status: 500 });
  }

  return NextResponse.json({
    data,
    meta: {
      total: count || 0,
      page,
      per_page: limit,
      has_more: (count || 0) > offset + limit,
    },
  });
}

export async function POST(request: Request) {
  const { user, response } = await requireAuth();
  if (response) return response;

  try {
    const json = await request.json();
    const { raw_text, logged_at } = json;

    if (!raw_text || raw_text.length < 3) {
      return NextResponse.json(
        { error: "raw_text must be at least 3 characters", code: "VALIDATION_ERROR" },
        { status: 400 }
      );
    }

    const supabase = await createClient();

    const { data, error } = await supabase
      .from("log_entries")
      .insert({
        user_id: user?.id,
        raw_text,
        logged_at: logged_at || new Date().toISOString(),
        processing_status: "pending",
      })
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message, code: "INTERNAL_ERROR" }, { status: 500 });
    }

    // Trigger async AI extraction (fire & forget for fast response)
    const customKey = request.headers.get("x-gemini-key");
    processLogEntry(data.id, raw_text, user?.id as string, customKey).catch(console.error);

    return NextResponse.json({ data }, { status: 201 });
  } catch (e) {
    return NextResponse.json({ error: "Invalid JSON", code: "VALIDATION_ERROR" }, { status: 400 });
  }
}

// Background AI Processor — uses Gemini to intelligently classify entries
async function processLogEntry(entryId: string, text: string, userId: string, customKey: string | null = null) {
  const supabase = await createClient();

  // Fetch user's categories for context
  const { data: categories } = await supabase
    .from("categories")
    .select("name, slug")
    .eq("user_id", userId);

  const categoryList = categories?.map(c => c.name).join(", ") || "Deep work, Meetings, Admin, Shallow work, Learning";
  const categoryMap = categories?.reduce((acc, c) => ({ ...acc, [c.name.toLowerCase()]: c.slug }), {} as Record<string, string>) || {};

  // Try AI classification with Gemini
  const activeKey = customKey || process.env.GOOGLE_GENERATIVE_AI_API_KEY;
  if (activeKey) {
    try {
      const googleClient = createGoogleGenerativeAI({ apiKey: activeKey });
      const { text: aiResponse } = await generateText({
        model: googleClient("gemini-2.0-flash"),
        prompt: `You are a time-tracking Gamification AI. Analyze this activity log entry.
        
Log entry: "${text}"

Return ONLY a valid JSON object with these fields:
- "activity_name": a short, clean, descriptive title for the actual activity performed (max 5 words). Do NOT just say "Logged Activity". If they say "2 hours coding", output "Coding". If they say "Played valorant", output "Valorant".
- "duration_min": integer minutes. Look for time mentions. Default 60 if unsure.
- "energy_level": "low", "medium", or "high".

Return ONLY JSON, no explanation.`,
      });

      const cleaned = aiResponse.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
      const parsed = JSON.parse(cleaned);

      // Now pass the AI's cleaned extraction through our static scoring engine for consistent categorization
      const aiAssistedText = `${parsed.activity_name} ${text}`;
      const result = classifyActivityText(aiAssistedText, parsed.duration_min);

      const { error: updateError } = await supabase
        .from("log_entries")
        .update({
          activity_name: result.activityName,
          category: result.classification,
          duration_min: result.durationMin,
          energy_level: parsed.energy_level || "medium",
          interrupted: false,
          ai_confidence: 0.92,
          processing_status: "done",
        })
        .eq("id", entryId);

      if (updateError) console.error("Update error after AI:", updateError);
      return; 
    } catch (err) {
      console.error("AI classification failed, falling back to keywords:", err);
    }
  }

  // Fallback: Use our new Gamification Scoring Engine directly
  const result = classifyActivityText(text);

  await supabase
    .from("log_entries")
    .update({
      activity_name: result.activityName,
      category: result.classification,
      duration_min: result.durationMin,
      energy_level: "medium",
      interrupted: false,
      ai_confidence: 0.65,
      processing_status: "done",
    })
    .eq("id", entryId);
}
