import Link from "next/link"
import { auth } from "@/auth"
import {
  Sparkles,
  ArrowRight,
  CalendarCheck2,
  Flame,
  Bell,
  Wand2,
  CheckCircle2,
  XCircle,
  MinusCircle,
  Circle,
  Heart,
  Brain,
  BookOpen,
  Sun,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { ThemeToggle } from "@/components/ThemeToggle"

type PreviewStatus = "DONE" | "MISSED" | "SKIPPED" | "PENDING"

const PREVIEW_DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]

const PREVIEW_HABITS = [
  {
    title: "Morning Walk",
    time: "07:00 AM",
    category: "Health",
    color: "var(--cat-health)",
    icon: Heart,
    statuses: ["DONE", "DONE", "DONE", "DONE", "DONE", "SKIPPED", "PENDING"] as PreviewStatus[],
  },
  {
    title: "Deep Focus Block",
    time: "09:30 AM",
    category: "Work",
    color: "var(--cat-work)",
    icon: Brain,
    statuses: ["DONE", "DONE", "MISSED", "DONE", "DONE", "DONE", "PENDING"] as PreviewStatus[],
  },
  {
    title: "Read 20 Pages",
    time: "08:30 PM",
    category: "Learning",
    color: "var(--cat-learning)",
    icon: BookOpen,
    statuses: ["DONE", "DONE", "DONE", "SKIPPED", "DONE", "DONE", "PENDING"] as PreviewStatus[],
  },
  {
    title: "Evening Journal",
    time: "09:30 PM",
    category: "Personal",
    color: "var(--cat-personal)",
    icon: Sun,
    statuses: ["DONE", "MISSED", "DONE", "DONE", "DONE", "DONE", "PENDING"] as PreviewStatus[],
  },
]

const FEATURES = [
  {
    icon: CalendarCheck2,
    title: "Clear Habit Matrix",
    description:
      "See your whole month in one calm table. Click any day cell to cycle through Done, Missed, Skipped, or Pending.",
  },
  {
    icon: Flame,
    title: "Streaks & Heatmaps",
    description:
      "Spot patterns fast with automatic current and best streaks, plus a 26-week activity history for every habit.",
  },
  {
    icon: Wand2,
    title: "Natural Language Input",
    description:
      "Type a habit like \"study TypeScript every day at 7pm\" and Gemini fills in the title, category, and schedule.",
  },
  {
    icon: Bell,
    title: "Gentle Email Reminders",
    description:
      "Turn on reminders per habit so you get a helpful nudge when it's time — no noisy browser pop-ups required.",
  },
]

const STEPS = [
  {
    step: "1",
    title: "Add your habits",
    description:
      "Start small with 2–4 daily or weekly routines. Organize them under Health, Work, Learning, or Personal.",
  },
  {
    step: "2",
    title: "Check in each day",
    description:
      "Open your dashboard, click a cell to log progress, and review your weekly momentum without clutter.",
  },
  {
    step: "3",
    title: "Build steady consistency",
    description:
      "Click any habit to inspect its streak and heatmap, and read short AI-generated weekly insights.",
  },
]

function PreviewStatusIcon({ status }: { status: PreviewStatus }) {
  // Status colors are reserved strictly for these status indicator icons
  switch (status) {
    case "DONE":
      return (
        <CheckCircle2
          aria-label="Done"
          className="w-4 h-4 mx-auto text-[var(--status-done)] fill-[var(--status-done)]/10"
        />
      )
    case "MISSED":
      return (
        <XCircle
          aria-label="Missed"
          className="w-4 h-4 mx-auto text-[var(--status-missed)] fill-[var(--status-missed)]/10"
        />
      )
    case "SKIPPED":
      return (
        <MinusCircle
          aria-label="Skipped"
          className="w-4 h-4 mx-auto text-[var(--status-skipped)] fill-[var(--status-skipped)]/10"
        />
      )
    case "PENDING":
    default:
      return (
        <Circle
          aria-label="Pending"
          className="w-4 h-4 mx-auto text-[var(--status-pending)] stroke-[1.5]"
        />
      )
  }
}

