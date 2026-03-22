# background_jobs.md

---

## 1. Overview

TimeAudit has two categories of background work:

| Category | Mechanism | Trigger |
|---|---|---|
| **Async AI processing** | In-request async (fire-and-update) | Every log entry submit |
| **Scheduled jobs** | Vercel Cron → Next.js API route | Time-based (nightly, weekly) |

There is no separate job queue infrastructure (no Redis, no BullMQ) in v1. Processing state is managed entirely in the `log_entries.processing_status` column. This keeps the architecture simple while supporting retry logic, dead-letter handling, and observability.

---

## 2. AI Processing Pipeline

### 2.1 Processing Status State Machine

Every `log_entry` row moves through the following states:

```
           ┌──────────┐
  INSERT → │ pending  │
           └────┬─────┘
                │  API route begins processing
                ▼
           ┌──────────────┐
           │  processing  │
           └──────┬───────┘
                  │
         ┌────────┴─────────┐
         │                  │
         ▼                  ▼
    ┌─────────┐        ┌─────────┐
    │  done   │        │ failed  │
    └─────────┘        └────┬────┘
                            │  manual retry or
                            │  background re-process
                            ▼
                       ┌──────────┐
                       │ pending  │ (reset for retry)
                       └──────────┘
```

### 2.2 Entry Processing Flow

```typescript
// app/api/entries/route.ts — POST handler

export async function POST(req: Request) {
  // 1. Validate + auth check
  const { raw_text, logged_at } = EntryInputSchema.parse(await req.json());

  // 2. INSERT with status: "pending" — returns immediately to client
  const { data: entry } = await supabase
    .from("log_entries")
    .insert({ user_id, raw_text, logged_at, processing_status: "pending" })
    .select()
    .single();

  // 3. Return the pending entry to the client (optimistic UI can show it)
  // Client does NOT wait for AI processing

  // 4. Kick off AI pipeline asynchronously (non-blocking)
  processEntryAsync(entry.id, raw_text, user_id).catch((err) => {
    console.error("[pipeline] Unhandled error for entry", entry.id, err);
  });

  return NextResponse.json(entry, { status: 201 });
}
```

### 2.3 `processEntryAsync` — Full Pipeline

```typescript
// lib/ai/pipeline.ts

export async function processEntryAsync(
  entryId:  string,
  rawText:  string,
  userId:   string
): Promise<void> {

  // ── STEP 1: Mark as processing ──────────────────────────────
  await supabase
    .from("log_entries")
    .update({ processing_status: "processing" })
    .eq("id", entryId);

  try {
    // ── STEP 2: Extraction agent ─────────────────────────────
    const extraction = await withRetry(
      () => extractFromText({ raw_text: rawText, user_timezone: userTimezone }),
      3,  // max attempts
      500 // base delay ms
    );

    // Take the first (primary) activity — multi-activity support in v2
    const primaryActivity = extraction.activities[0];

    // ── STEP 3: Classification agent ─────────────────────────
    const classification = await withRetry(
      () => classifyActivity({
        activity_name: primaryActivity.activity_name,
        raw_text:      rawText,
        user_id:       userId,
      }),
      3,
      500
    );

    // ── STEP 4: Fetch category_id from slug ───────────────────
    const { data: category } = await supabase
      .from("categories")
      .select("id, name")
      .eq("user_id", userId)
      .eq("slug", classification.category_slug)
      .single();

    // ── STEP 5: UPDATE entry with all parsed fields ───────────
    await supabase
      .from("log_entries")
      .update({
        processing_status: "done",
        activity_name:     primaryActivity.activity_name,
        duration_min:      primaryActivity.duration_min ?? extraction.raw_duration_min,
        energy_level:      primaryActivity.energy_level,
        interrupted:       primaryActivity.interrupted,
        parsed_data:       extraction,
        category:          category?.name ?? classification.category,
        category_id:       category?.id ?? null,
        ai_confidence:     classification.confidence,
        ai_reasoning:      classification.reasoning,
      })
      .eq("id", entryId);

    // ── STEP 6: Supabase Realtime fires automatically ─────────
    // The UPDATE triggers the client's subscription channel
    // Dashboard updates without any additional code

  } catch (err) {
    // ── FAILURE: Mark as failed, log error ────────────────────
    console.error("[pipeline] Processing failed for entry", entryId, err);

    await supabase
      .from("log_entries")
      .update({
        processing_status: "failed",
        parsed_data: { error: String(err), failed_at: new Date().toISOString() },
      })
      .eq("id", entryId);

    // Realtime fires the UPDATE — client shows error state on EntryCard
  }
}
```

