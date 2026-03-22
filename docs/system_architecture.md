# system_architecture.md

---

## 1. Architecture Overview

TimeAudit is a **monorepo full-stack Next.js application** with a serverless backend (Next.js API routes), a managed Postgres database (Supabase), real-time subscriptions (Supabase Realtime), and a multi-agent AI pipeline (Claude API via Anthropic SDK).

The architecture follows a **server-centric, edge-ready** pattern:
- All AI calls happen server-side (API routes) — the Claude API key is never exposed to the client
- Supabase Row Level Security enforces data isolation — no middleware needed for auth checks on DB queries
- Real-time updates flow from Supabase directly to the client via WebSocket channels
- Background jobs run on Vercel Cron + Supabase Edge Functions

```
┌─────────────────────────────────────────────────────────────────┐
│                        CLIENT (Browser)                          │
│   Next.js App Router · React · Tailwind · Framer Motion         │
│   Zustand Store · Supabase JS Client · Vercel AI SDK useChat    │
└────────────────────────┬─────────────────┬──────────────────────┘
                         │  HTTPS          │  WebSocket (Realtime)
┌────────────────────────▼─────────────────▼──────────────────────┐
│                     NEXT.JS SERVER                               │
│   App Router · API Routes · Server Actions · Middleware          │
│   Zod Validation · Supabase SSR Client · Anthropic SDK          │
└───────┬──────────────────┬──────────────────────────────────────┘
        │                  │
┌───────▼──────┐   ┌───────▼──────────────────────────────────────┐
│  ANTHROPIC   │   │                  SUPABASE                     │
│  Claude API  │   │  Postgres DB · Auth · Realtime · Storage      │
│  Sonnet 4.6  │   │  Row Level Security · Edge Functions          │
│  Opus 4.6    │   └──────────────────────────────────────────────┘
└──────────────┘
        │
┌───────▼──────────────────────────────────────────────────────────┐
│                    BACKGROUND SERVICES                            │
│  Vercel Cron → /api/webhooks/cron                                │
│  Resend (email) · Stripe (payments) · Vercel OG (og images)     │
└──────────────────────────────────────────────────────────────────┘
```

---

## 2. Full Tech Stack

### 2.1 Frontend

| Technology | Version | Purpose |
|---|---|---|
| Next.js | 15 (App Router) | Full-stack framework — UI + API routes |
| React | 19 | UI component model |
| TypeScript | 5.x (strict) | Type safety across the entire codebase |
| Tailwind CSS | v4 | Utility-first styling with custom design tokens |
| shadcn/ui | latest | Accessible component primitives (owns the code) |
| Framer Motion | 11 | Page transitions, scroll animations, layout animations |
| Lenis | latest | Smooth momentum-based scrolling on landing page |
| Recharts | 2.x | Dashboard charts (donut, area, bar) |
| Zustand | 4.x | Lightweight global state (UI state, chat history) |
| Vercel AI SDK | 4.x | `useChat` hook for streaming AI chat interface |
| Sonner | latest | Toast notifications |
| Geist + DM Serif + Syne | via next/font | Typography system |

### 2.2 Backend

| Technology | Purpose |
|---|---|
| Next.js API Routes | All REST endpoints live in `app/api/` |
| Supabase SSR Client | Server-side DB queries with user auth context |
| Anthropic SDK | Claude API calls — Sonnet for extraction/classification, Opus for weekly reports |
| Zod | Runtime validation of all API inputs and AI JSON outputs |
| Vercel AI SDK (server) | `streamText` for streaming chat responses |

### 2.3 Database & Infrastructure

| Technology | Purpose |
|---|---|
| Supabase (Postgres) | Primary database — all application data |
| Supabase Auth | User authentication — email, Google OAuth, magic link |
| Supabase Realtime | WebSocket channels for live dashboard updates |
| Supabase Storage | User avatars (future), report PDF exports |
| Vercel | Hosting, CI/CD, Edge Functions, Cron Jobs |
| Resend | Transactional email (weekly reports, auth emails) |
| React Email | Email template system in JSX — same design tokens |
| Stripe | Subscription billing — Free / Pro / Teams |

### 2.4 Developer Tooling

