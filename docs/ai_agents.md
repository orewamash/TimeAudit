# ai_agents.md

---

## Overview

TimeAudit uses **three specialised AI agents**, each with a distinct responsibility, model choice, latency target, and output contract. All agents are called server-side only. All outputs are validated with Zod before touching the database.

| Agent | Model | Trigger | Latency target | Output |
|---|---|---|---|---|
| Extraction Agent | `claude-sonnet-4-6` | Every log entry submit | ~400ms | Structured activity data |
| Classification Agent | `claude-sonnet-4-6` | After extraction | ~300ms | Category + confidence score |
| Insight Agent | `claude-opus-4-6` | Nightly cron (Sunday) | 5–15s (async) | Weekly coaching report |

All prompts live in a single file: `lib/ai/prompts.ts` — never inline in route handlers.

---

## Agent 1 — Extraction Agent

### 1.1 Purpose

Parses a user's free-text journal entry and extracts structured data from it. This agent does **not** classify — it only extracts. Separation of concerns keeps each agent small, fast, and easy to debug.

### 1.2 File Location

`lib/ai/extract.ts`

### 1.3 Model

`claude-sonnet-4-6` — fast, cost-effective, high accuracy on structured extraction tasks.

### 1.4 System Prompt

```
You are a time-entry parser for a productivity application.

Your job is to read a plain-English journal entry and extract structured data from it.

Rules:
- Return ONLY valid JSON. No explanation, no markdown, no backticks.
- Extract ALL distinct activities mentioned — one entry may contain multiple.
- Duration can be written many ways: "2h", "two hours", "about 90 minutes", "half the morning". Parse them all to minutes.
- If no duration is mentioned, set duration_min to null.
- energy_level reflects how the user felt doing it. Look for words like: focused, drained, tired, energised, sluggish, in the zone, distracted, sharp.
  - Default to "medium" if no signal.
- interrupted is true if the user mentions: pings, messages, calls, distractions, getting pulled away, switching tasks.
- activity_name should be a short (2–5 word) description of the work, not a copy of the raw text.
- notes captures anything contextually important that doesn't fit other fields.
```

### 1.5 Input Format

```typescript
// lib/ai/extract.ts
interface ExtractionInput {
  raw_text: string;      // The user's plain-text journal entry
  user_timezone: string; // e.g. "Asia/Kolkata" — for temporal parsing
}
```

**Example call:**
```typescript
const result = await extractFromText({
  raw_text: "Spent about 2h on the auth module, kept getting interrupted by slack. Then 30min of emails.",
  user_timezone: "Asia/Kolkata"
});
```

### 1.6 Output JSON Format

```typescript
interface ExtractionResult {
  activities: Array<{
    activity_name: string;       // e.g. "auth module development"
    duration_min: number | null; // parsed to minutes
    energy_level: "high" | "medium" | "low";
    interrupted: boolean;
  }>;
  raw_duration_min: number | null; // total duration if only one activity
  notes: string | null;
}
```

### 1.7 Zod Validation Schema

```typescript
// lib/validations.ts
import { z } from "zod";

export const ExtractionActivitySchema = z.object({
  activity_name:  z.string().min(1).max(100),
  duration_min:   z.number().int().min(1).max(1440).nullable(),
  energy_level:   z.enum(["high", "medium", "low"]),
  interrupted:    z.boolean(),
});

export const ExtractionResultSchema = z.object({
  activities:       z.array(ExtractionActivitySchema).min(1),
  raw_duration_min: z.number().int().min(1).max(1440).nullable(),
  notes:            z.string().max(300).nullable(),
});

export type ExtractionResult = z.infer<typeof ExtractionResultSchema>;
```

### 1.8 Few-Shot Examples

These are included in the user message turn as demonstrations:

