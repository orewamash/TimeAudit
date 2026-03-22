# App Overhaul Task List

## Phase 1: Fix Data Issues
- [x] Remove hardcoded `sampleReports` from Reports page → real data + empty state
- [x] Replace `Math.random()` in Goals consistency map → actual streak data
- [x] Replace `Math.random()` in Dashboard heatmap → real entry intensity data

## Phase 2: Fix AI Chat
- [x] Fix AI chat route: message format normalization, `toTextStreamResponse`, better system prompt
- [x] Fix Insights page: proper error handling with toast, restored `sendMessage` + transport

## Phase 3: Fix Auth/Login
- [x] Fix `NEXT_REDIRECT` handling in login page (no more `finally` block)
- [x] Personalize dashboard greeting with actual user name from profile API

## Phase 4: Add Onboarding Tutorial
- [x] Create `WelcomeTour.tsx` component with guided tour
- [x] Integrate into Dashboard, trigger on first visit

## Phase 5: Polish & Verify
- [x] Browser test full flow: signup → tutorial → all pages
- [x] Final walkthrough

## Phase 6: Button Fixes
- [x] Fix Welcome Tutorial not showing (failed file injection)
- [x] Fix Edit Button in Log Entry
- [x] Fix Notification Button in Header
- [x] Fix Profile Button in Header
- [x] Review all other clickable elements for functionality