| Tool | Purpose |
|---|---|
| ESLint + Prettier | Code quality and formatting |
| Husky + lint-staged | Pre-commit hooks |
| Supabase CLI | Local dev, migrations, type generation |
| Vercel CLI | Local dev server, environment management |

---

## 3. Repository & Folder Structure

```
timeaudit/
├── app/
│   ├── (marketing)/                  # Public route group
│   │   ├── page.tsx                  # Landing page
│   │   ├── pricing/page.tsx
│   │   ├── blog/page.tsx
│   │   └── layout.tsx               # Marketing layout (MarketingNav + Footer)
│   ├── (auth)/                       # Auth route group
│   │   ├── login/page.tsx
│   │   ├── signup/page.tsx
│   │   ├── onboarding/page.tsx
│   │   └── layout.tsx               # Minimal centered layout
│   ├── dashboard/                    # Protected route group
│   │   ├── page.tsx                  # Dashboard home
│   │   ├── log/page.tsx
│   │   ├── insights/page.tsx
│   │   ├── reports/
│   │   │   ├── page.tsx              # Reports list
│   │   │   └── [id]/page.tsx        # Single report
│   │   ├── goals/page.tsx
│   │   ├── settings/page.tsx
│   │   └── layout.tsx               # AppShell (Sidebar + Topbar)
│   └── api/                          # All API routes
│       ├── entries/
│       │   ├── route.ts              # GET (list) + POST (create)
│       │   └── [id]/route.ts        # PATCH + DELETE
│       ├── ai/
│       │   ├── chat/route.ts         # Streaming chat endpoint
│       │   ├── extract/route.ts      # Extraction agent (internal)
│       │   └── classify/route.ts    # Classification agent (internal)
│       ├── stats/
│       │   ├── summary/route.ts      # Weekly summary stats
│       │   └── heatmap/route.ts     # 28-day heatmap data
│       ├── reports/
│       │   ├── route.ts              # GET list + POST generate
│       │   └── [id]/route.ts
│       ├── goals/
│       │   ├── route.ts              # GET + POST
│       │   └── [id]/route.ts        # PATCH + DELETE
│       ├── user/
│       │   ├── categories/route.ts
│       │   └── profile/route.ts
│       └── webhooks/
│           ├── stripe/route.ts       # Stripe subscription events
│           └── cron/route.ts        # Nightly insight generation
├── components/
│   ├── ui/                           # shadcn/ui primitives
│   ├── layout/                       # AppShell, Sidebar, Topbar, MarketingNav
│   ├── dashboard/                    # StatCard, ActivityHeatmap, CategoryDonut
│   ├── ai/                           # ChatWindow, StreamMessage, InsightCard
│   ├── charts/                       # EnergyTimeline, GoalProgressRing
│   ├── entries/                      # EntryCard, LogInput, AIProcessingBadge
│   ├── marketing/                    # HeroSection, FeatureBento, PricingCards
│   └── shared/                       # Skeleton, Toast, Modal, KeyboardShortcuts
├── lib/
│   ├── supabase/
│   │   ├── client.ts                 # Browser Supabase client
│   │   ├── server.ts                 # Server Supabase client (SSR)
│   │   └── middleware.ts            # Auth session refresh middleware
│   ├── ai/
│   │   ├── extract.ts                # Extraction agent logic
│   │   ├── classify.ts               # Classification agent logic
│   │   ├── insight.ts               # Insight report agent logic
│   │   └── prompts.ts               # All system prompts (single source of truth)
│   ├── stripe/
│   │   └── client.ts
│   ├── resend/
│   │   └── client.ts
│   ├── utils.ts                      # cn(), formatDuration(), etc.
│   └── validations.ts               # All Zod schemas
├── hooks/
│   ├── useEntries.ts                 # Fetch + realtime subscribe to entries
│   ├── useLiveStats.ts               # Realtime stat subscriptions
│   ├── useAIChat.ts                  # Chat state wrapper
│   └── useKeyboardShortcuts.ts
├── stores/
│   ├── ui.store.ts                   # Sidebar open, modal state
│   └── chat.store.ts                 # Chat history, suggestions
├── types/
│   ├── database.types.ts            # Auto-generated from Supabase CLI
│   └── app.types.ts                 # Application-level types
├── emails/
│   ├── WeeklyReport.tsx             # React Email weekly report template
│   └── WelcomeEmail.tsx
├── supabase/
│   ├── migrations/                   # Versioned SQL migration files
│   └── seed.sql                      # Dev seed data
└── middleware.ts                     # Next.js middleware (auth protection)
```