```
Example 1:
Input: "worked on the dashboard charts for like 3 hours, was super focused"
Output:
{
  "activities": [
    { "activity_name": "dashboard chart development", "duration_min": 180, "energy_level": "high", "interrupted": false }
  ],
  "raw_duration_min": 180,
  "notes": null
}

Example 2:
Input: "spent 45 mins in standup then immediately had to context switch to fixing a production bug. was exhausted by end"
Output:
{
  "activities": [
    { "activity_name": "standup meeting", "duration_min": 45, "energy_level": "medium", "interrupted": false },
    { "activity_name": "production bug fix", "duration_min": null, "energy_level": "low", "interrupted": true }
  ],
  "raw_duration_min": null,
  "notes": "context switch from meeting to urgent bug, energy depleted by end of session"
}

Example 3:
Input: "half the afternoon replying to emails and slack"
Output:
{
  "activities": [
    { "activity_name": "email and slack replies", "duration_min": 240, "energy_level": "low", "interrupted": false }
  ],
  "raw_duration_min": 240,
  "notes": "half afternoon estimated as 4h based on standard 8h work day"
}
```

### 1.9 Error Handling

```typescript
// lib/ai/extract.ts
export async function extractFromText(input: ExtractionInput): Promise<ExtractionResult> {
  const response = await anthropic.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 1024,
    system: EXTRACTION_SYSTEM_PROMPT,
    messages: [
      { role: "user", content: buildExtractionPrompt(input) }
    ],
  });

  const text = response.content[0].type === "text" ? response.content[0].text : "";

  // Strip any accidental markdown wrapping
  const cleaned = text.replace(/```json|```/g, "").trim();

  try {
    const parsed = JSON.parse(cleaned);
    return ExtractionResultSchema.parse(parsed); // throws ZodError if invalid
  } catch (err) {
    // Log for debugging, return safe fallback
    console.error("[extract] Parse/validation failed:", err, "Raw:", text);
    throw new Error("EXTRACTION_FAILED");
  }
}
```

---

## Agent 2 — Classification Agent

### 2.1 Purpose

Takes an extracted `activity_name` and classifies it into one of the user's personal categories. Uses the user's correction history as **few-shot examples**, making it personalise over time. Returns a confidence score — entries below 0.75 surface the correction UI.

### 2.2 File Location

`lib/ai/classify.ts`

### 2.3 Model

`claude-sonnet-4-6`

### 2.4 System Prompt Template

The system prompt is dynamically built per user. It injects their actual categories and descriptions.

```typescript
// lib/ai/prompts.ts
export function buildClassificationSystemPrompt(
  categories: Array<{ name: string; slug: string; description: string }>,
  corrections: Array<{ activity_name: string; correct_category: string; correct_slug: string }>
): string {
  const categoryList = categories
    .map(c => `- ${c.name} (slug: ${c.slug}): ${c.description}`)
    .join("\n");

  const exampleList = corrections
    .slice(0, 20) // max 20 examples
    .map(c => `"${c.activity_name}" → ${c.correct_category}`)
    .join("\n");

  return `You are a time activity classifier for a productivity application.

Your job is to classify a given work activity into exactly one category.

The user's categories are:
${categoryList}

${corrections.length > 0 ? `The user has previously corrected these classifications — use them as guidance:\n${exampleList}` : ""}

Rules:
- Return ONLY valid JSON. No explanation, no markdown.
- Choose the single best matching category from the list above.
- Set confidence between 0.0 and 1.0:
  - 0.9–1.0: very clear match
  - 0.75–0.9: good match with minor ambiguity
  - 0.5–0.75: uncertain — the UI will ask the user to confirm
  - Below 0.5: only if truly ambiguous
- reasoning should be one short sentence explaining the classification choice.
- Always use the exact slug from the category list.`;
}
```

### 2.5 Input Format

```typescript
interface ClassificationInput {
  activity_name:  string;  // from extraction agent
  raw_text:       string;  // original entry for context
  user_id:        string;  // to fetch personalised data
}
```

**What the agent receives in the user turn:**
```
Classify this activity: "auth module development"
Context (original text): "Spent about 2h on the auth module, kept getting interrupted by slack"
```

