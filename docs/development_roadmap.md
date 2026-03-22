# TimeAudit Development Roadmap

## Project Overview
TimeAudit is an AI-powered time tracking application with automatic activity classification, beautiful analytics, and seamless team collaboration.

## Tech Stack
- **Framework**: Next.js 16 (App Router)
- **Styling**: Tailwind CSS v4 + shadcn/ui (Base Nova)
- **Database**: Supabase (PostgreSQL)
- **Auth**: Supabase Auth
- **AI**: Anthropic Claude API
- **Payments**: Stripe
- **Email**: Resend
- **State**: Zustand

## Color Theme
- Primary: Cyan (#06b6d4)
- Secondary: Blue (#3b82f6)
- Accent: Sky (#0ea5e9)
- Background: Slate gradient

## Phase 1: Infrastructure (Critical)
- [x] Supabase client configuration
- [x] Database schema
- [x] TypeScript types
- [x] Environment variables

## Phase 2: Authentication
- [x] Login page
- [x] Signup page
- [x] OAuth integration
- [x] Protected routes

## Phase 3: Core Features
- [x] Dashboard with cyan/bluish theme
- [x] Time entry management
- [x] Category management
- [x] Timer functionality
- [x] Responsive design

## Phase 4: AI Features
- [x] Natural language time entry
- [x] Auto-classification
- [x] Smart suggestions

## Phase 5: Payments & Polish
- [x] Stripe integration
- [x] Pro plan features
- [x] Marketing pages

## Database Schema

### profiles
- id (uuid, pk)
- email (text)
- full_name (text)
- avatar_url (text)
- timezone (text)
- onboarded (boolean)
- plan (text: 'free' | 'pro')
- created_at (timestamp)

### categories
- id (uuid, pk)
- user_id (uuid, fk)
- name (text)
- color (text)
- icon (text)
- is_default (boolean)
- created_at (timestamp)

### time_entries
- id (uuid, pk)
- user_id (uuid, fk)
- title (text)
- description (text)
- start_time (timestamp)
- end_time (timestamp)
- duration (integer)
- category_id (uuid, fk)
- tags (text[])
- is_running (boolean)
- source (text)
- created_at (timestamp)