---

## 4. Data Flow

### 4.1 Log Entry Flow (Critical Path)

```
1. USER ACTION
   User presses K → LogInput opens
   User types: "spent 2h on auth module, kept getting slack pings"
   User presses Cmd+Enter

2. OPTIMISTIC UPDATE (instant, ~0ms)
   - Entry appears in UI immediately with status: "processing"
   - Dashboard stat cards show tentative +2h deep work (pending)
   - AIProcessingBadge shows shimmer animation

3. API CALL → POST /api/entries
   Request body: { raw_text, logged_at }
   Server validates with Zod

4. EXTRACTION AGENT (~400ms)
   lib/ai/extract.ts
   → Claude Sonnet call with extraction system prompt
   → Returns: { activities[], raw_duration_min, energy, interrupted }
   → Validated with Zod before proceeding

5. CLASSIFICATION AGENT (~300ms, parallel where possible)
   lib/ai/classify.ts
   → Fetches user's corrections from DB (few-shot examples)
   → Claude Sonnet call with personalised few-shot prompt
   → Returns: { category, confidence, reasoning }

6. DATABASE WRITE
   INSERT into log_entries with all parsed fields
   Supabase Realtime fires INSERT event to all subscribed clients

7. REALTIME UPDATE (client receives via WebSocket)
   useEntries hook receives new entry
   useLiveStats hook recomputes stats
   Zustand store updates
   StatCards animate with CountUp
   CategoryDonut morphs to new proportions
   AIProcessingBadge flips to final category

8. CONFIDENCE CHECK
   If ai_confidence < 0.75:
     EntryCard shows amber glow + "Does this look right?" prompt
   If ai_confidence >= 0.75:
     EntryCard shows clean category badge
```

### 4.2 AI Chat Flow

```
1. USER sends message in ChatWindow
   → useChat (Vercel AI SDK) adds message to local state
   → POST /api/ai/chat with { messages, userId }

2. SERVER builds context
   → Fetches user's last 30 days of entries (aggregated stats)
   → Fetches user's goals and current progress
   → Builds system prompt with injected data context

3. STREAMING RESPONSE
   → streamText() with Claude API
   → Tokens stream back to client via ReadableStream
   → useChat hook appends tokens to the message bubble in real time
   → Typing indicator shows until first token arrives

4. POST-RESPONSE
   → Tempo appends suggested follow-up question
   → Response stored in local Zustand chat store (not persisted to DB on free plan)
   → Pro plan: full chat history stored in supabase chat_messages table
```

### 4.3 Auth Data Flow

```
1. User signs up → Supabase Auth creates auth.users record
2. Supabase trigger fires → auto-creates profiles record (user_id = auth.uid())
3. JWT stored in secure httpOnly cookie via Supabase SSR client
4. Next.js middleware.ts checks session on every protected route
5. If no valid session → redirect to /login
6. All API routes use createServerClient() to validate session server-side
7. All DB queries run with user's JWT → RLS policies enforce row isolation
```

---

## 5. AI Agent Flow

