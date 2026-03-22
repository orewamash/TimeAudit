# api_spec.md

---

## 1. Overview

All API routes live under `app/api/` using Next.js 15 App Router route handlers.

### 1.1 Global Conventions

| Convention | Detail |
|---|---|
| Base URL | `/api` |
| Auth method | Supabase JWT via httpOnly cookie (SSR client) |
| Content-Type | `application/json` on all requests and responses |
| Validation | Zod on every request body before any DB or AI call |
| Error format | `{ error: string, code: string }` |
| Success format | `{ data: T }` or `{ data: T, meta: PaginationMeta }` |
| Timestamps | ISO 8601 with timezone (`2025-03-17T10:30:00+05:30`) |
| IDs | UUID v4 strings |

### 1.2 Authentication Guard

Every protected route runs this check first:

```typescript
import { createServerClient } from "@/lib/supabase/server";

export async function requireAuth() {
  const supabase = createServerClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) {
    return {
      user: null,
      response: NextResponse.json(
        { error: "Unauthorized", code: "AUTH_REQUIRED" },
        { status: 401 }
      )
    };
  }
  return { user, response: null };
}
```

### 1.3 Standard Error Codes

| HTTP Status | Code | Meaning |
|---|---|---|
| 400 | `VALIDATION_ERROR` | Request body failed Zod validation |
| 401 | `AUTH_REQUIRED` | No valid session |
| 403 | `FORBIDDEN` | Authenticated but plan limit or permission block |
| 404 | `NOT_FOUND` | Resource doesn't exist or belongs to another user |
| 429 | `RATE_LIMITED` | AI call rate limit exceeded for current plan |
| 500 | `INTERNAL_ERROR` | Unexpected server error |
| 503 | `AI_UNAVAILABLE` | Claude API unreachable after retries |

### 1.4 Pagination Meta Shape

```typescript
interface PaginationMeta {
  total:    number;
  page:     number;
  per_page: number;
  has_more: boolean;
}
```

---

## 2. Entries API

### `POST /api/entries`

Creates a new log entry and triggers the AI extraction + classification pipeline asynchronously.

**Auth:** Required

**Request body:**
```typescript
{
  raw_text:   string;   // min 3 chars, max 2000 chars
  logged_at?: string;   // ISO timestamp — defaults to NOW() if omitted
}
```

**Zod schema:**
```typescript
const CreateEntrySchema = z.object({
  raw_text:  z.string().min(3).max(2000),
  logged_at: z.string().datetime().optional(),
});
```

**Response `201`:**
```json
{
  "data": {
    "id":                "a1b2c3d4-...",
    "raw_text":          "Spent 2h on the auth module, lots of slack interruptions",
    "activity_name":     null,
    "category":          null,
    "duration_min":      null,
    "energy_level":      null,
    "interrupted":       false,
    "ai_confidence":     null,
    "processing_status": "pending",
    "logged_at":         "2025-03-17T10:30:00+05:30",
    "created_at":        "2025-03-17T10:31:00+05:30"
  }
}
```

> Entry is returned immediately with `processing_status: "pending"`. The AI pipeline runs async. Supabase Realtime notifies the client when `processing_status` becomes `"done"` and all AI fields are populated.

**Errors:**
```json
{ "error": "raw_text must be at least 3 characters", "code": "VALIDATION_ERROR" }
{ "error": "Daily entry limit reached on Free plan. Upgrade to Pro.", "code": "FORBIDDEN" }
```

---

### `GET /api/entries`

Returns paginated log entries for the authenticated user.

**Auth:** Required

**Query params:**

| Param | Type | Default | Description |
|---|---|---|---|
| `page` | number | 1 | Page number |
| `per_page` | number | 20 | Max 100 |
| `from` | ISO date | Monday of current week | Filter start date |
| `to` | ISO date | now | Filter end date |
| `category` | string | — | Filter by category slug |
| `energy` | string | — | `high` \| `medium` \| `low` |
| `status` | string | `done` | Filter by `processing_status` |

**Response `200`:**
```json
{
  "data": [
    {
      "id":                "a1b2c3d4-...",
      "raw_text":          "Spent 2h on auth module",
      "activity_name":     "auth module development",
      "category":          "Deep work",
      "category_id":       "cat-uuid-...",
      "duration_min":      120,
      "energy_level":      "medium",
      "interrupted":       true,
      "ai_confidence":     0.91,
      "user_corrected":    false,
      "processing_status": "done",
      "logged_at":         "2025-03-17T10:30:00+05:30",
      "created_at":        "2025-03-17T10:31:02+05:30"
    }
  ],
  "meta": {
    "total": 147,
    "page": 1,
    "per_page": 20,
    "has_more": true
  }
}
```

