# Serene Habit Tracker

A modern, full-stack habit tracker built with Next.js. Features a daily tracking matrix, interactive streak heatmaps, automated email reminders, and detailed analytics to help you build better routines.

## 🚀 Features

- **Habit Matrix Table:** High-density spreadsheet-like view for checking off daily habits.
- **Streak Heatmaps:** Visualize your consistency over time, similar to GitHub contributions.
- **Automated Email Reminders:** Sent via Resend to keep you on track.
- **Auto-Fail Cron Job:** Automatically marks habits as "missed" at the end of the day if not completed.
- **Google & Credentials Auth:** Secure login powered by Auth.js (NextAuth v5).
- **Comprehensive Analytics:** Track consistency scores and category distributions.

## 🛠 Tech Stack

- **Framework:** Next.js 15 (App Router)
- **Styling:** Tailwind CSS & Lucide Icons
- **Database:** PostgreSQL (hosted on Neon Serverless)
- **ORM:** Prisma
- **Authentication:** Auth.js (NextAuth v5)
- **Emails:** Resend API
- **Testing:** Vitest

## 💻 Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/devAbdiT/Habit-Tracker.git
cd Habit-Tracker
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure Environment Variables

Rename `.env.example` to `.env` and fill in your keys:

```bash
# Database
DATABASE_URL="postgresql://user:password@hostname.neon.tech/neondb?sslmode=require&connect_timeout=15"

# Auth.js
AUTH_SECRET="your-generated-secret"
NEXTAUTH_URL="http://localhost:3000"

# Google Auth
AUTH_GOOGLE_ID="your-google-client-id"
AUTH_GOOGLE_SECRET="your-google-client-secret"

# Resend Emails
RESEND_API_KEY="your-resend-key"
```

### 4. Sync Database Schema

Push the Prisma schema to your Neon database to create the necessary tables:

```bash
npx prisma db push
npx prisma generate
```

### 5. Run the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser to start tracking your habits!

## ⏰ Setting up the Cron Job

For the auto-fail and reminder features to work in production, you must set up an external cron service (like Vercel Cron, GitHub Actions, or cron-job.org) to hit the following endpoints:
- `GET /api/cron/check-reminders` (Runs hourly or daily depending on your reminder needs)
- `GET /api/cron/auto-fail` (Run daily at `11:59 PM` to finalize the day's habits)

## 📄 License

This project is licensed under the MIT License.