### 2.4 Retry Logic

```typescript
// lib/ai/utils.ts

export async function withRetry<T>(
  fn:          () => Promise<T>,
  maxAttempts: number = 3,
  baseDelayMs: number = 500
): Promise<T> {
  let lastError: Error;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err as Error;

      const isRateLimit = (err as any)?.status === 429;
      const isRetryable = isRateLimit || (err as any)?.status >= 500;

      if (!isRetryable || attempt === maxAttempts) {
        throw err;
      }

      // Exponential backoff: 500ms, 1000ms, 2000ms
      const delay = baseDelayMs * Math.pow(2, attempt - 1);
      console.warn(`[retry] Attempt ${attempt} failed. Retrying in ${delay}ms...`);
      await new Promise(r => setTimeout(r, delay));
    }
  }

  throw lastError!;
}
```

### 2.5 Failed Entry Recovery

Failed entries are surfaced in the UI with a "Retry" button on the EntryCard.
A background sweep also re-processes failed entries:

```typescript
// app/api/webhooks/cron/route.ts — runs alongside the nightly report job

async function reprocessFailedEntries(): Promise<void> {
  // Find entries that failed in the last 24h and haven't been retried
  const { data: failedEntries } = await supabaseAdmin
    .from("log_entries")
    .select("id, raw_text, user_id")
    .eq("processing_status", "failed")
    .gte("created_at", new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString())
    .limit(50);

  if (!failedEntries?.length) return;

  // Reset to pending and re-trigger pipeline
  for (const entry of failedEntries) {
    await supabaseAdmin
      .from("log_entries")
      .update({ processing_status: "pending" })
      .eq("id", entry.id);

    processEntryAsync(entry.id, entry.raw_text, entry.user_id).catch(console.error);
  }

  console.log(`[cron] Reprocessing ${failedEntries.length} failed entries`);
}
```

---

## 3. Scheduled Jobs

### 3.1 Cron Schedule

```json
// vercel.json
{
  "crons": [
    {
      "path": "/api/webhooks/cron",
      "schedule": "0 20 * * 0"
    }
  ]
}
```

**Schedule:** Every Sunday at 20:00 UTC
**What it does:**
1. Generates weekly insight reports for all eligible Pro/Teams users
2. Sends weekly digest emails via Resend
3. Updates goal streaks for all users
4. Re-processes any failed entries from the past 24h
5. Purges expired chat message history (free plan: 30 days)

---

### 3.2 Cron Route Handler

```typescript
// app/api/webhooks/cron/route.ts

export async function POST(req: Request) {
  // ── Auth: verify CRON_SECRET ──────────────────────────────────
  const authHeader = req.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const startTime = Date.now();
  const results = {
    reports:  { processed: 0, failed: 0, skipped: 0 },
    streaks:  { updated: 0 },
    retries:  { reprocessed: 0 },
    purge:    { deleted: 0 },
  };

  // Run all jobs concurrently where safe
  await Promise.allSettled([
    generateWeeklyReports(results.reports),
    updateGoalStreaks(results.streaks),
    reprocessFailedEntries().then(n => { results.retries.reprocessed = n; }),
    purgeExpiredChatMessages().then(n => { results.purge.deleted = n; }),
  ]);

  console.log("[cron] Completed in", Date.now() - startTime, "ms", results);

  return NextResponse.json({
    ...results,
    duration_ms: Date.now() - startTime,
  });
}
```