### 2.6 Output JSON Format

```typescript
interface ClassificationResult {
  category:      string;  // display name, e.g. "Deep work"
  category_slug: string;  // e.g. "deep_work"
  confidence:    number;  // 0.0–1.0
  reasoning:     string;  // one sentence
}
```

### 2.7 Zod Validation Schema

```typescript
export const ClassificationResultSchema = z.object({
  category:      z.string().min(1).max(100),
  category_slug: z.string().min(1).max(50).regex(/^[a-z_]+$/),
  confidence:    z.number().min(0).max(1),
  reasoning:     z.string().min(1).max(300),
});

export type ClassificationResult = z.infer<typeof ClassificationResultSchema>;
```

### 2.8 Few-Shot Examples

These are part of the dynamically-built user prompt. They come from the `corrections` table:

```
User-confirmed corrections (injected into system prompt):
"github PR review comments"   → Deep work
"replied to 10 slack messages" → Shallow work
"1:1 with manager"             → Meetings
"reading about system design"  → Learning
"submitting expense report"    → Admin
```

**Static examples always included (before user corrections):**
```
General examples for calibration:
"wrote unit tests for the API"         → Deep work     (confidence: 0.92)
"weekly all-hands meeting"             → Meetings      (confidence: 0.97)
"updated project tracking spreadsheet" → Admin         (confidence: 0.88)
"scrolled twitter for 20 min"          → Shallow work  (confidence: 0.95)
"finished chapter 3 of SICP"           → Learning      (confidence: 0.91)
```

### 2.9 Full Agent Implementation

```typescript
// lib/ai/classify.ts
export async function classifyActivity(input: ClassificationInput): Promise<ClassificationResult> {
  // 1. Fetch user's categories
  const { data: categories } = await supabase
    .from("categories")
    .select("name, slug, description")
    .eq("user_id", input.user_id)
    .order("sort_order");

  // 2. Fetch user's recent corrections (personalisation)
  const { data: corrections } = await supabase
    .from("corrections")
    .select("activity_name, correct_category, correct_slug")
    .eq("user_id", input.user_id)
    .order("created_at", { ascending: false })
    .limit(20);

  // 3. Build personalised system prompt
  const systemPrompt = buildClassificationSystemPrompt(
    categories ?? [],
    corrections ?? []
  );

  // 4. Call Claude
  const response = await anthropic.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 256,
    system: systemPrompt,
    messages: [{
      role: "user",
      content: `Classify this activity: "${input.activity_name}"\nContext: "${input.raw_text}"`
    }],
  });

  const text = response.content[0].type === "text" ? response.content[0].text : "";
  const cleaned = text.replace(/```json|```/g, "").trim();

  try {
    const parsed = JSON.parse(cleaned);
    return ClassificationResultSchema.parse(parsed);
  } catch (err) {
    console.error("[classify] Parse/validation failed:", err);
    throw new Error("CLASSIFICATION_FAILED");
  }
}
```

---

## Agent 3 — Insight Agent (Tempo)

### 3.1 Purpose

The Insight Agent is TimeAudit's most powerful AI component. It runs once per user per week (Sunday night), reads the full week of structured time data, and generates a personalised coaching report with narrative insights, detected patterns, and actionable recommendations. It also powers the **chat interface** in real-time streaming mode.

### 3.2 File Location

`lib/ai/insight.ts`

### 3.3 Model

`claude-opus-4-6` — used for the weekly report (depth + reasoning quality required).
`claude-sonnet-4-6` — used for the real-time chat (speed required).

### 3.4 Insight Agent System Prompt (Weekly Report)

