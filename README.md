# Serene Habit

A calm, mindful habit tracker built with Next.js 16 (App Router), TypeScript, Tailwind CSS v4, Prisma, PostgreSQL, NextAuth v5, Recharts, Sonner, Resend, and Gemini.

## What Actually Works

### Pages
- **`/`** — Public landing page with hero, habit matrix preview, features, how it works, sign up / log in buttons, dark mode toggle, and footer.
- **`/signin`, `/signup`, `/forgot-password`, `/reset-password`** — Email/password authentication, Google OAuth, and email-based password reset using one-time SHA-256-hashed tokens stored in `VerificationToken`.
- **`/dashboard`** — Today's habits checklist (cycle `PENDING` → `DONE` → `MISSED` → `SKIPPED`), inline daily notes, today's progress ring, active streaks, and AI weekly summary.
- **`/tracker`** — Habit matrix with **Day**, **Week**, **Month**, and **Year** views, period navigation, and a quick habit detail modal.
- **`/habits`** — Create, edit, search, filter (category + active/archived), archive/restore, delete habits, and export CSV.
- **`/habits/[id]`** — Single-habit completion rate, current/best streak, 26-week activity heatmap, edit modal, and history list with inline daily notes.
- **`/goals`** — Weekly, monthly, and yearly goals linked to habits with threshold-colored progress bars (`≥80%`, `50–79%`, `<50%`).
- **`/analytics`** — Real consistency score and week-over-week change (or `"No data yet"`), category distribution chart, daily/weekly/monthly completion breakdowns, and per-habit table.
- **`/settings`** — Edit display name, change password (for Credentials accounts), light/dark theme toggle, per-user timezone (with browser auto-detect), email reminder & notification toggles, browser notification permission/test, and CSV export.

### Scheduling & AI
- **Chosen weekdays**: Habits support `repeatDays` (`0` = Sun … `6` = Sat). Leave empty to use the standard `DAILY` / `WEEKLY` / `MONTHLY` / `YEARLY` recurrence rule.
- **Skip-safe streaks**: `SKIPPED` days preserve your current streak without incrementing it. Today's `PENDING` day does not break an active streak.
- **Per-user timezone**: Stored on `User.timezone` (IANA string, default `UTC`) and used for analytics, streaks, goals, auto-fail, and email reminders.
- **Natural-language habit input**: `/api/ai/parse-task` parses plain-English habit descriptions using Gemini with automatic model fallback (`gemini-3.8-flash` → `gemini-flash-latest` → `gemini-2.5-flash-lite`) and validates categories against the Prisma enum (`HEALTH`, `WORK`, `LEARNING`, `PERSONAL`).
- **Browser notifications**: Uses the browser Notification API to alert on due pending habits while the app tab is open.

### Known Limitations
- **Browser notifications** fire via a 1-minute in-tab checker (`ReminderChecker`) while Serene Habit is open — there is no background service worker Web Push subscription yet.
- **Email sending** uses Resend's default sender (`reminders@resend.dev`) in code; replace it with your verified domain before sending to arbitrary external addresses in production.
- **AI weekly summary cache** is held in memory (`globalThis.weeklySummaryCache`), so it resets across serverless cold starts.

## Local Development

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Configure environment variables**
   Copy `.env.example` to `.env` and fill in your values:
   - `DATABASE_URL` (PostgreSQL connection string)
   - `AUTH_SECRET` (random 32-byte hex secret)
   - `NEXTAUTH_URL` and `NEXT_PUBLIC_APP_URL` (`http://localhost:3000` locally)
   - `AUTH_GOOGLE_ID` and `AUTH_GOOGLE_SECRET` (optional, for Google OAuth)
   - `GEMINI_API_KEY` (for natural-language parsing and weekly summaries)
   - `RESEND_API_KEY` (for reminder and password-reset emails)
   - `CRON_SECRET` (required bearer token for `/api/cron/*` routes)

3. **Sync the database & generate Prisma Client**
   ```bash
   npx prisma db push
   npx prisma generate
   ```

4. **Optional: seed demo data**
   ```bash
   npm run db:seed
   ```
   Creates demo user `demo@serenehabit.local` / `demo1234` with 4 sample habits and 14 days of history.

5. **Start the dev server**
   ```bash
   npm run dev
   ```

## Tests & Checks

```bash
npx vitest run     # Unit tests for dates, recurrence, and streaks
npm run lint       # ESLint
npm run build      # Prisma generate + Next.js production build
```

## Deploying to Vercel (Including Cron Jobs)

1. **Push your repository** to GitHub, GitLab, or Bitbucket and import it in Vercel.
2. **Add a PostgreSQL database** (e.g. Neon or Vercel Postgres) and push the schema:
   ```bash
   npx prisma db push
   ```
3. **Set Environment Variables** in Vercel Project Settings → *Environment Variables*:
   - `DATABASE_URL`
   - `AUTH_SECRET`
   - `NEXTAUTH_URL` (your production URL, e.g. `https://your-app.vercel.app`)
   - `NEXT_PUBLIC_APP_URL` (same production URL)
   - `AUTH_GOOGLE_ID` / `AUTH_GOOGLE_SECRET` (optional)
   - `GEMINI_API_KEY`
   - `RESEND_API_KEY`
   - `CRON_SECRET` (generate a strong random secret — Vercel automatically sends it as `Authorization: Bearer <CRON_SECRET>` to cron endpoints)
4. **Configure Cron Jobs**:
   This repository includes [vercel.json](./vercel.json) configured with **daily** schedules compatible with the Vercel Hobby plan:
   - `/api/cron/auto-fail` — runs daily (`0 0 * * *` UTC) to mark overdue `PENDING` habits strictly before each user's local today as `MISSED`.
   - `/api/cron/check-reminders` — runs daily (`0 6 * * *` UTC) to send due email reminders in each user's local timezone.

   > **Want more frequent reminders?** On Vercel Pro, change the schedules to `0 * * * *` (hourly) and `*/15 * * * *` (every 15 min). On Hobby, you can trigger those endpoints on any schedule from an external cron service (e.g. cron-job.org or GitHub Actions) sending `Authorization: Bearer <CRON_SECRET>`.
5. **Deploy** and verify `/api/cron/auto-fail` returns `401 Unauthorized` without the bearer token.
