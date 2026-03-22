-- Supabase Database Schema
-- Run this in your Supabase SQL Editor to initialize the database tables and RLS policies

-- Clean up existing tables to prevent "relation already exists" errors
DROP TABLE IF EXISTS chat_messages CASCADE;
DROP TABLE IF EXISTS goals CASCADE;
DROP TABLE IF EXISTS weekly_reports CASCADE;
DROP TABLE IF EXISTS corrections CASCADE;
DROP TABLE IF EXISTS log_entries CASCADE;
DROP TABLE IF EXISTS categories CASCADE;
DROP TABLE IF EXISTS profiles CASCADE;

-- 1. Create Profiles Table (Extends auth.users)
CREATE TABLE profiles (
  id                  UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email               TEXT NOT NULL,
  full_name           TEXT,
  avatar_url          TEXT,
  plan                TEXT NOT NULL DEFAULT 'free' CHECK (plan IN ('free', 'pro', 'teams')),
  stripe_customer_id  TEXT UNIQUE,
  stripe_sub_id       TEXT UNIQUE,
  timezone            TEXT NOT NULL DEFAULT 'UTC',
  work_start_hour     SMALLINT NOT NULL DEFAULT 9 CHECK (work_start_hour BETWEEN 0 AND 23),
  work_end_hour       SMALLINT NOT NULL DEFAULT 18 CHECK (work_end_hour BETWEEN 0 AND 23),
  onboarded           BOOLEAN NOT NULL DEFAULT FALSE,
  weekly_digest_day   SMALLINT NOT NULL DEFAULT 0 CHECK (weekly_digest_day BETWEEN 0 AND 6),
  weekly_digest_time  TIME NOT NULL DEFAULT '20:00:00',
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Trigger: auto-create profile on signup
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

-- Safe trigger creation
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Trigger: auto-update updated_at for profiles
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

-- 2. Create Categories Table
CREATE TABLE categories (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  name         TEXT NOT NULL,
  slug         TEXT NOT NULL,
  color        TEXT NOT NULL DEFAULT '#8BACFF',
  description  TEXT,
  is_default   BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order   SMALLINT NOT NULL DEFAULT 0,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, slug)
);