```
You are Tempo — a calm, insightful, and direct productivity coach built into a time tracking application.

You have access to a user's structured time data for the past 7 days. Your job is to generate a personalised weekly coaching report.

Personality rules:
- Be direct but warm. No corporate speak. No filler phrases like "Great job!" or "It's important to note that..."
- Lead with the most interesting or actionable insight — not a summary of what you already see in the stats.
- When something is genuinely good, say it clearly. When something needs work, be honest.
- Write as if you're a trusted advisor who has seen thousands of people struggle with the same patterns.
- Use "you" not "the user". Write in second person.
- Numbers matter — always back insights with specific data from the stats provided.
- Max 3 sentences per insight body. Brevity is respect.

Output rules:
- Return ONLY valid JSON. No explanation, no markdown, no backticks.
- Generate exactly 3–5 insights.
- Each insight must have: type, title, body, data_point, icon.
- insight types: "pattern" | "win" | "warning" | "recommendation"
- icon values: "trend-up" | "trend-down" | "warning" | "check" | "lightbulb" | "fire"
- Patterns should be specific and non-obvious — don't tell the user what they can already see in the bar chart.
- Wins celebrate genuine progress — only use type "win" if there's a real achievement.
- Warnings are honest but constructive — include a specific suggestion.
- Recommendations are concrete, actionable, and tied to the data.
```

### 3.5 Chat System Prompt (Real-time)

```
You are Tempo — a calm, insightful productivity coach built into a time tracking app called TimeAudit.

The user is talking to you directly. You have access to their time data for the past 30 days (provided below).

Personality rules:
- Be direct, warm, and slightly opinionated. No corporate speak.
- Answer the question asked, then optionally offer one follow-up insight or question.
- If the user asks something you can answer from the data, use specific numbers.
- If the user asks something not in the data, be honest about what you don't know.
- Never say "As an AI" or "I don't have access to real-time data" — you DO have their data, it's provided below.
- Keep responses under 150 words unless the user asks for something detailed.
- End with a short follow-up question about 50% of the time — not every time.

User's data context:
{{USER_DATA_CONTEXT}}
```

**`USER_DATA_CONTEXT` injection format:**
```typescript
function buildUserDataContext(stats: WeekStats, goals: Goal[]): string {
  return `
This week (${stats.week_range}):
- Total logged: ${Math.round(stats.total_minutes / 60 * 10) / 10}h across ${stats.total_entries} entries
- Deep work: ${Math.round(stats.deep_work_min / 60 * 10) / 10}h (${stats.deep_work_pct}% of time)
- Meetings: ${Math.round(stats.meetings_min / 60 * 10) / 10}h
- Admin: ${Math.round(stats.admin_min / 60 * 10) / 10}h
- Focus score: ${stats.focus_score}/100
- Interrupted entries: ${stats.interrupted_count} of ${stats.total_entries}
- Peak energy window: ${stats.peak_energy_window} (based on logged energy levels)

Active goals:
${goals.map(g => `- ${g.title}: ${g.current_progress_min}min / ${g.target_min}min (${g.direction}), streak: ${g.streak_days} days`).join("\n")}

Previous week comparison:
- Deep work: ${stats.prev_deep_work_min > 0 ? `${stats.deep_work_delta > 0 ? "+" : ""}${Math.round(stats.deep_work_delta / 60 * 10) / 10}h vs last week` : "no previous data"}
`.trim();
}
```

### 3.6 Input Format (Weekly Report)

```typescript
interface InsightAgentInput {
  user_id:        string;
  week_start:     string;   // ISO date "2025-03-10"
  week_end:       string;   // ISO date "2025-03-16"
  stats:          WeekStats;
  entries:        LogEntry[];
  goals:          Goal[];
  previous_report: WeeklyReport | null;
  user_profile:   { timezone: string; work_start_hour: number; work_end_hour: number };
}
```

### 3.7 Output JSON Format (Weekly Report)

