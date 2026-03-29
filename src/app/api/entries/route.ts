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

    // Perform a quick preliminary check before inserting
    const quickCheck = classifyActivityText(raw_text);
    if (quickCheck.durationMin === 0) {
      return NextResponse.json(
        { error: "Please specify a time (e.g. '1 hour' or '30 mins')", code: "VALIDATION_ERROR" },
        { status: 400 }
      );
    }
    if (quickCheck.activityName === "Unrecognized Work") {
      // If keyword check fails, we MUST use AI to try and salvage it.
      // If AI also fails, then we error.
    }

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

    // Await the AI classification so the user doesn't have to reload
    const customKey = request.headers.get("x-gemini-key");
    const updatedEntry = await processLogEntry(data.id, raw_text, user?.id as string, customKey);

    return NextResponse.json({ data: updatedEntry || data }, { status: 201 });
  } catch (e: any) {
    return NextResponse.json({ error: e.message || "Invalid JSON", code: "VALIDATION_ERROR" }, { status: 400 });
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
- "duration_min": integer minutes. Look for time mentions. Return 0 if NO time mention is found. Do NOT default to 1 hour.
- "energy_level": "low", "medium", or "high".
- "is_valid": boolean. true if this is a legitimate, understandable activity description. false if it is gibberish, random characters (e.g. 'asdf'), or completely nonsensical/unknown text.

Return ONLY JSON, no explanation.`,
      });

      const cleaned = aiResponse.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
      const parsed = JSON.parse(cleaned);

      if (!parsed.is_valid || (parsed.duration_min === 0) || parsed.activity_name === "Unrecognized Work") {
        // If AI says it's invalid or no duration, we mark it as failed or return an error-like state
        await supabase.from("log_entries").delete().eq("id", entryId);
        throw new Error(!parsed.is_valid ? "Type a valid command or work description" : "Please include a valid duration");
      }

      // Now pass the AI's cleaned extraction through our static scoring engine for consistent categorization
      const aiAssistedText = `${parsed.activity_name} ${text}`;
      const result = classifyActivityText(aiAssistedText, parsed.duration_min);

      const { data: updated, error: updateError } = await supabase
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
        .eq("id", entryId)
        .select()
        .single();

      if (updateError) console.error("Update error after AI:", updateError);
      return updated; 
    } catch (err: any) {
      console.error("AI classification failed:", err);
      // If we already deleted the entry because of validation, re-throw
      if (err.message.includes("valid command") || err.message.includes("valid hour")) {
        throw err;
      }
    }
  }

  // Fallback: Use our new Gamification Scoring Engine directly
  const result = classifyActivityText(text);
  if (result.durationMin === 0) {
     await supabase.from("log_entries").delete().eq("id", entryId);
     throw new Error("Please specify a duration (e.g. 2 hours)");
  }

  const { data: updated, error: lastError } = await supabase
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
    .eq("id", entryId)
    .select()
    .single();

  return updated;
}