---

### `PATCH /api/entries/:id`

Updates an entry. Primary use case is user correction of AI classification.

**Auth:** Required

**Request body (all fields optional):**
```typescript
{
  category?:      string;                    // corrected display name
  category_slug?: string;                    // corrected slug
  duration_min?:  number;                    // manual correction (1–1440)
  energy_level?:  "high" | "medium" | "low";
  logged_at?:     string;                    // ISO timestamp correction
}
```

**Side effects on category correction:**
1. Sets `log_entries.user_corrected = true`
2. Inserts a row into `corrections` with `wrong_category` + `correct_category`
3. Future classification calls for this user will use this as a few-shot example

**Response `200`:**
```json
{
  "data": {
    "id":             "a1b2c3d4-...",
    "category":       "Deep work",
    "category_slug":  "deep_work",
    "user_corrected": true,
    "updated_at":     "2025-03-17T11:00:00+05:30"
  }
}
```

**Errors:**
```json
{ "error": "Entry not found", "code": "NOT_FOUND" }
```

---

### `DELETE /api/entries/:id`

Soft-deletes an entry by setting `processing_status = "deleted"`.

**Auth:** Required

**Response `200`:**
```json
{ "data": { "id": "a1b2c3d4-...", "deleted": true } }
```

---

## 3. AI API

### `POST /api/ai/chat`

Streaming AI chat endpoint powered by Vercel AI SDK. Returns a `ReadableStream` of tokens.

**Auth:** Required

**Request body:**
```typescript
{
  messages: Array<{
    role:    "user" | "assistant";
    content: string;
  }>;
}
```

**Response:** `text/event-stream` — Vercel AI SDK data stream protocol.

```
0:"Here"
0:" is"
0:" your"
0:" summary..."
d:{"finishReason":"stop","usage":{"promptTokens":412,"completionTokens":87}}
```

The `useChat` hook from `ai/react` handles this automatically on the client.

**Rate limits:**
- Free plan: 50 messages/day
- Pro plan: 200 messages/day

**Errors (returned before stream, as JSON):**
```json
{ "error": "Daily chat limit reached. Upgrade to Pro.", "code": "RATE_LIMITED" }
```

---

### `POST /api/ai/report`

Manually triggers a weekly insight report generation. Pro plan only.

**Auth:** Required

**Request body:**
```typescript
{
  week_start: string;  // ISO date e.g. "2025-03-10"
}
```

**Response `202`:**
```json
{
  "data": {
    "report_id": "report-uuid-...",
    "status":    "generating",
    "message":   "Your report will be ready in about 30 seconds."
  }
}
```

**Errors:**
```json
{ "error": "A report for this week already exists.", "code": "VALIDATION_ERROR" }
{ "error": "Report generation available on Pro plan only.", "code": "FORBIDDEN" }
```

---

## 4. Stats API

### `GET /api/stats/summary`

Aggregated stats for the current week or a custom date range. Powers the dashboard stat cards, donut chart, and focus score.

**Auth:** Required

**Query params:**

| Param | Type | Default | Description |
|---|---|---|---|
| `from` | ISO date | Monday of current week | Start of range |
| `to` | ISO date | now | End of range |
| `tz` | string | from user profile | IANA timezone for date grouping |

**Response `200`:**
```json
{
  "data": {
    "period": {
      "from": "2025-03-10",
      "to":   "2025-03-16"
    },
    "total_minutes":     2340,
    "total_entries":     47,
    "active_days":       5,
    "avg_session_min":   49.8,
    "interrupted_count": 11,
    "focus_score":       74,
    "by_category": {
      "deep_work":    { "minutes": 980,  "entries": 18, "pct": 41.9 },
      "meetings":     { "minutes": 540,  "entries": 12, "pct": 23.1 },
      "admin":        { "minutes": 320,  "entries": 9,  "pct": 13.7 },
      "shallow_work": { "minutes": 280,  "entries": 6,  "pct": 12.0 },
      "learning":     { "minutes": 220,  "entries": 2,  "pct": 9.4  }
    },
    "by_energy": {
      "high":   { "minutes": 860,  "pct": 36.8 },
      "medium": { "minutes": 1100, "pct": 47.0 },
      "low":    { "minutes": 380,  "pct": 16.2 }
    },
    "prev_period_delta": {
      "total_minutes":  "+320",
      "deep_work_min":  "+140",
      "focus_score":    "+6"
    }
  }
}
```

---

### `GET /api/stats/heatmap`

Daily activity totals for the 28-day heatmap calendar component.

**Auth:** Required

**Query params:**

| Param | Type | Default | Description |
|---|---|---|---|
| `days` | number | 28 | Days to return (max 365) |
| `tz` | string | from profile | IANA timezone |

