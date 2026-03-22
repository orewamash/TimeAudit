# TimeAudit — Comprehensive App Overhaul

Fix all reported issues: remove mock data, fix AI chat, add onboarding tutorial, and ensure every page is clean and functional for new users.

## Proposed Changes

### 1. New User Onboarding Tutorial
#### [NEW] [WelcomeTour.tsx](file:///c:/Codings/Task1/timeaudit/src/components/special/WelcomeTour.tsx)
Create an interactive guided tour component that triggers on first login. Will use localStorage to track completion. Steps:
1. Welcome message + what TimeAudit does
2. Highlights the Log Time page (your main action)
3. Explains AI Insights
4. Shows Goals & Reports
5. "You're all set!" completion screen

The tour will overlay the dashboard with a modal stepper containing screenshots/illustrations and "Next" / "Skip" buttons.

#### [MODIFY] [Dashboard page.tsx](file:///c:/Codings/Task1/timeaudit/src/app/dashboard/page.tsx)
- Import and render `WelcomeTour` on dashboard
- Replace `"User"` greeting text with actual user name fetched from `/api/user/profile`
- Replace `Math.random()` heatmap (line 61) with real data from API, or show empty state for new users

---

### 2. Remove Mock Data from Reports
#### [MODIFY] [reports/page.tsx](file:///c:/Codings/Task1/timeaudit/src/app/dashboard/reports/page.tsx)
- Delete `sampleReports` array (lines 22-79)
- Fetch real reports from `/api/entries` and generate weekly summaries from actual logged data
- Show clean empty state when no data: "No reports yet — start logging your time to generate AI weekly reports!"
- Keep the `Generate Report` button functional with real Gemini AI generation

---

### 3. Remove Fake Data from Goals Consistency Map
#### [MODIFY] [goals/page.tsx](file:///c:/Codings/Task1/timeaudit/src/app/dashboard/goals/page.tsx)
- Replace `Math.random() > 0.3` (line 321) with actual goal completion data from the API
- For new users: show all days as empty (not met) since they have no history
- Derive completion status from `goals[].met_today` and actual streak data

---

### 4. Fix AI Chat (Not Responding)
#### [MODIFY] [insights/page.tsx](file:///c:/Codings/Task1/timeaudit/src/app/dashboard/insights/page.tsx)
- The `useChat` hook sends messages via `DefaultChatTransport` to `/api/ai/chat`
- The API route expects `messages` in the request body and uses `streamText`
- Issue: the `sendMessage({ text })` format may not match what the API expects
- Fix: ensure the message format sent matches the Vercel AI SDK's expectations for `streamText`
- Add proper error handling to show toast when AI fails instead of silent failure

#### [MODIFY] [ai/chat/route.ts](file:///c:/Codings/Task1/timeaudit/src/app/api/ai/chat/route.ts)
- Add better error logging and fallback response when Gemini API fails
- Ensure `messages` parsing handles the new AI SDK message format properly

---

### 5. Fix Login Page Issues
#### [MODIFY] [login/page.tsx](file:///c:/Codings/Task1/timeaudit/src/app/(auth)/login/page.tsx)
- The `NEXT_REDIRECT` error handling is correct but the `finally { setIsLoading(false) }` block runs even on redirect, which can cause state update errors
- Fix: don't set loading to false if redirect happened
- Ensure "Forgot password?" link goes to a proper page or is removed

---

### 6. Fix Dashboard for Fresh Users
#### [MODIFY] [Dashboard page.tsx](file:///c:/Codings/Task1/timeaudit/src/app/dashboard/page.tsx)
- Handle the case where `stats` returns empty/default data so the page doesn't crash
- Show "0" values gracefully with helpful CTAs like "Start logging to see your stats!"

---

## Verification Plan

### Browser Testing
After all changes, run a browser test using the subagent to:
1. Sign up with a fresh account
2. Verify the onboarding tutorial appears
3. Complete the tutorial
4. Check Dashboard shows clean state (no random data)
5. Navigate to Reports — verify empty state
6. Navigate to Goals — verify empty consistency map
7. Navigate to AI Insights — type a message and verify a response comes back
8. Navigate to Log Time — log an entry and verify it appears
9. Return to Dashboard — verify the logged entry shows up

### Manual Verification
User should test the login flow with their credentials `orewamash7@gmail.com` to confirm smooth login → dashboard experience.