export default async function LandingPage() {
  const session = await auth()
  const isSignedIn = Boolean(session?.user)

  return (
    <div className="min-h-screen flex flex-col bg-[var(--background)] text-[var(--foreground)]">
      {/* Top Navbar */}
      <header className="w-full border-b border-[var(--border)] bg-[var(--card)]/90 backdrop-blur-sm sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5 hover:opacity-90 transition-opacity">
            <div className="w-8 h-8 rounded-lg bg-[var(--primary)] text-[var(--primary-foreground)] flex items-center justify-center shadow-xs">
              <Sparkles className="w-4 h-4" />
            </div>
            <span className="font-bold text-lg tracking-tight">Serene Habit</span>
          </Link>

          <div className="flex items-center gap-2 sm:gap-3">
            <ThemeToggle />
            {isSignedIn ? (
              <Link href="/dashboard">
                <Button size="sm">
                  Go to Dashboard
                  <ArrowRight className="w-3.5 h-3.5" />
                </Button>
              </Link>
            ) : (
              <>
                <Link href="/signin">
                  <Button variant="ghost" size="sm">
                    Log in
                  </Button>
                </Link>
                <Link href="/signup">
                  <Button size="sm">Sign up</Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-16 pb-12 sm:pt-24 sm:pb-16 text-center">
          <Badge className="mb-5 px-3 py-1">Calm, consistent daily rhythms</Badge>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight max-w-3xl mx-auto leading-[1.1]">
            Build habits that stick,{" "}
            <span className="text-[var(--primary)]">one quiet day</span> at a time.
          </h1>
          <p className="mt-5 text-base sm:text-lg text-[var(--muted-foreground)] max-w-2xl mx-auto leading-relaxed">
            Serene Habit gives you a clean monthly matrix, gentle reminders, and
            honest progress insights so you can focus on showing up — not juggling apps.
          </p>

          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
            {isSignedIn ? (
              <Link href="/dashboard">
                <Button size="lg">
                  Open your dashboard
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
            ) : (
              <>
                <Link href="/signup">
                  <Button size="lg">
                    Get started free
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                </Link>
                <Link href="/signin">
                  <Button variant="outline" size="lg">
                    Log in to your account
                  </Button>
                </Link>
              </>
            )}
          </div>
        </section>

        {/* Table Preview Section */}
        <section className="max-w-5xl mx-auto px-4 sm:px-6 pb-20">
          <Card className="overflow-hidden border-[var(--border)] shadow-sm">
            <div className="px-4 sm:px-6 py-3.5 border-b border-[var(--border)] bg-[var(--muted)]/50 flex items-center justify-between gap-2">
              <div className="text-xs font-bold tracking-widest uppercase text-[var(--muted-foreground)]">
                Habit Matrix Preview
              </div>
              <div className="flex items-center gap-3 text-[11px] text-[var(--muted-foreground)]">
                <span className="inline-flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[var(--status-done)]" /> Done
                </span>
                <span className="hidden sm:inline-flex items-center gap-1">
                  <XCircle className="w-3.5 h-3.5 text-[var(--status-missed)]" /> Missed
                </span>
                <span className="hidden sm:inline-flex items-center gap-1">
                  <MinusCircle className="w-3.5 h-3.5 text-[var(--status-skipped)]" /> Skipped
                </span>
                <span className="inline-flex items-center gap-1">
                  <Circle className="w-3.5 h-3.5 text-[var(--status-pending)]" /> Pending
                </span>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[580px]">
                <thead>
                  <tr className="border-b border-[var(--border)] bg-[var(--muted)]/20 text-[11px] font-semibold text-[var(--muted-foreground)]">
                    <th className="py-3 px-4 sm:px-6 w-[230px]">Habit / Category</th>
                    {PREVIEW_DAYS.map((day, idx) => (
                      <th
                        key={day}
                        className={`py-3 px-2 text-center ${
                          idx === 6 ? "text-[var(--primary)] bg-[var(--accent)]/40" : ""
                        }`}
                      >
                        {day}
                        {idx === 6 && <div className="text-[9px] font-bold">Today</div>}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {PREVIEW_HABITS.map((habit) => {
                    const Icon = habit.icon
                    return (
                      <tr key={habit.title} className="hover:bg-[var(--muted)]/20 transition-colors">
                        <td className="py-3.5 px-4 sm:px-6">
                          <div className="flex items-center gap-3">
                            <div
                              className="w-7 h-7 rounded-full flex items-center justify-center shrink-0"
                              style={{ backgroundColor: habit.color }}
                            >
                              <Icon className="w-3.5 h-3.5 text-white" />
                            </div>
                            <div className="min-w-0">
                              <div className="text-sm font-semibold text-[var(--foreground)] truncate">
                                {habit.title}
                              </div>
                              <div className="text-[11px] text-[var(--muted-foreground)]">
                                {habit.category} · {habit.time}
                              </div>
                            </div>
                          </div>
                        </td>
                        {habit.statuses.map((st, idx) => (
                          <td
                            key={`${habit.title}-${idx}`}
                            className={`py-3.5 px-2 text-center ${
                              idx === 6 ? "bg-[var(--accent)]/20" : ""
                            }`}
                          >
                            <PreviewStatusIcon status={st} />
                          </td>
                        ))}
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        </section>

        {/* Features Section */}
        <section className="border-t border-[var(--border)] bg-[var(--card)]/50 py-16 sm:py-20">
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <div className="text-center max-w-2xl mx-auto mb-12">
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
                Everything you need, nothing in your way
              </h2>
              <p className="mt-3 text-sm sm:text-base text-[var(--muted-foreground)]">
                Thoughtful tools designed to keep your routine calm, readable, and easy to maintain.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {FEATURES.map(({ icon: Icon, title, description }) => (
                <Card key={title} className="h-full">
                  <CardHeader className="pb-3">
                    <div className="w-10 h-10 rounded-lg bg-[var(--accent)] text-[var(--primary)] flex items-center justify-center mb-3">
                      <Icon className="w-5 h-5" />
                    </div>
                    <CardTitle className="text-base">{title}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-[var(--muted-foreground)] leading-relaxed">
                      {description}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* How It Works Section */}
        <section className="max-w-5xl mx-auto px-4 sm:px-6 py-16 sm:py-20">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">How it works</h2>
            <p className="mt-3 text-sm sm:text-base text-[var(--muted-foreground)]">
              Three simple steps from idea to lasting habit.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {STEPS.map(({ step, title, description }) => (
              <div
                key={step}
                className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-6 space-y-3"
              >
                <div className="w-8 h-8 rounded-full bg-[var(--primary)] text-[var(--primary-foreground)] flex items-center justify-center text-sm font-bold">
                  {step}
                </div>
                <h3 className="text-base font-semibold">{title}</h3>
                <p className="text-sm text-[var(--muted-foreground)] leading-relaxed">
                  {description}
                </p>
              </div>
            ))}
          </div>

          {/* Bottom CTA */}
          <div className="mt-14 text-center rounded-2xl border border-[var(--border)] bg-[var(--card)] p-8 sm:p-10">
            <h3 className="text-xl sm:text-2xl font-bold tracking-tight">
              Ready to build calmer habits?
            </h3>
            <p className="mt-2 text-sm text-[var(--muted-foreground)] max-w-md mx-auto">
              Create your free account in seconds and start tracking today.
            </p>
            <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link href={isSignedIn ? "/dashboard" : "/signup"}>
                <Button size="lg">
                  {isSignedIn ? "Go to Dashboard" : "Create free account"}
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
              {!isSignedIn && (
                <Link href="/signin">
                  <Button variant="outline" size="lg">
                    Log in
                  </Button>
                </Link>
              )}
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-[var(--border)] bg-[var(--card)] py-6">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[var(--muted-foreground)]">
          <div className="flex items-center gap-2">
            <Sparkles className="w-3.5 h-3.5 text-[var(--primary)]" />
            <span>© 2026 Serene Habit. Stay Mindful.</span>
          </div>
          <nav className="flex items-center gap-6">
            <Link href="/signin" className="hover:text-[var(--foreground)] transition-colors">
              Log in
            </Link>
            <Link href="/signup" className="hover:text-[var(--foreground)] transition-colors">
              Sign up
            </Link>
            <Link href="/dashboard" className="hover:text-[var(--foreground)] transition-colors">
              Dashboard
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  )
}