**Response `200`:**
```json
{
  "data": [
    {
      "date":          "2025-03-17",
      "total_min":     387,
      "entries":       8,
      "top_category":  "deep_work",
      "intensity":     3
    }
  ]
}
```

> `intensity` scale: 0 = no activity, 1 = <60min, 2 = 60–180min, 3 = 180–300min, 4 = 300min+

---

### `GET /api/stats/energy-timeline`

Hour-of-day energy aggregation for the EnergyTimeline chart.

**Auth:** Required

**Query params:** `days` (default 30)

**Response `200`:**
```json
{
  "data": [
    { "hour": 9,  "avg_energy_score": 2.8, "entries": 34 },
    { "hour": 10, "avg_energy_score": 2.9, "entries": 41 },
    { "hour": 14, "avg_energy_score": 1.7, "entries": 28 }
  ]
}
```

> `avg_energy_score`: high=3, medium=2, low=1. Averaged across all entries in that hour slot over the specified period.

---

## 5. Reports API

### `GET /api/reports`

Paginated list of all generated weekly reports.

**Auth:** Required

**Query params:** `page`, `per_page` (default 10)

**Response `200`:**
```json
{
  "data": [
    {
      "id":          "report-uuid-...",
      "week_start":  "2025-03-10",
      "week_end":    "2025-03-16",
      "focus_score": 74,
      "summary":     "Your most productive week in a month...",
      "email_sent":  true,
      "created_at":  "2025-03-16T20:00:00Z"
    }
  ],
  "meta": { "total": 12, "page": 1, "per_page": 10, "has_more": true }
}
```

---

### `GET /api/reports/:id`

Single report with full insights, patterns, recommendations, and goal performance.

**Auth:** Required

**Response `200`:**
```json
{
  "data": {
    "id":               "report-uuid-...",
    "week_start":       "2025-03-10",
    "week_end":         "2025-03-16",
    "stats":            { "...full stats object" },
    "insights":         [ { "type": "pattern", "title": "...", "body": "..." } ],
    "patterns":         [ { "name": "...", "description": "...", "frequency": "..." } ],
    "recommendations":  [ { "title": "...", "action": "...", "impact": "..." } ],
    "goal_performance": { "goal-uuid": { "met": true, "actual_min": 980, "target_min": 900 } },
    "created_at":       "2025-03-16T20:00:00Z"
  }
}
```

**Errors:**
```json
{ "error": "Report not found", "code": "NOT_FOUND" }
```

---

## 6. Goals API

### `GET /api/goals`

All active goals with current period progress.

**Auth:** Required

**Response `200`:**
```json
{
  "data": [
    {
      "id":                   "goal-uuid-...",
      "title":                "3h deep work daily",
      "category_slug":        "deep_work",
      "target_min":           180,
      "period":               "daily",
      "direction":            "at_least",
      "current_progress_min": 140,
      "pct_complete":         77.8,
      "met_today":            false,
      "streak_days":          4,
      "best_streak":          12,
      "is_active":            true
    }
  ]
}
```

---

### `POST /api/goals`

Creates a new goal.

**Auth:** Required

**Request body:**
```typescript
{
  title:         string;                    // max 100 chars
  category_slug: string;                    // must exist in user's categories
  target_min:    number;                    // 1–1440
  period:        "daily" | "weekly";
  direction:     "at_least" | "at_most";
}
```

**Response `201`:** New goal object (same shape as GET item).

**Errors:**
```json
{ "error": "Category 'deep_work' not found in your categories", "code": "VALIDATION_ERROR" }
{ "error": "Free plan limited to 3 active goals. Upgrade to Pro.", "code": "FORBIDDEN" }
```

---

### `PATCH /api/goals/:id`

Updates goal fields or toggles active status.

**Auth:** Required

**Request body (all optional):**
```typescript
{
  title?:      string;
  target_min?: number;
  is_active?:  boolean;
}
```

**Response `200`:** Updated goal object.

---

### `DELETE /api/goals/:id`

Permanently deletes a goal and its streak history.

**Auth:** Required

**Response `200`:**
```json
{ "data": { "id": "goal-uuid-...", "deleted": true } }
```

---

## 7. User & Settings API

### `GET /api/user/profile`

Returns the authenticated user's full profile.

**Auth:** Required

**Response `200`:**
```json
{
  "data": {
    "id":                 "d4e5f6a7-...",
    "email":              "arjun@example.com",
    "full_name":          "Arjun Sharma",
    "avatar_url":         null,
    "plan":               "pro",
    "timezone":           "Asia/Kolkata",
    "work_start_hour":    9,
    "work_end_hour":      19,
    "onboarded":          true,
    "weekly_digest_day":  0,
    "weekly_digest_time": "20:00:00"
  }
}
```