---

## 4. Weekly Report Generation Job

### 4.1 Eligibility Check

A user is eligible for a weekly report if ALL of the following are true:

```typescript
async function getEligibleUsers(): Promise<Profile[]> {
  const weekStart = getWeekStart(); // Monday of current week

  // Users who:
  // 1. Are on Pro or Teams plan
  // 2. Have NOT already received a report for this week
  // 3. Have at least 3 log entries in the past 7 days
  // 4. Have weekly_digest enabled (default: true)

  const { data } = await supabaseAdmin.rpc("get_eligible_report_users", {
    p_week_start: weekStart,
    p_min_entries: 3,
  });

  return data ?? [];
}
```

**SQL function (`supabase/migrations/`):**
```sql
CREATE OR REPLACE FUNCTION get_eligible_report_users(
  p_week_start DATE,
  p_min_entries INTEGER DEFAULT 3
)
RETURNS TABLE(user_id UUID, email TEXT, timezone TEXT)
AS $$
  SELECT p.id, p.email, p.timezone
  FROM profiles p
  WHERE
    p.plan IN ('pro', 'teams')
    AND NOT EXISTS (
      SELECT 1 FROM weekly_reports wr
      WHERE wr.user_id = p.id
      AND wr.week_start = p_week_start
    )
    AND (
      SELECT COUNT(*) FROM log_entries le
      WHERE le.user_id = p.id
      AND le.logged_at >= p_week_start
      AND le.processing_status = 'done'
    ) >= p_min_entries
$$ LANGUAGE SQL STABLE;
```

### 4.2 Report Generation Flow

```typescript
// lib/jobs/generateWeeklyReports.ts

async function generateWeeklyReports(results: ReportResults): Promise<void> {
  const users = await getEligibleUsers();

  // Process in batches of 10 (avoid overwhelming Claude API)
  const BATCH_SIZE = 10;

  for (let i = 0; i < users.length; i += BATCH_SIZE) {
    const batch = users.slice(i, i + BATCH_SIZE);

    await Promise.allSettled(
      batch.map(user => generateReportForUser(user, results))
    );

    // Brief pause between batches to respect rate limits
    if (i + BATCH_SIZE < users.length) {
      await new Promise(r => setTimeout(r, 2000));
    }
  }
}

async function generateReportForUser(
  user:    EligibleUser,
  results: ReportResults
): Promise<void> {
  try {
    // ── 1. Fetch week data ────────────────────────────────────
    const [entries, stats, goals, prevReport] = await Promise.all([
      fetchWeekEntries(user.user_id),
      computeWeekStats(user.user_id, user.timezone),
      fetchActiveGoals(user.user_id),
      fetchPreviousReport(user.user_id),
    ]);

    // ── 2. Call Insight Agent (Claude Opus) ───────────────────
    const report = await withRetry(
      () => generateInsightReport({
        user_id:         user.user_id,
        week_start:      getWeekStart(),
        week_end:        getWeekEnd(),
        stats,
        entries,
        goals,
        previous_report: prevReport,
        user_profile:    user,
      }),
      2,    // max 2 attempts for expensive Opus calls
      3000  // 3s delay between retries
    );

    // ── 3. Update goal streaks based on report ────────────────
    await updateStreaksFromReport(user.user_id, report.goal_performance);

    // ── 4. INSERT into weekly_reports ────────────────────────
    const { data: savedReport } = await supabaseAdmin
      .from("weekly_reports")
      .insert({
        user_id:          user.user_id,
        week_start:       getWeekStart(),
        week_end:         getWeekEnd(),
        stats,
        insights:         report.insights,
        patterns:         report.patterns,
        recommendations:  report.recommendations,
        goal_performance: report.goal_performance,
        raw_ai_output:    JSON.stringify(report),
        email_sent:       false,
      })
      .select()
      .single();

    // ── 5. Send email via Resend ──────────────────────────────
    await sendWeeklyReportEmail(user, savedReport!);

    await supabaseAdmin
      .from("weekly_reports")
      .update({ email_sent: true, email_sent_at: new Date().toISOString() })
      .eq("id", savedReport!.id);

    results.processed++;
    console.log(`[report] Generated for user ${user.user_id}`);

  } catch (err) {
    results.failed++;
    console.error(`[report] Failed for user ${user.user_id}:`, err);
  }
}
```