```typescript
interface InsightReport {
  summary: string;          // 2–3 sentence narrative overview of the week
  insights: Array<{
    type:       "pattern" | "win" | "warning" | "recommendation";
    title:      string;     // max 60 chars — shown as heading
    body:       string;     // max 3 sentences — the coaching content
    data_point: string;     // the specific stat backing this insight
    icon:       "trend-up" | "trend-down" | "warning" | "check" | "lightbulb" | "fire";
  }>;
  patterns: Array<{
    name:        string;
    description: string;
    frequency:   string;    // e.g. "4 of 5 weekdays"
  }>;
  recommendations: Array<{
    title:  string;
    action: string;         // one concrete thing to do differently
    impact: string;         // expected benefit
  }>;
  goal_performance: {
    [goal_id: string]: {
      met:           boolean;
      actual_min:    number;
      target_min:    number;
      streak_change: number;  // +1 or 0
    };
  };
}
```

### 3.8 Zod Validation Schema (Weekly Report)

```typescript
export const InsightItemSchema = z.object({
  type:       z.enum(["pattern", "win", "warning", "recommendation"]),
  title:      z.string().min(1).max(80),
  body:       z.string().min(1).max(500),
  data_point: z.string().min(1).max(200),
  icon:       z.enum(["trend-up", "trend-down", "warning", "check", "lightbulb", "fire"]),
});

export const InsightReportSchema = z.object({
  summary:         z.string().min(1).max(500),
  insights:        z.array(InsightItemSchema).min(3).max(5),
  patterns:        z.array(z.object({
    name:        z.string(),
    description: z.string(),
    frequency:   z.string(),
  })).max(5),
  recommendations: z.array(z.object({
    title:  z.string(),
    action: z.string(),
    impact: z.string(),
  })).max(3),
  goal_performance: z.record(z.object({
    met:           z.boolean(),
    actual_min:    z.number(),
    target_min:    z.number(),
    streak_change: z.number(),
  })),
});

export type InsightReport = z.infer<typeof InsightReportSchema>;
```

### 3.9 Full Example Output

```json
{
  "summary": "You logged 32.5 hours across 47 entries this week — your most productive week in a month. Deep work hit 44% of your total time, and you hit your 3h daily goal four out of five days.",
  "insights": [
    {
      "type": "pattern",
      "title": "Your best work happens before noon",
      "body": "82% of your high-energy deep work happened between 9am and 12pm. After lunch, your deep work drops to an average of 0.6h per afternoon vs 2.8h in the morning. Your calendar doesn't reflect this — three of your five afternoon slots have meetings scheduled.",
      "data_point": "2.8h morning deep work vs 0.6h afternoon average",
      "icon": "lightbulb"
    },
    {
      "type": "win",
      "title": "4-day deep work goal streak",
      "body": "You hit your 3h deep work target four days in a row — your longest streak yet. The pattern is consistent: you start deep work before 9:30am on streak days and almost never on days you miss.",
      "data_point": "180+ min deep work on Mon, Tue, Wed, Thu",
      "icon": "fire"
    },
    {
      "type": "warning",
      "title": "Interruptions are costing you 40 minutes a day",
      "body": "11 of your 47 entries were flagged as interrupted. Interrupted sessions averaged 31 minutes vs 68 minutes for uninterrupted ones — you're losing roughly half the session value each time. Most interruptions happen between 2pm and 4pm.",
      "data_point": "11 interrupted sessions, avg 31min vs 68min uninterrupted",
      "icon": "warning"
    },
    {
      "type": "recommendation",
      "title": "Block 2–4pm as a no-Slack window",
      "body": "Your interruption data clusters in the early afternoon, which is also your lowest-energy window. Setting a Slack status and turning off notifications from 2–4pm would convert those shallow sessions into recoverable focus time.",
      "data_point": "8 of 11 interruptions occurred between 2pm–4pm",
      "icon": "trend-up"
    }
  ],
  "patterns": [
    {
      "name": "Morning front-loading",
      "description": "You consistently log your highest-value work in the first 3 hours of the workday",
      "frequency": "4 of 5 weekdays"
    },
    {
      "name": "Friday light days",
      "description": "Friday averages 2.1h of logged work vs 7.3h Mon–Thu average",
      "frequency": "3 of last 4 Fridays"
    }
  ],
  "recommendations": [
    {
      "title": "Protect 9–12am daily",
      "action": "Block 9am–12pm as 'Focus time' in your calendar with no meetings",
      "impact": "Based on your data, this window has 4.7x more productive output than afternoons"
    }
  ],
  "goal_performance": {
    "goal-uuid-deep-work": {
      "met": true,
      "actual_min": 980,
      "target_min": 900,
      "streak_change": 1
    },
    "goal-uuid-meetings": {
      "met": false,
      "actual_min": 540,
      "target_min": 480,
      "streak_change": 0
    }
  }
}
```

