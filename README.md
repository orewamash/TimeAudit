# TimeAudit

TimeAudit is an AI-powered SaaS that **gamifies productivity**. Instead of manual sorting, users just type what they did in plain English. A built-in AI extracts duration, energy, and categorizes habits instantly. With daily multipliers, burnout penalties, consistency heatmaps, and weekly insights, it turns your time log into an optimization routine.

## How It Works

1. **Type it in plain English** — "worked on the dashboard for 3 hours", "played valorant for 2 hours".
2. **AI extracts the structure** — Gemini 2.0 Flash pulls the activity name, duration in minutes, and energy level (low / medium / high).
3. **A deterministic scoring engine scores it** — every activity maps onto a tier of 30 `SCORING_RULES` (good / average / bad) that award or deduct points per hour and shift your energy.
4. **Gamification reacts** — daily multipliers, an energy system that starts at 100, a **-20 burnout penalty** for spending 4+ hours on the same activity, consistency heatmaps, and streaks.

The extraction is AI-powered, but the scoring is fully deterministic and transparent.

## Features

- **Natural-language logging** — type whatever you did, the AI handles parsing.
- **Tempo AI Coach** — a streaming chat that knows your current-week category totals and coaches you. Bring your own Gemini key (BYOK) if you like.
- **Consistency Heatmap** — a 5-week activity heatmap color-coded by daily points, plus a 30-day flame map on goals.
- **Goals & streaks** — daily/weekly targets with streak tracking, best-streak stats, and a "Goal Crushed" confetti moment.
- **Weekly reports** — 8-week trend charts (good/avg/bad hours, energy) with a tri-tier distribution bar and rule-based weekly insights.
- **Energy & burnout** — energy shifts per activity and an "ENERGY CRITICAL" warning when you're drained.
- **Point milestones** — 100-point daily milestone toasts.
- **Scoring reference** — a dedicated page explaining exactly how every activity is scored.
- **Categories** — fully customizable activity categories with colors.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 16 (App Router), React 19, TypeScript |
| Auth & database | Supabase (SSR, RLS-protected tables, OAuth + email/password) |
| AI | Vercel AI SDK v6 + Google Gemini 2.0 Flash |
| Styling | Tailwind CSS v4, shadcn-style Radix / Base UI primitives |
| Charts & animation | Hand-rolled SVG charts, Framer Motion, GSAP, Lenis |
| State | Zustand |

## Getting Started

### Prerequisites

- Node.js 18+
- A Supabase project
- A Google AI (Gemini) API key

### Setup

```bash
git clone https://github.com/orewamash/TimeAudit.git
cd TimeAudit
npm install
```

Create `.env.local`:

```bash
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
NEXT_PUBLIC_APP_URL=http://localhost:3000

# Optional: the AI falls back to keyword-based extraction without it
GOOGLE_GENERATIVE_AI_API_KEY=your_key_here
```

Then apply the schema and start the app:

```bash
# Apply docs/update_schema.sql to your Supabase database
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start the dev server |
| `npm run build` | Production build |
| `npm run start` | Start the production server |
| `npm run lint` | Run ESLint |
| `node scripts/setup-mock-user.mjs` | Create a test user (`testuser@timeaudit.com`) |

## Pages

| Route | What it does |
|-------|-------------|
| `/` | Marketing landing page |
| `/login`, `/signup`, `/onboarding` | Auth + 3-step onboarding |
| `/dashboard` | Weekly overview, stat cards, heatmap, category donut, goal rings |
| `/dashboard/log` | Natural-language entry logging with live AI classification |
| `/dashboard/insights` | Tempo AI Coach chat + automated insights |
| `/dashboard/reports` | 8-week trend reports |
| `/dashboard/goals` | Goal CRUD, streaks, consistency map |
| `/dashboard/scoring` | Read-only scoring rules reference |
| `/dashboard/settings` | Profile, BYOK, preferences |
| `/dashboard/settings/categories` | Category management |