---

## 5. Goal Streak Update Job

Runs nightly as part of the cron job. For each active goal, checks whether yesterday's logged entries met the goal target. Updates `streak_days` and `best_streak` accordingly.

```typescript
// lib/jobs/updateGoalStreaks.ts

async function updateGoalStreaks(results: StreakResults): Promise<void> {
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const dateStr = yesterday.toISOString().split("T")[0];

  // Fetch all active daily goals across all users
  const { data: goals } = await supabaseAdmin
    .from("goals")
    .select("id, user_id, category_slug, target_min, direction")
    .eq("is_active", true)
    .eq("period", "daily");

  for (const goal of goals ?? []) {
    // Sum minutes for this category on yesterday
    const { data } = await supabaseAdmin
      .from("log_entries")
      .select("duration_min")
      .eq("user_id", goal.user_id)
      .eq("category", goal.category_slug) // denormalized field
      .gte("logged_at", `${dateStr}T00:00:00Z`)
      .lt("logged_at",  `${dateStr}T23:59:59Z`)
      .eq("processing_status", "done");

    const totalMin = (data ?? []).reduce((sum, e) => sum + (e.duration_min ?? 0), 0);

    const met = goal.direction === "at_least"
      ? totalMin >= goal.target_min
      : totalMin <= goal.target_min;

    if (met) {
      // Increment streak, update best_streak if exceeded
      await supabaseAdmin.rpc("increment_goal_streak", { p_goal_id: goal.id, p_date: dateStr });
    } else {
      // Reset streak to 0
      await supabaseAdmin
        .from("goals")
        .update({ streak_days: 0 })
        .eq("id", goal.id);
    }
  }

  results.updated = goals?.length ?? 0;
}
```

```sql
-- SQL function for atomic streak increment
CREATE OR REPLACE FUNCTION increment_goal_streak(
  p_goal_id UUID,
  p_date    DATE
)
RETURNS VOID AS $$
  UPDATE goals
  SET
    streak_days  = streak_days + 1,
    best_streak  = GREATEST(best_streak, streak_days + 1),
    last_met_at  = p_date
  WHERE id = p_goal_id;
$$ LANGUAGE SQL;
```

---

## 6. Email Delivery Job

### 6.1 Weekly Report Email

```typescript
// lib/jobs/sendWeeklyReportEmail.ts
import { Resend } from "resend";
import { WeeklyReportEmail } from "@/emails/WeeklyReport";

const resend = new Resend(process.env.RESEND_API_KEY);

export async function sendWeeklyReportEmail(
  user:   EligibleUser,
  report: WeeklyReport
): Promise<void> {
  const topInsight = report.insights.find(i => i.type === "pattern" || i.type === "win");

  await resend.emails.send({
    from:    "Tempo from TimeAudit <tempo@timeaudit.app>",
    to:      user.email,
    subject: `Your week: Focus score ${report.stats.focus_score} · ${formatHours(report.stats.total_minutes)} logged`,
    react:   WeeklyReportEmail({
      userName:       user.full_name ?? user.email,
      weekRange:      `${formatDate(report.week_start)} – ${formatDate(report.week_end)}`,
      stats:          report.stats,
      insights:       report.insights,
      topInsight,
      recommendations: report.recommendations,
      reportUrl:      `${process.env.NEXT_PUBLIC_APP_URL}/dashboard/reports/${report.id}`,
    }),
  });
}
```