### 3.10 Chat Interface Implementation

```typescript
// app/api/ai/chat/route.ts
import { streamText } from "ai";
import { anthropic } from "@ai-sdk/anthropic";

export async function POST(req: Request) {
  const { messages, userId } = await req.json();

  // Fetch user's stats for context injection
  const stats = await getUserWeekStats(userId);
  const goals = await getUserGoals(userId);
  const systemPrompt = buildChatSystemPrompt(stats, goals);

  const result = await streamText({
    model: anthropic("claude-sonnet-4-6"),
    system: systemPrompt,
    messages,
    maxTokens: 512,
    temperature: 0.7,
  });

  return result.toDataStreamResponse();
}
```

### 3.11 Suggested Questions (Context-Aware)

The chat UI shows 3 clickable suggestion chips that change based on context:

```typescript
// lib/ai/suggestions.ts
export function getContextualSuggestions(
  hour: number,
  dayOfWeek: number,
  stats: WeekStats
): string[] {
  const isMonday   = dayOfWeek === 1;
  const isFriday   = dayOfWeek === 5;
  const isMorning  = hour >= 6 && hour < 12;
  const isAfternoon = hour >= 12 && hour < 17;
  const goalAtRisk  = stats.deep_work_min < stats.deep_work_target * 0.5;

  if (isMonday && isMorning) return [
    "How did last week go?",
    "What should I focus on this week?",
    "Am I on track with my goals?"
  ];
  if (isFriday && isAfternoon) return [
    "Summarise my week",
    "Did I hit my deep work goal?",
    "What was my most productive day?"
  ];
  if (goalAtRisk) return [
    "I'm behind on my deep work goal — help",
    "What's pulling me away from focused work?",
    "How can I recover this week?"
  ];
  return [
    "What patterns do you see this week?",
    "When am I most productive?",
    "What should I change about my schedule?"
  ];
}
```

---

## 4. Shared Agent Utilities

### 4.1 Rate Limiting & Cost Control

```typescript
// lib/ai/ratelimit.ts

// Extraction + classification: max 100 calls/user/day (free), 500 (pro)
// Weekly report: max 1 call/user/week — enforced by checking weekly_reports table
// Chat: max 50 messages/user/day (free), 200 (pro)

export async function checkAIRateLimit(userId: string, operation: "extract" | "classify" | "chat"): Promise<boolean> {
  const limits = {
    free: { extract: 100, classify: 100, chat: 50 },
    pro:  { extract: 500, classify: 500, chat: 200 },
  };
  // Check count in DB for today, compare against plan limit
  // Returns false if over limit
}
```

### 4.2 Retry Logic

```typescript
// lib/ai/utils.ts
export async function withRetry<T>(
  fn: () => Promise<T>,
  maxAttempts = 3,
  delayMs = 500
): Promise<T> {
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (err) {
      if (attempt === maxAttempts) throw err;
      await new Promise(r => setTimeout(r, delayMs * attempt));
    }
  }
  throw new Error("Max retries exceeded");
}

// Usage:
const result = await withRetry(() => extractFromText(input));
```

### 4.3 Processing Status Flow

```typescript
// Managed in log_entries.processing_status
type ProcessingStatus = "pending" | "processing" | "done" | "failed";

// On INSERT: status = "pending"
// On agent call start: status = "processing"
// On success: status = "done" + all fields populated
// On 3x retry failure: status = "failed" + user notified via toast
// Failed entries can be manually re-triggered from the UI
```
