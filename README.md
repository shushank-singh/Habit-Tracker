# Aesthetic Habit Tracker Studio

An offline-first **React 18 + Vite Progressive Web App (PWA)** combining a print-accurate **270° circular A3 habit wheel** with per-day sub-tasks, Pomodoro focus sprints, analytics, cross-device Supabase cloud sync, and an AI Habit Coach.

---

## Features

- **Overview Dashboard (`/`)**: Hero completion metric, Weekly Insights, 12-month Year Consistency Heatmap, and quick access to every studio tool.
- **Interactive A3 Circular Habit Wheel (`/tracker`)**:
  - 10 daily habits, 10 weekly goals (5-week grid), 4 monthly goals, and 6 ruled notes.
  - 4-state cell tracking (`✓` Done, `✕` Missed, `❄️` Streak Shield, Blank), keyboard navigation, center progress & mood medallion, and day-end auto-cross.
- **Per-Day My Day Sub-Tasks**: Scoped per calendar `dateKey`; locks habit completion until all sub-tasks finish.
- **AI Habit Coach (`/ai-coach`)**: Science-based Atomic Habits builder, Today/Month summaries, and 1-click task/habit creation powered by DocuMind Ops with offline analytics fallback.
- **Pomodoro Focus Studio**: 15/25/45/60m sprints, live end-time readout, and auto-tick for linked tasks/habits.
- **Exports & Themes**: A4 Print/PDF, 300 DPI PNG, Vector SVG, 9:16 Story Recap card, JSON Backup/Restore, 5 curated color palettes, 3 desk themes (`light`, `sepia`, `dark`), Command Palette (`Ctrl/⌘ + K`), and first-run onboarding.

---

## Tech Stack

- **Frontend**: React 18, Vite 5, Plain CSS Design Tokens, `motion` (`motion/react`), `lucide-react`, `canvas-confetti`
- **Cloud & Auth**: `@supabase/supabase-js` (Google OAuth & Email Magic Link + Postgres RLS)
- **Offline**: Service Worker (`public/sw.js`), Web Manifest (`public/manifest.webmanifest`), `localStorage`
- **AI**: DocuMind Ops (`/api/ask`) + local offline coaching engine

---

## Setup & Local Development

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and add your Supabase credentials (optional — app runs 100% offline without them):
   ```env
   VITE_SUPABASE_URL=https://your-project-id.supabase.co
   VITE_SUPABASE_ANON_KEY=your-supabase-anon-public-key
   ```
3. Run `supabase_schema.sql` in your Supabase SQL Editor if enabling Cloud Sync.
4. Start dev server:
   ```bash
   npm run dev
   ```
5. Build for production:
   ```bash
   npm run build
   ```

---

## Deployment (GitHub Pages)

Pushing to `main` or `master` triggers `.github/workflows/deploy.yml`, which builds `dist/` and deploys to GitHub Pages. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in **Repository Settings → Secrets and variables → Actions** for Cloud Sync on the live URL.

---

## Screenshots & Demo

> Place captured screenshots and demo GIF inside `/docs/screenshots/`.

- Overview Dashboard: `docs/screenshots/overview.png`
- A3 Circular Habit Wheel: `docs/screenshots/tracker-wheel.png`
- AI Habit Coach: `docs/screenshots/ai-coach.png`
- Demo Walkthrough: `docs/screenshots/demo.gif`