### 6.2 Email Template Structure (`emails/WeeklyReport.tsx`)

```tsx
// React Email template
// Sections (top to bottom):
// 1. Header: TimeAudit logo + "Your weekly report" + week range
// 2. Focus score hero: large number, colour-coded (red/amber/teal)
// 3. Stats row: total hours | deep work | meetings | interruptions
// 4. Top insight (most important one, highlighted)
// 5. All insights (3–5 InsightCard items)
// 6. Goal performance table: goal name | target | actual | met/missed
// 7. CTA button: "View full report →" (links to /dashboard/reports/:id)
// 8. Footer: unsubscribe | settings | "You're on the Pro plan"
//
// Design: dark background (#06080D), white text, accent blue (#8BACFF)
// Matches app design tokens — same colour system
// Tested in: Gmail, Outlook, Apple Mail
```

### 6.3 Email Types

| Email | Trigger | Template |
|---|---|---|
| Welcome email | User signs up | `WelcomeEmail.tsx` |
| Weekly report | Sunday 20:00 UTC cron | `WeeklyReport.tsx` |
| Goal milestone | Streak hits 7 / 30 days | `MilestoneEmail.tsx` (v2) |
| Plan upgraded | Stripe `subscription.created` | `UpgradeEmail.tsx` |
| Plan cancelled | Stripe `subscription.deleted` | `CancellationEmail.tsx` |

---

## 7. Data Purge Job

Runs as part of the Sunday cron. Enforces data retention limits per plan.

```typescript
// lib/jobs/purgeExpiredData.ts

async function purgeExpiredChatMessages(): Promise<number> {
  const FREE_RETENTION_DAYS = 30;

  // Delete chat messages older than 30 days for free plan users
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - FREE_RETENTION_DAYS);

  const { count } = await supabaseAdmin
    .from("chat_messages")
    .delete({ count: "exact" })
    .lt("created_at", cutoffDate.toISOString())
    .in(
      "user_id",
      supabaseAdmin
        .from("profiles")
        .select("id")
        .eq("plan", "free")
    );

  console.log(`[purge] Deleted ${count} chat messages from free users`);
  return count ?? 0;
}
```

**Data retention policy:**

| Data type | Free plan | Pro plan | Teams plan |
|---|---|---|---|
| Log entries | 30 days | Unlimited | Unlimited |
| Weekly reports | Last 4 | Unlimited | Unlimited |
| Chat messages | 30 days | Unlimited | Unlimited |
| Corrections | 90 days | Unlimited | Unlimited |

---

## 8. Monitoring & Observability

### 8.1 Cron Job Logging

Every cron run logs a structured summary to Vercel's built-in log drain:

```typescript
console.log("[cron] Weekly job completed", {
  timestamp:         new Date().toISOString(),
  duration_ms:       1234,
  reports_processed: 142,
  reports_failed:    2,
  streaks_updated:   891,
  entries_retried:   8,
  messages_purged:   3241,
});
```

### 8.2 Processing Status Dashboard (Admin)

An internal endpoint (protected by `ADMIN_SECRET`) returns a health snapshot:

```
GET /api/admin/health

Response:
{
  "pending_entries":    3,
  "processing_entries": 1,
  "failed_entries_24h": 7,
  "last_cron_run":      "2025-03-16T20:01:14Z",
  "last_cron_duration": 34210,
  "reports_this_week":  142
}
```

### 8.3 Alerting

Failed entries are monitored via a simple threshold check. If `failed_entries_24h > 50`, an alert email is sent to the admin address via Resend. This is implemented as a check at the end of the cron job:

```typescript
if (results.reports.failed > 10) {
  await resend.emails.send({
    from: "alerts@timeaudit.app",
    to:   process.env.ADMIN_EMAIL!,
    subject: `[ALERT] ${results.reports.failed} report generation failures`,
    text: JSON.stringify(results, null, 2),
  });
}
```
