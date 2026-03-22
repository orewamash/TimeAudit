# database_schema.md

---

## 1. Overview

TimeAudit uses **Supabase (PostgreSQL 15)** as its sole database. The schema is designed around a single authenticated user as the unit of isolation — every table has a `user_id` foreign key referencing `auth.users`, and Row Level Security (RLS) is enabled on every table.

### 1.1 Table Summary

| Table | Purpose | Row estimate (per user/year) |
|---|---|---|
| `profiles` | Extends Supabase auth.users with app data | 1 |
| `log_entries` | Core time log — one row per logged activity | ~1,500–3,000 |
| `categories` | User's custom activity taxonomy | 5–20 |
| `corrections` | AI correction history used as few-shot examples | 50–200 |
| `weekly_reports` | Generated weekly insight reports | ~52 |
| `goals` | User-defined time goals | 3–10 active |
| `chat_messages` | AI chat history (Pro plan only) | ~500–2,000 |

### 1.2 Schema Diagram (Relationships)

```
auth.users (Supabase managed)
    │
    │ 1:1
    ▼
profiles
    │
    ├──── 1:many ────► log_entries
    │                       │
    │                       ├── references ──► categories (category_id)
    │                       └── triggers ───► corrections (on user correction)
    │
    ├──── 1:many ────► categories
    ├──── 1:many ────► corrections
    ├──── 1:many ────► weekly_reports
    ├──── 1:many ────► goals
    └──── 1:many ────► chat_messages
```

---

## 2. Table Definitions

---

### 2.1 `profiles`

Extends Supabase `auth.users`. Created automatically via a Postgres trigger on user signup.