-- 3. Create Log Entries Table
CREATE TABLE log_entries (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  raw_text          TEXT NOT NULL,
  parsed_data       JSONB,
  activity_name     TEXT,
  category          TEXT,
  category_id       UUID REFERENCES categories(id) ON DELETE SET NULL,
  duration_min      INTEGER CHECK (duration_min > 0 AND duration_min <= 1440),
  energy_level      TEXT CHECK (energy_level IN ('high', 'medium', 'low')),
  interrupted       BOOLEAN NOT NULL DEFAULT FALSE,
  ai_confidence     FLOAT4 CHECK (ai_confidence >= 0 AND ai_confidence <= 1),
  ai_reasoning      TEXT,
  user_corrected    BOOLEAN NOT NULL DEFAULT FALSE,
  processing_status TEXT NOT NULL DEFAULT 'pending' CHECK (processing_status IN ('pending','processing','done','failed')),
  logged_at         TIMESTAMPTZ NOT NULL,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER log_entries_updated_at
  BEFORE UPDATE ON log_entries
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- 4. Create Corrections Table
CREATE TABLE corrections (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  log_entry_id      UUID REFERENCES log_entries(id) ON DELETE SET NULL,
  raw_text          TEXT NOT NULL,
  activity_name     TEXT NOT NULL,
  wrong_category    TEXT,
  correct_category  TEXT NOT NULL,
  correct_slug      TEXT NOT NULL,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Create Weekly Reports Table
CREATE TABLE weekly_reports (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  week_start      DATE NOT NULL,
  week_end        DATE NOT NULL,
  stats           JSONB NOT NULL,
  insights        JSONB NOT NULL,
  patterns        JSONB,
  recommendations JSONB,
  goal_performance JSONB,
  raw_ai_output   TEXT,
  email_sent      BOOLEAN NOT NULL DEFAULT FALSE,
  email_sent_at   TIMESTAMPTZ,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, week_start)
);

-- 6. Create Goals Table
CREATE TABLE goals (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  title         TEXT NOT NULL,
  category_slug TEXT NOT NULL,
  target_min    INTEGER NOT NULL,
  period        TEXT NOT NULL DEFAULT 'daily' CHECK (period IN ('daily', 'weekly')),
  direction     TEXT NOT NULL DEFAULT 'at_least' CHECK (direction IN ('at_least', 'at_most')),
  is_active     BOOLEAN NOT NULL DEFAULT TRUE,
  streak_days   INTEGER NOT NULL DEFAULT 0,
  best_streak   INTEGER NOT NULL DEFAULT 0,
  last_met_at   DATE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Create Chat Messages Table
CREATE TABLE chat_messages (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  role        TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
  content     TEXT NOT NULL,
  tokens_used INTEGER,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. Create Indexes
CREATE INDEX IF NOT EXISTS idx_log_entries_user_id         ON log_entries(user_id);
CREATE INDEX IF NOT EXISTS idx_log_entries_logged_at       ON log_entries(user_id, logged_at DESC);
CREATE INDEX IF NOT EXISTS idx_log_entries_category        ON log_entries(user_id, category);
CREATE INDEX IF NOT EXISTS idx_log_entries_processing      ON log_entries(processing_status) WHERE processing_status != 'done';
CREATE INDEX IF NOT EXISTS idx_log_entries_user_corrected  ON log_entries(user_id) WHERE user_corrected = TRUE;
CREATE INDEX IF NOT EXISTS idx_log_entries_stats           ON log_entries(user_id, logged_at, category, duration_min, energy_level);

CREATE INDEX IF NOT EXISTS idx_categories_user_id          ON categories(user_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_categories_slug      ON categories(user_id, slug);

CREATE INDEX IF NOT EXISTS idx_corrections_user_id         ON corrections(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_reports_user_week           ON weekly_reports(user_id, week_start DESC);
CREATE INDEX IF NOT EXISTS idx_goals_user_active           ON goals(user_id) WHERE is_active = TRUE;
CREATE INDEX IF NOT EXISTS idx_chat_user_created           ON chat_messages(user_id, created_at DESC);

-- 9. Enable Row Level Security (RLS)
ALTER TABLE profiles        ENABLE ROW LEVEL SECURITY;
ALTER TABLE log_entries     ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories      ENABLE ROW LEVEL SECURITY;
ALTER TABLE corrections     ENABLE ROW LEVEL SECURITY;
ALTER TABLE weekly_reports  ENABLE ROW LEVEL SECURITY;
ALTER TABLE goals           ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_messages   ENABLE ROW LEVEL SECURITY;

-- 10. RLS Policies (Users can only access their own data)
DROP POLICY IF EXISTS "profiles_own" ON profiles;
CREATE POLICY "profiles_own" ON profiles FOR ALL USING (auth.uid() = id);

DROP POLICY IF EXISTS "log_entries_own" ON log_entries;
CREATE POLICY "log_entries_own" ON log_entries FOR ALL USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "categories_own" ON categories;
CREATE POLICY "categories_own" ON categories FOR ALL USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "corrections_own" ON corrections;
CREATE POLICY "corrections_own" ON corrections FOR ALL USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "weekly_reports_own" ON weekly_reports;
CREATE POLICY "weekly_reports_own" ON weekly_reports FOR ALL USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "goals_own" ON goals;
CREATE POLICY "goals_own" ON goals FOR ALL USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "chat_messages_own" ON chat_messages;
CREATE POLICY "chat_messages_own" ON chat_messages FOR ALL USING (auth.uid() = user_id);

-- End of Schema
