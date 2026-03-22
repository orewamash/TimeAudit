# project_overview.md

---

## 1. Product Vision

**TimeAudit** is a dark-premium, AI-powered personal time intelligence SaaS web application.

Users log their day in plain English. The AI extracts structure from it, classifies the work, and surfaces patterns the user could never see manually. A living dashboard shows exactly where time, energy, and focus are going — in real time. Every Sunday night, a personalised coaching email arrives from **Tempo** (the AI) with the week's most important insights.

The product is built for knowledge workers, developers, freelancers, and productivity-conscious professionals who want to understand and improve how they spend their time — without the friction of traditional time trackers.

> **One sentence pitch:** "You type what you did. We tell you who you're becoming."

---

## 2. Core Features

### 2.1 Natural Language Log Entry
- Users describe their work in plain English — no categories, no timers, no dropdowns
- AI extracts: activity name, duration, category, energy level, interruption status
- Entire input-to-classification flow takes under 2 seconds
- Keyboard shortcut `K` opens the log input from anywhere in the dashboard

### 2.2 AI Classification Engine
- Three-agent pipeline: Extract → Classify → Store
- Classification uses user's own correction history as few-shot examples
- Confidence score (0.0–1.0) surfaces low-confidence entries for correction
- Corrected entries become training data — the model improves over time per user

### 2.3 Live Dashboard
- Real-time stat cards: deep work hours, meetings, admin, focus score
- Powered by Supabase Realtime — updates the moment an entry is processed
- Category donut chart, activity heatmap (28 days), energy timeline (hour-of-day)
- Goal progress rings with milestone animations
- All data transitions are animated — nothing snaps

### 2.4 AI Chat Interface (Tempo)
- Full-screen chat powered by Claude API with streaming responses
- Tempo has access to the user's last 30 days of structured time data
- Contextual suggested questions change based on time of day and recent activity
- Personality: calm, direct, slightly opinionated — feels like a coach, not a chatbot
- Celebrates wins visually, asks follow-up questions, nudges on risk

### 2.5 Weekly Insight Reports
- Generated every Sunday night via Vercel cron job
- Claude Opus analyzes the full week and writes personalised commentary
- Delivered via Resend email (React Email template) + stored in dashboard
- Contains: week summary, category breakdown, top patterns, goal performance, 3 key insights

### 2.6 Goal Tracking
- Users set goals: "3h deep work daily", "max 2h meetings per day"
- Progress rings animate in real time against logged entries
- AI nudges when a goal is at risk (before end of day)
- Streak tracking with milestone celebrations at 5, 10, 30 days

### 2.7 Energy Tracking
- Every log entry captures energy level: `high` | `medium` | `low`
- Energy timeline chart shows hour-of-day energy patterns over time
- AI uses this data to suggest optimal scheduling: "Your best deep work is before noon"

---

## 3. User Flow

### 3.1 New User Journey

```
Landing Page
    ↓
Sign Up (email/Google OAuth)
    ↓
Onboarding Wizard (3 steps)
  Step 1 → Timezone + work hours
  Step 2 → Daily deep work goal (default: 3h)
  Step 3 → First custom category (optional)
    ↓
Dashboard (empty state with guided prompt)
    ↓
First Log Entry → AI classifies → Entry appears
    ↓
Dashboard populates with first data
    ↓
Tempo greeting: "Great start. Log a few more to see patterns."
```

### 3.2 Daily Returning User Journey

```
Open Dashboard
    ↓
Tempo morning greeting (contextual, based on yesterday's data)
    ↓
See yesterday's summary + today's progress toward goals
    ↓
Press K → Log entry (plain English)
    ↓
AI classifies → Dashboard updates live
    ↓
[Optional] Open Insights → Chat with Tempo
    ↓
End of day: goal progress visible, tomorrow's nudge queued
```

### 3.3 Weekly Review Journey

```
Sunday night → receive weekly digest email from Tempo
    ↓
Click "View full report" → opens /dashboard/reports/:id
    ↓
See full week breakdown: charts, insights, patterns, wins
    ↓
[Optional] Chat with Tempo about the report
    ↓
[Optional] Adjust goals for next week
```

### 3.4 Page-Level Flow Map

| Page | Access | Purpose |
|---|---|---|
| `/` | Public | Landing — convert visitors to signups |
| `/pricing` | Public | Plan comparison, Stripe checkout |
| `/login` | Public | Email + Google OAuth |
| `/signup` | Public | New account creation |
| `/onboarding` | Auth | First-time setup wizard (shown once) |
| `/dashboard` | Protected | Main hub — live stats, entries, goals |
| `/dashboard/log` | Protected | Dedicated log entry page |
| `/dashboard/insights` | Protected | Full AI chat with Tempo |
| `/dashboard/reports` | Protected | All weekly reports list |
| `/dashboard/reports/:id` | Protected | Single report detail |
| `/dashboard/goals` | Protected | Goal CRUD + progress tracking |
| `/dashboard/settings` | Protected | Profile, billing, categories, prefs |

---

## 4. Unique Value Proposition

### 4.1 What makes TimeAudit different

| Feature | TimeAudit | Toggl/Clockify | RescueTime | Notion |
|---|---|---|---|---|
| Natural language input | ✅ | ❌ | ❌ | ❌ |
| AI categorisation | ✅ | ❌ | Partial | ❌ |
| Energy tracking | ✅ | ❌ | ❌ | ❌ |
| Personalised AI coaching | ✅ | ❌ | ❌ | ❌ |
| AI learns from corrections | ✅ | ❌ | ❌ | ❌ |
| Weekly narrative insight | ✅ | ❌ | Partial | ❌ |
| Real-time dashboard | ✅ | ✅ | ✅ | ❌ |
| Friction to log | ~8 seconds | ~30 seconds | Automatic | ~2 min |

### 4.2 The three core moats

**Moat 1 — Lowest friction logging ever built.**
Traditional trackers require starting/stopping timers or picking categories. TimeAudit requires one sentence. That's the difference between a tool people abandon and one they use daily.

**Moat 2 — AI that gets smarter per user.**
Every correction the user makes becomes a few-shot example for their personal classification agent. After 2 weeks of use, TimeAudit classifies their specific work patterns better than any generic tool ever could.

**Moat 3 — Energy as data.**
No other time tracker captures how work *felt*. TimeAudit can tell you that your deep work hours are concentrated in the morning at high energy, while afternoons are low energy but filled with meetings — and Tempo can tell you exactly what to do about it.

### 4.3 Target audience

- **Primary:** Software developers, designers, and knowledge workers at SaaS companies
- **Secondary:** Freelancers tracking billable vs non-billable time
- **Tertiary:** Managers who want aggregate team focus data (Teams plan)
- **Geography:** English-speaking markets first (US, UK, India, Canada, Australia)

### 4.4 Monetisation

| Plan | Price | Key limit |
|---|---|---|
| Free | $0/mo | 30 days history, 3 custom categories, weekly digest |
| Pro | $9/mo | Unlimited history, goal tracking, AI chat, PDF export |
| Teams | $15/user/mo | Shared dashboard, manager view, Slack integration, SSO |