```sql
CREATE TABLE profiles (
  id                  UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email               TEXT NOT NULL,
  full_name           TEXT,
  avatar_url          TEXT,
  plan                TEXT NOT NULL DEFAULT 'free'
                        CHECK (plan IN ('free', 'pro', 'teams')),
  stripe_customer_id  TEXT UNIQUE,
  stripe_sub_id       TEXT UNIQUE,
  timezone            TEXT NOT NULL DEFAULT 'UTC',
  work_start_hour     SMALLINT NOT NULL DEFAULT 9
                        CHECK (work_start_hour BETWEEN 0 AND 23),
  work_end_hour       SMALLINT NOT NULL DEFAULT 18
                        CHECK (work_end_hour BETWEEN 0 AND 23),
  onboarded           BOOLEAN NOT NULL DEFAULT FALSE,
  weekly_digest_day   SMALLINT NOT NULL DEFAULT 0        -- 0=Sunday
                        CHECK (weekly_digest_day BETWEEN 0 AND 6),
  weekly_digest_time  TIME NOT NULL DEFAULT '20:00:00',
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

**Column notes:**
- `id` — mirrors `auth.users.id` exactly. No separate auto-increment.
- `plan` — updated by Stripe webhook on subscription events
- `onboarded` — used to redirect new users to `/onboarding` on first login
- `work_start_hour` / `work_end_hour` — used by insight agent to contextualise patterns
- `weekly_digest_day` / `weekly_digest_time` — controls when cron sends the report email

**Trigger — auto-create profile on signup:**
```sql
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, avatar_url)
  VALUES (
    NEW.id,
    NEW.email,
    NEW.raw_user_meta_data->>'full_name',
    NEW.raw_user_meta_data->>'avatar_url'
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
```

**Trigger — auto-update `updated_at`:**
```sql
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
```

---

### 2.2 `log_entries`

The core table. One row per logged activity block. This is where 95% of all reads and writes happen.

```sql
CREATE TABLE log_entries (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  raw_text          TEXT NOT NULL,
  parsed_data       JSONB,                          -- full extraction agent output
  activity_name     TEXT,                           -- extracted activity label
  category          TEXT,                           -- classified category name
  category_id       UUID REFERENCES categories(id) ON DELETE SET NULL,
  duration_min      INTEGER CHECK (duration_min > 0 AND duration_min <= 1440),
  energy_level      TEXT CHECK (energy_level IN ('high', 'medium', 'low')),
  interrupted       BOOLEAN NOT NULL DEFAULT FALSE,
  ai_confidence     FLOAT4 CHECK (ai_confidence >= 0 AND ai_confidence <= 1),
  ai_reasoning      TEXT,                           -- why the AI chose this category
  user_corrected    BOOLEAN NOT NULL DEFAULT FALSE, -- TRUE = used as few-shot example
  processing_status TEXT NOT NULL DEFAULT 'pending'
                      CHECK (processing_status IN ('pending','processing','done','failed')),
  logged_at         TIMESTAMPTZ NOT NULL,           -- when the work happened
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

**Column notes:**
- `raw_text` — never modified after insert. The ground truth.
- `parsed_data` — full JSON blob from extraction agent. Stored for debugging and re-processing.
- `activity_name` — human-readable label extracted by AI, e.g. "auth module development"
- `category` — denormalised string copy of the category name for fast display without joins
- `category_id` — foreign key to `categories` for filtered queries
- `duration_min` — extracted from text or null if not mentioned. Max 1440 (24h).
- `ai_confidence` — 0.0 to 1.0. Values below 0.75 trigger the correction UI.
- `user_corrected` — when TRUE, this entry's (raw_text, category) pair is pulled as a few-shot example for classification
- `processing_status` — used for optimistic UI and retry logic
- `logged_at` — the time the *work happened*, set by the user's local time. May differ from `created_at`.

**Trigger — auto-update `updated_at`:**
```sql
CREATE TRIGGER log_entries_updated_at
  BEFORE UPDATE ON log_entries
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
```

---

### 2.3 `categories`

User-defined activity taxonomy. Each user starts with 5 seeded default categories. They can add, rename, recolour, or delete.

```sql
CREATE TABLE categories (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  name         TEXT NOT NULL,
  slug         TEXT NOT NULL,                -- e.g. "deep_work", "meetings"
  color        TEXT NOT NULL DEFAULT '#8BACFF', -- hex colour for UI
  description  TEXT,                         -- helps AI classify into this category
  is_default   BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order   SMALLINT NOT NULL DEFAULT 0,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  UNIQUE(user_id, slug)
);
```

**Column notes:**
- `slug` — used as the canonical identifier in AI prompts. Lowercase, underscore-separated.
- `description` — IMPORTANT: this is injected into the classification agent's system prompt so Claude understands the user's personal definition of each category
- `is_default` — default categories cannot be deleted (only renamed/recoloured)
- `color` — displayed on category badges, chart segments, and heatmap cells

**Default seed categories (inserted on onboarding completion):**
```sql
INSERT INTO categories (user_id, name, slug, color, description, is_default, sort_order)
VALUES
  (uid, 'Deep work',   'deep_work',   '#8BACFF', 'Focused, cognitively demanding work requiring full concentration', true, 1),
  (uid, 'Meetings',    'meetings',    '#6EE7B7', 'Calls, standups, reviews, 1:1s, any synchronous collaboration',   true, 2),
  (uid, 'Admin',       'admin',       '#F0C27A', 'Email, scheduling, expenses, bureaucratic or organisational tasks', true, 3),
  (uid, 'Shallow work','shallow_work','#F47C7C', 'Low-value tasks: quick replies, Slack, minor fixes',              true, 4),
  (uid, 'Learning',    'learning',    '#A78BFA', 'Reading, courses, research, anything that builds skills',         true, 5);
```

---

### 2.4 `corrections`

Stores user-confirmed correct classifications. These rows are fetched during the classification agent call and injected as few-shot examples, making the AI personalise over time.

```sql
CREATE TABLE corrections (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  log_entry_id      UUID REFERENCES log_entries(id) ON DELETE SET NULL,
  raw_text          TEXT NOT NULL,           -- the original text that was misclassified
  activity_name     TEXT NOT NULL,           -- extracted activity name
  wrong_category    TEXT,                    -- what the AI originally said
  correct_category  TEXT NOT NULL,           -- what the user corrected it to
  correct_slug      TEXT NOT NULL,           -- slug of the correct category
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

**Column notes:**
- `wrong_category` — stored for analytics: which categories get confused most often
- `correct_category` / `correct_slug` — injected into classification prompts as: `"<activity_name>" → <correct_category>`
- Maximum of **20 most recent corrections per user** are fetched for the classification call (to keep prompt size bounded)

---

### 2.5 `weekly_reports`

Generated every Sunday night by the insight agent cron job. Stored for the full history view.

```sql
CREATE TABLE weekly_reports (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  week_start      DATE NOT NULL,              -- Monday of the reported week
  week_end        DATE NOT NULL,              -- Sunday of the reported week
  stats           JSONB NOT NULL,             -- computed aggregate stats
  insights        JSONB NOT NULL,             -- AI-generated insight objects array
  patterns        JSONB,                      -- detected patterns array
  recommendations JSONB,                      -- AI recommendations array
  goal_performance JSONB,                     -- goal vs actual comparison
  raw_ai_output   TEXT,                       -- full Claude response (for debugging)
  email_sent      BOOLEAN NOT NULL DEFAULT FALSE,
  email_sent_at   TIMESTAMPTZ,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  UNIQUE(user_id, week_start)
);
```

**`stats` JSONB shape:**
```json
{
  "total_minutes": 2340,
  "total_entries": 47,
  "by_category": {
    "deep_work":   { "minutes": 980, "entries": 18, "pct": 41.9 },
    "meetings":    { "minutes": 540, "entries": 12, "pct": 23.1 },
    "admin":       { "minutes": 320, "entries": 9,  "pct": 13.7 },
    "shallow_work":{ "minutes": 280, "entries": 6,  "pct": 12.0 },
    "learning":    { "minutes": 220, "entries": 2,  "pct": 9.4  }
  },
  "by_energy": {
    "high":   { "minutes": 860, "pct": 36.8 },
    "medium": { "minutes": 1100,"pct": 47.0 },
    "low":    { "minutes": 380, "pct": 16.2 }
  },
  "focus_score": 74,
  "deep_work_days": 4,
  "interrupted_entries": 11,
  "avg_session_min": 49.8
}
```

**`insights` JSONB shape (array):**
```json
[
  {
    "type": "pattern",
    "title": "Your deep work clusters before noon",
    "body": "82% of your high-energy deep work happened between 8am and 12pm. Your afternoons average 0.6h of deep work vs 2.8h in the morning.",
    "data_point": "2.8h morning vs 0.6h afternoon deep work",
    "icon": "trend-up"
  }
]
```

---

### 2.6 `goals`

User-defined time goals tracked against log entries.

```sql
CREATE TABLE goals (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  title         TEXT NOT NULL,
  category_slug TEXT NOT NULL,               -- which category this goal applies to
  target_min    INTEGER NOT NULL,            -- target minutes per period
  period        TEXT NOT NULL DEFAULT 'daily'
                  CHECK (period IN ('daily', 'weekly')),
  direction     TEXT NOT NULL DEFAULT 'at_least'
                  CHECK (direction IN ('at_least', 'at_most')),
  is_active     BOOLEAN NOT NULL DEFAULT TRUE,
  streak_days   INTEGER NOT NULL DEFAULT 0,
  best_streak   INTEGER NOT NULL DEFAULT 0,
  last_met_at   DATE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

**Example goal rows:**
- `title: "3h deep work daily"` → `category_slug: deep_work, target_min: 180, period: daily, direction: at_least`
- `title: "Max 2h meetings"` → `category_slug: meetings, target_min: 120, period: daily, direction: at_most`
- `title: "10h learning per week"` → `category_slug: learning, target_min: 600, period: weekly, direction: at_least`

---

### 2.7 `chat_messages`

Pro plan only. Persists AI chat history across sessions.

```sql
CREATE TABLE chat_messages (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  role        TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
  content     TEXT NOT NULL,
  tokens_used INTEGER,                       -- for usage tracking
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

---

## 3. Indexes

```sql
-- log_entries — most queried table
CREATE INDEX idx_log_entries_user_id         ON log_entries(user_id);
CREATE INDEX idx_log_entries_logged_at       ON log_entries(user_id, logged_at DESC);
CREATE INDEX idx_log_entries_category        ON log_entries(user_id, category);
CREATE INDEX idx_log_entries_processing      ON log_entries(processing_status) WHERE processing_status != 'done';
CREATE INDEX idx_log_entries_user_corrected  ON log_entries(user_id) WHERE user_corrected = TRUE;

-- dashboard stats query — covers the weekly summary aggregation
CREATE INDEX idx_log_entries_stats
  ON log_entries(user_id, logged_at, category, duration_min, energy_level);

-- categories
CREATE INDEX idx_categories_user_id    ON categories(user_id);
CREATE UNIQUE INDEX idx_categories_slug ON categories(user_id, slug);

-- corrections — fetched frequently for classification prompts
CREATE INDEX idx_corrections_user_id   ON corrections(user_id, created_at DESC);

-- weekly_reports
CREATE INDEX idx_reports_user_week     ON weekly_reports(user_id, week_start DESC);

-- goals
CREATE INDEX idx_goals_user_active     ON goals(user_id) WHERE is_active = TRUE;

-- chat_messages
CREATE INDEX idx_chat_user_created     ON chat_messages(user_id, created_at DESC);
```

---

## 4. Row Level Security Policies

```sql
-- Enable RLS on all tables
ALTER TABLE profiles        ENABLE ROW LEVEL SECURITY;
ALTER TABLE log_entries     ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories      ENABLE ROW LEVEL SECURITY;
ALTER TABLE corrections     ENABLE ROW LEVEL SECURITY;
ALTER TABLE weekly_reports  ENABLE ROW LEVEL SECURITY;
ALTER TABLE goals           ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_messages   ENABLE ROW LEVEL SECURITY;

-- Profiles: users can only see and edit their own
CREATE POLICY "profiles_own" ON profiles
  FOR ALL USING (auth.uid() = id);

-- All other tables: same pattern
CREATE POLICY "log_entries_own" ON log_entries
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "categories_own" ON categories
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "corrections_own" ON corrections
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "weekly_reports_own" ON weekly_reports
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "goals_own" ON goals
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "chat_messages_own" ON chat_messages
  FOR ALL USING (auth.uid() = user_id);
```

---

## 5. Example Records

### 5.1 `profiles`
```json
{
  "id": "d4e5f6a7-...",
  "email": "arjun@example.com",
  "full_name": "Arjun Sharma",
  "plan": "pro",
  "timezone": "Asia/Kolkata",
  "work_start_hour": 9,
  "work_end_hour": 19,
  "onboarded": true,
  "weekly_digest_day": 0,
  "weekly_digest_time": "20:00:00"
}
```

### 5.2 `log_entries`
```json
{
  "id": "a1b2c3d4-...",
  "user_id": "d4e5f6a7-...",
  "raw_text": "Spent about 2h working on the auth module, kept getting interrupted by slack messages",
  "activity_name": "auth module development",
  "category": "Deep work",
  "category_id": "cat-uuid-deep-work",
  "duration_min": 120,
  "energy_level": "medium",
  "interrupted": true,
  "ai_confidence": 0.91,
  "ai_reasoning": "Coding a specific module is cognitively demanding focused work matching deep_work definition",
  "user_corrected": false,
  "processing_status": "done",
  "logged_at": "2025-03-17T10:30:00+05:30",
  "parsed_data": {
    "activities": [{ "name": "auth module development", "duration_min": 120, "energy": "medium", "interrupted": true }],
    "raw_duration_min": 120,
    "notes": "frequent slack interruptions noted"
  }
}
```

### 5.3 `corrections`
```json
{
  "id": "corr-uuid-...",
  "user_id": "d4e5f6a7-...",
  "log_entry_id": "entry-uuid-...",
  "raw_text": "replied to a bunch of github PR comments",
  "activity_name": "github PR review comments",
  "wrong_category": "Shallow work",
  "correct_category": "Deep work",
  "correct_slug": "deep_work"
}
```

### 5.4 `goals`
```json
{
  "id": "goal-uuid-...",
  "user_id": "d4e5f6a7-...",
  "title": "3h deep work daily",
  "category_slug": "deep_work",
  "target_min": 180,
  "period": "daily",
  "direction": "at_least",
  "is_active": true,
  "streak_days": 4,
  "best_streak": 12,
  "last_met_at": "2025-03-16"
}
```

---

## 6. Computed Stats Query

The primary query powering the dashboard summary endpoint (`GET /api/stats/summary`):

```sql
SELECT
  COUNT(*)                                          AS total_entries,
  COALESCE(SUM(duration_min), 0)                   AS total_minutes,
  COALESCE(SUM(CASE WHEN category = 'Deep work'    THEN duration_min END), 0) AS deep_work_min,
  COALESCE(SUM(CASE WHEN category = 'Meetings'     THEN duration_min END), 0) AS meetings_min,
  COALESCE(SUM(CASE WHEN category = 'Admin'        THEN duration_min END), 0) AS admin_min,
  COALESCE(SUM(CASE WHEN category = 'Shallow work' THEN duration_min END), 0) AS shallow_min,
  COALESCE(SUM(CASE WHEN energy_level = 'high'     THEN duration_min END), 0) AS high_energy_min,
  COUNT(CASE WHEN interrupted = TRUE THEN 1 END)   AS interrupted_count,
  ROUND(AVG(duration_min)::numeric, 1)             AS avg_session_min,
  COUNT(DISTINCT DATE(logged_at AT TIME ZONE $2))  AS active_days
FROM log_entries
WHERE
  user_id = $1
  AND logged_at >= DATE_TRUNC('week', NOW() AT TIME ZONE $2)
  AND processing_status = 'done';
```

The `focus_score` is computed in application code:
```typescript
const focusScore = Math.round(
  (deepWorkMin / Math.max(totalMinutes, 1)) * 60 +
  (1 - interruptedCount / Math.max(totalEntries, 1)) * 20 +
  (activeDays / 5) * 20
);
// Clamped 0–100
```