```
RAW TEXT INPUT
      │
      ▼
┌─────────────────────────────┐
│     EXTRACTION AGENT        │
│  Model: claude-sonnet-4-6   │
│  Latency target: ~400ms     │
│                             │
│  Input:  raw_text string    │
│  Output: ExtractionResult   │
│  - activities[]             │
│  - raw_duration_min         │
│  - energy_level             │
│  - interrupted              │
└──────────────┬──────────────┘
               │  ExtractionResult (Zod validated)
               ▼
┌─────────────────────────────┐
│    CLASSIFICATION AGENT     │
│  Model: claude-sonnet-4-6   │
│  Latency target: ~300ms     │
│                             │
│  Input:  activity_name      │
│          + few_shot_examples│  ← fetched from corrections table
│  Output: ClassifyResult     │
│  - category                 │
│  - confidence (0.0–1.0)     │
│  - reasoning                │
└──────────────┬──────────────┘
               │  ClassifyResult (Zod validated)
               ▼
┌─────────────────────────────┐
│      DATABASE WRITE         │
│  INSERT log_entries         │
│  Supabase Realtime fires    │
│  → client receives update   │
└──────────────┬──────────────┘
               │  (async, runs nightly via cron)
               ▼
┌─────────────────────────────┐
│      INSIGHT AGENT          │
│  Model: claude-opus-4-6     │
│  Latency: 5–15s (async ok)  │
│                             │
│  Input:  7 days of entries  │
│          aggregated stats   │
│          user goals         │
│          previous report    │
│  Output: InsightReport      │
│  - summary                  │
│  - insights[] (3–5 items)   │
│  - patterns[]               │
│  - recommendations[]        │
│  - goal_performance{}       │
└──────────────┬──────────────┘
               │
               ▼
┌─────────────────────────────┐
│  INSERT weekly_reports      │
│  Resend → email delivery    │
└─────────────────────────────┘
```

---

## 6. Real-time Architecture

```
Supabase Realtime channels used:

Channel: "entries:{user_id}"
  Event: INSERT on log_entries
  Filter: user_id=eq.{user_id}
  Client handler: useEntries hook → update entry list + trigger stat recompute

Channel: "goals:{user_id}"
  Event: UPDATE on goals
  Filter: user_id=eq.{user_id}
  Client handler: useGoals hook → animate progress ring

Subscription lifecycle:
  - Created on dashboard mount (AppShell layout)
  - Cleaned up on unmount / signout
  - Re-subscribed on reconnect automatically (Supabase client handles this)
```

---

## 7. Security Architecture

### 7.1 Row Level Security (every table)

```sql
-- Applied to: profiles, log_entries, categories,
--             corrections, weekly_reports, goals, chat_messages

ALTER TABLE {table} ENABLE ROW LEVEL SECURITY;

CREATE POLICY "users_own_data" ON {table}
  FOR ALL
  USING (auth.uid() = user_id);
```

No user can ever read, write, or delete another user's data — enforced at the database layer regardless of what the application code does.

### 7.2 API Security

- All API routes call `createServerClient()` first and validate the session
- If no valid session → `return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })`
- All request bodies validated with Zod before any DB or AI call
- Claude API key stored in Vercel environment variables — never in client code
- Stripe webhook signature verified before processing any payment event
- Cron endpoint protected with a `CRON_SECRET` header checked on every call

### 7.3 Environment Variables

```
# Supabase
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=        # server-only, never client

# AI
ANTHROPIC_API_KEY=                # server-only

# Stripe
STRIPE_SECRET_KEY=                # server-only
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=
STRIPE_WEBHOOK_SECRET=

# Email
RESEND_API_KEY=                   # server-only

# Cron
CRON_SECRET=                      # server-only

# App
NEXT_PUBLIC_APP_URL=
```

---

## 8. Performance Architecture

### 8.1 Rendering Strategy

| Page | Strategy | Reason |
|---|---|---|
| `/` (landing) | Static (SSG) | No user data, maximum caching |
| `/pricing` | Static (SSG) | Rarely changes |
| `/dashboard` | Dynamic (SSR) | Auth-gated, personalised data |
| `/dashboard/insights` | Client Component | Streaming AI requires browser APIs |
| `/dashboard/reports/:id` | SSR + Client | Initial report from server, charts hydrated client-side |

### 8.2 AI Cost Optimisation

- Extraction + classification calls batched: if user submits multiple entries within 30 seconds, they are processed as a single batch call
- Classification results for semantically identical activities are cached in Postgres for 7 days — no redundant API calls
- Weekly insight agent runs once per user per week maximum — enforced by checking `weekly_reports` table before triggering
- Sonnet used for high-frequency operations (extract, classify, chat)
- Opus used only for weekly reports (low frequency, high quality required)

### 8.3 Bundle Strategy

- Each dashboard route is a separate code-split chunk
- Recharts loaded lazily (dynamic import with `ssr: false`)
- Framer Motion tree-shaken to only used exports
- Landing page fonts preloaded via `next/font` with `display: swap`