---

### `PATCH /api/user/profile`

Updates profile and preferences.

**Auth:** Required

**Request body (all optional):**
```typescript
{
  full_name?:           string;
  timezone?:            string;    // IANA timezone e.g. "Asia/Kolkata"
  work_start_hour?:     number;    // 0–23
  work_end_hour?:       number;    // 0–23
  weekly_digest_day?:   number;    // 0 (Sun) – 6 (Sat)
  weekly_digest_time?:  string;    // "HH:MM:SS"
}
```

**Response `200`:** Updated profile object.

---

### `GET /api/user/categories`

All categories for the authenticated user, ordered by `sort_order`.

**Auth:** Required

**Response `200`:**
```json
{
  "data": [
    {
      "id":          "cat-uuid-...",
      "name":        "Deep work",
      "slug":        "deep_work",
      "color":       "#8BACFF",
      "description": "Focused, cognitively demanding work requiring full concentration",
      "is_default":  true,
      "sort_order":  1
    }
  ]
}
```

---

### `POST /api/user/categories`

Creates a custom category.

**Auth:** Required

**Request body:**
```typescript
{
  name:         string;   // max 50 chars
  color:        string;   // hex "#RRGGBB"
  description?: string;   // max 200 chars — injected into AI classification prompt
}
```

**Response `201`:** New category object.

**Errors:**
```json
{ "error": "Free plan limited to 3 custom categories.", "code": "FORBIDDEN" }
{ "error": "A category with this name already exists.", "code": "VALIDATION_ERROR" }
```

---

### `PATCH /api/user/categories/:id`

Updates a category's name, colour, or description. Slug cannot be changed.

**Auth:** Required

**Response `200`:** Updated category object.

---

### `DELETE /api/user/categories/:id`

Deletes a custom category. Default categories cannot be deleted.

**Auth:** Required

**Errors:**
```json
{ "error": "Default categories cannot be deleted.", "code": "FORBIDDEN" }
{ "error": "47 entries use this category. Reassign them first.", "code": "VALIDATION_ERROR" }
```

---

## 8. Onboarding API

### `POST /api/onboarding/complete`

Called at the end of the onboarding wizard. Seeds defaults and marks user as onboarded.

**Auth:** Required

**Request body:**
```typescript
{
  timezone:        string;   // IANA timezone
  work_start_hour: number;   // 0–23
  work_end_hour:   number;   // 0–23
  deep_work_goal:  number;   // target minutes/day e.g. 180
  first_category?: {
    name:        string;
    color:       string;
    description: string;
  };
}
```

**Server-side actions:**
1. Updates profile with timezone + work hours
2. Seeds 5 default categories
3. Creates initial deep work goal
4. Creates optional first custom category
5. Sets `profiles.onboarded = true`

**Response `200`:**
```json
{
  "data": {
    "onboarded":          true,
    "categories_created": 5,
    "goal_created":       true,
    "redirect_to":        "/dashboard"
  }
}
```

---

## 9. Webhooks

### `POST /api/webhooks/stripe`

Handles Stripe subscription lifecycle events. Verifies Stripe signature before any processing.

**Auth:** Stripe-Signature header (not user JWT)

**Handled events:**

| Stripe Event | Action |
|---|---|
| `checkout.session.completed` | Set `plan = 'pro'`, store `stripe_customer_id` + `stripe_sub_id` |
| `customer.subscription.updated` | Update plan based on new price ID |
| `customer.subscription.deleted` | Downgrade to `plan = 'free'` |
| `invoice.payment_failed` | Send payment failure email via Resend |

**Response `200`:**
```json
{ "received": true }
```

**Response `400`:** Signature verification failure.

---

### `POST /api/webhooks/cron`

Triggered by Vercel Cron every Sunday at 20:00 UTC. Generates weekly reports for all eligible users.

**Auth:** `Authorization: Bearer ${CRON_SECRET}` header

**Vercel cron config (`vercel.json`):**
```json
{
  "crons": [
    { "path": "/api/webhooks/cron", "schedule": "0 20 * * 0" }
  ]
}
```

**Processing logic:**
1. Fetch all `profiles` where `plan = 'pro'` or free with digest enabled
2. For each user: check if report for current week already exists — skip if so
3. Call `generateWeeklyReport()` with full week data
4. Insert into `weekly_reports`
5. Send via Resend using `WeeklyReport` React Email template
6. Process in batches of 10 with 500ms delay between batches

**Response `200`:**
```json
{
  "processed":    243,
  "skipped":      12,
  "failed":       1,
  "duration_ms":  48200
}
```
