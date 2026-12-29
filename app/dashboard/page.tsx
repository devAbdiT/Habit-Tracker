"use client"

import React, { useState, useEffect, useCallback } from "react"
import Link from "next/link"
import { toast } from "sonner"
import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import {
  CheckCircle2,
  XCircle,
  MinusCircle,
  Circle,
  Flame,
  Plus,
  ArrowRight,
  AlertTriangle,
  RefreshCw,
  StickyNote,
} from "lucide-react"
import { AppShell } from "@/components/AppShell"
import { HeaderNav } from "@/components/HeaderNav"
import { WeeklySummaryCard } from "@/components/WeeklySummaryCard"
import { OverallStatsPanel } from "@/components/OverallStatsPanel"
import { DashboardSkeleton } from "@/components/DashboardSkeleton"
import { AddEditTaskModal, TaskFormData } from "@/components/AddEditTaskModal"
import { OnboardingModal } from "@/components/OnboardingModal"
import { EmptyState } from "@/components/EmptyState"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { TaskWithOccurrences } from "@/components/HabitMatrixTable"
import { Status, Category } from "@/lib/types"
import { formatDateKey } from "@/lib/date"
import { calculateStreaks } from "@/lib/streaks"

const CATEGORY_COLOR: Record<Category, string> = {
  HEALTH: "var(--cat-health)",
  WORK: "var(--cat-work)",
  LEARNING: "var(--cat-learning)",
  PERSONAL: "var(--cat-personal)",
}

function StatusIcon({ status }: { status: Status }) {
  // Status colors are reserved strictly for status indicators
  switch (status) {
    case Status.DONE:
      return <CheckCircle2 className="w-5 h-5 text-[var(--status-done)] fill-[var(--status-done)]/10" />
    case Status.MISSED:
      return <XCircle className="w-5 h-5 text-[var(--status-missed)] fill-[var(--status-missed)]/10" />
    case Status.SKIPPED:
      return <MinusCircle className="w-5 h-5 text-[var(--status-skipped)] fill-[var(--status-skipped)]/10" />
    case Status.PENDING:
    default:
      return <Circle className="w-5 h-5 text-[var(--status-pending)] stroke-[1.75]" />
  }
}

export default function DashboardPage() {
  const { data: session, status } = useSession()
  const router = useRouter()

  const todayKey = formatDateKey(new Date())
  const todayLabel = new Date().toLocaleDateString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
  })

  const [tasks, setTasks] = useState<TaskWithOccurrences[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [fetchError, setFetchError] = useState<string | null>(null)
  const [isAddModalOpen, setIsAddModalOpen] = useState(false)
  const [showOnboarding, setShowOnboarding] = useState(false)
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null)
  const [noteDraft, setNoteDraft] = useState("")
  const [isSavingNote, setIsSavingNote] = useState(false)

  useEffect(() => {
    if (status === "unauthenticated") {
      router.replace("/signin?callbackUrl=/dashboard")
    }
  }, [status, router])

  // Fetch the last 60 days so streaks and today's occurrence are both accurate
  const fetchDashboardTasks = useCallback(async () => {
    const start = new Date()
    start.setDate(start.getDate() - 60)
    const startKey = formatDateKey(start)

    try {
      const res = await fetch(`/api/tasks?start=${startKey}&end=${todayKey}`)
      if (res.status === 401) {
        router.replace("/signin?callbackUrl=/dashboard")
        return
      }
      if (!res.ok) throw new Error("Failed to load habits")
      const data = await res.json()
      setTasks(data)
      setFetchError(null)

      if (data.length === 0 && !localStorage.getItem("onboarding_complete")) {
        setShowOnboarding(true)
      }
    } catch {
      setFetchError("Could not load today's habits. Please try again.")
    } finally {
      setIsLoading(false)
    }
  }, [todayKey, router])

  useEffect(() => {
    if (status === "authenticated") {
      fetchDashboardTasks()
    }
  }, [status, fetchDashboardTasks])

  const handleToggleToday = async (
    taskId: string,
    occurrenceId: string,
    currentStatus: Status
  ) => {
    const cycle: Record<Status, Status> = {
      [Status.PENDING]: Status.DONE,
      [Status.DONE]: Status.MISSED,
      [Status.MISSED]: Status.SKIPPED,
      [Status.SKIPPED]: Status.PENDING,
    }
    const nextStatus = cycle[currentStatus] || Status.DONE

    // Optimistic UI update
    setTasks((prev) =>
      prev.map((t) =>
        t.id === taskId
          ? {
              ...t,
              occurrences: t.occurrences.map((o) =>
                o.id === occurrenceId ? { ...o, status: nextStatus } : o
              ),
            }
          : t
      )
    )

    if (nextStatus === Status.DONE) {
      toast.success("Marked as done!", { duration: 1800 })
    }

    try {
      const res = await fetch(`/api/occurrences/${occurrenceId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      })
      if (!res.ok) throw new Error("Update failed")
    } catch {
      toast.error("Failed to save. Please try again.")
      fetchDashboardTasks()
    }
  }

  const handleSaveTodayNote = async (taskId: string, occurrenceId: string) => {
    setIsSavingNote(true)
    try {
      const res = await fetch(`/api/occurrences/${occurrenceId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notes: noteDraft }),
      })
      if (!res.ok) throw new Error("Failed")
      const updated = await res.json()
      setTasks((prev) =>
        prev.map((t) =>
          t.id === taskId
            ? {
                ...t,
                occurrences: t.occurrences.map((o) =>
                  o.id === occurrenceId ? { ...o, notes: updated.notes } : o
                ),
              }
            : t
        )
      )
      setEditingNoteId(null)
      toast.success("Note saved!")
    } catch {
      toast.error("Failed to save note.")
    } finally {
      setIsSavingNote(false)
    }
  }

  const handleCreateTask = async (data: TaskFormData) => {
    const res = await fetch("/api/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    })

    if (res.ok) {
      toast.success(`Habit "${data.title}" created!`)
      localStorage.setItem("onboarding_complete", "1")
      setShowOnboarding(false)
      await fetchDashboardTasks()
    } else {
      const errData = await res.json().catch(() => ({}))
      toast.error(errData.error || "Could not create habit.")
    }
  }

  // Habits scheduled for today
  const todaysItems = tasks
    .map((task) => ({
      task,
      occurrence: task.occurrences.find((o) => o.date === todayKey) ?? null,
      streaks: calculateStreaks(task.occurrences, task),
    }))
    .filter((item) => item.occurrence !== null)

  const todayGoal = todaysItems.length
  const todayCompleted = todaysItems.filter(
    (item) => item.occurrence?.status === Status.DONE
  ).length

  const topStreaks = [...tasks]
    .map((task) => ({
      task,
      ...calculateStreaks(task.occurrences, task),
    }))
    .sort((a, b) => b.currentStreak - a.currentStreak)
    .slice(0, 5)

  const firstName = session?.user?.name?.split(" ")[0]

  return (
    <AppShell>
      <div className="min-h-screen flex flex-col bg-[var(--background)]">
        <HeaderNav onAddHabitClick={() => setIsAddModalOpen(true)} />

        {status === "loading" || status === "unauthenticated" || isLoading ? (
          <DashboardSkeleton />
        ) : (
          <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
            {/* Greeting */}
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-[var(--primary)]">
                  {todayLabel}
                </p>
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight mt-1">
                  {firstName ? `Welcome back, ${firstName}` : "Today's Focus"}
                </h1>
              </div>

              <div className="flex items-center gap-2">
                <Link href="/tracker">
                  <Button variant="outline" size="sm">
                    Open Tracker
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Button>
                </Link>
                <Button size="sm" onClick={() => setIsAddModalOpen(true)}>
                  <Plus className="w-4 h-4" />
                  Add Habit
                </Button>
              </div>
            </div>

            {/* AI Weekly Summary */}
            <div className="-mx-4">
              <WeeklySummaryCard />
            </div>

            {/* Error Banner */}
            {fetchError && (
              <div className="flex items-center gap-3 px-4 py-3 rounded-xl border border-[var(--border)] bg-[var(--card)] text-sm">
                <AlertTriangle className="w-4 h-4 text-[var(--primary)] shrink-0" />
                <span className="flex-1 text-[var(--muted-foreground)]">{fetchError}</span>
                <Button variant="outline" size="sm" onClick={fetchDashboardTasks}>
                  <RefreshCw className="w-3.5 h-3.5" />
                  Retry
                </Button>
              </div>
            )}

            {/* Main Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Today's Habits Checklist */}
              <div className="lg:col-span-2">
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
                    <div>
                      <CardTitle className="text-base">Today&apos;s Habits</CardTitle>
                      <p className="text-xs text-[var(--muted-foreground)] mt-1">
                        Click the status icon to cycle Done, Missed, Skipped, or Pending.
                      </p>
                    </div>
                    <Link
                      href="/habits"
                      className="text-xs font-medium text-[var(--primary)] hover:underline"
                    >
                      Manage
                    </Link>
                  </CardHeader>

                  <CardContent>
                    {tasks.length === 0 ? (
                      <EmptyState onAddTask={() => setIsAddModalOpen(true)} />
                    ) : todaysItems.length === 0 ? (
                      <div className="py-10 text-center text-sm text-[var(--muted-foreground)]">
                        No habits are scheduled for today. Check the{" "}
                        <Link href="/tracker" className="text-[var(--primary)] hover:underline font-medium">
                          Tracker
                        </Link>{" "}
                        to see upcoming days.
                      </div>
                    ) : (
                      <ul className="divide-y divide-[var(--border)]">
                        {todaysItems.map(({ task, occurrence, streaks }) => {
                          if (!occurrence) return null
                          const catColor = task.category
                            ? CATEGORY_COLOR[task.category]
                            : "var(--cat-personal)"

                          const isEditingNote = editingNoteId === occurrence.id

                          return (
                            <li key={task.id} className="py-3.5 space-y-2 group">
                              <div className="flex items-center gap-3">
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleToggleToday(task.id, occurrence.id, occurrence.status)
                                  }
                                  aria-label={`Toggle status for ${task.title}`}
                                  className="shrink-0 p-1 rounded-full hover:bg-[var(--muted)] transition-colors cursor-pointer"
                                >
                                  <StatusIcon status={occurrence.status} />
                                </button>

                                <div className="flex-1 min-w-0">
                                  <Link
                                    href={`/habits/${task.id}`}
                                    className="text-sm font-semibold text-[var(--foreground)] hover:underline truncate block"
                                  >
                                    {task.title}
                                  </Link>
                                  <div className="flex items-center gap-2 mt-0.5 text-xs text-[var(--muted-foreground)] flex-wrap">
                                    <span className="inline-flex items-center gap-1.5">
                                      <span
                                        className="w-2 h-2 rounded-full"
                                        style={{ backgroundColor: catColor }}
                                      />
                                      {task.category ?? "PERSONAL"}
                                    </span>
                                    {task.scheduledTime && <span>· {task.scheduledTime}</span>}
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setEditingNoteId(isEditingNote ? null : occurrence.id)
                                        setNoteDraft(occurrence.notes ?? "")
                                      }}
                                      className="inline-flex items-center gap-1 hover:text-[var(--foreground)] cursor-pointer"
                                      title={occurrence.notes ? "Edit note" : "Add note"}
                                    >
                                      <StickyNote className="w-3 h-3" />
                                      <span className="truncate max-w-[160px]">
                                        {occurrence.notes || "Add note"}
                                      </span>
                                    </button>
                                  </div>
                                </div>

                                {streaks.currentStreak > 0 && (
                                  <span
                                    className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full bg-[var(--accent)] text-[var(--primary)] shrink-0"
                                    title="Current streak"
                                  >
                                    <Flame className="w-3.5 h-3.5" />
                                    {streaks.currentStreak}d
                                  </span>
                                )}
                              </div>

                              {isEditingNote && (
                                <div className="flex items-center gap-2 pl-9">
                                  <input
                                    type="text"
                                    value={noteDraft}
                                    onChange={(e) => setNoteDraft(e.target.value)}
                                    onKeyDown={(e) => {
                                      if (e.key === "Enter") {
                                        e.preventDefault()
                                        handleSaveTodayNote(task.id, occurrence.id)
                                      }
                                    }}
                                    placeholder="Quick note for today..."
                                    className="flex-1 px-2.5 py-1.5 text-xs rounded-md border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--ring)]"
                                  />
                                  <Button
                                    type="button"
                                    size="sm"
                                    disabled={isSavingNote}
                                    onClick={() => handleSaveTodayNote(task.id, occurrence.id)}
                                  >
                                    Save
                                  </Button>
                                </div>
                              )}
                            </li>
                          )
                        })}
                      </ul>
                    )}
                  </CardContent>
                </Card>
              </div>

              {/* Right Column: Progress + Streaks */}
              <div className="space-y-6">
                <OverallStatsPanel goal={todayGoal} completed={todayCompleted} />

                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-xs font-bold tracking-widest uppercase text-[var(--muted-foreground)] flex items-center gap-2">
                      <Flame className="w-4 h-4 text-[var(--primary)]" />
                      Active Streaks
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {topStreaks.length === 0 ? (
                      <p className="text-xs text-[var(--muted-foreground)] italic">
                        No habits yet.
                      </p>
                    ) : (
                      <ul className="space-y-2.5">
                        {topStreaks.map(({ task, currentStreak, bestStreak }) => (
                          <li key={task.id} className="flex items-center justify-between gap-2 text-xs">
                            <Link
                              href={`/habits/${task.id}`}
                              className="truncate text-[var(--foreground)] hover:underline font-medium"
                            >
                              {task.title}
                            </Link>
                            <span className="shrink-0 text-[var(--muted-foreground)]">
                              <strong className="text-[var(--foreground)]">{currentStreak}d</strong>{" "}
                              <span className="opacity-75">(best {bestStreak}d)</span>
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </CardContent>
                </Card>
              </div>
            </div>
          </main>
        )}

        <AddEditTaskModal
          isOpen={isAddModalOpen}
          onClose={() => setIsAddModalOpen(false)}
          onSubmit={handleCreateTask}
        />

        {showOnboarding && (
          <OnboardingModal
            onComplete={handleCreateTask}
            onDismiss={() => {
              setShowOnboarding(false)
              localStorage.setItem("onboarding_complete", "1")
            }}
          />
        )}
      </div>
    </AppShell>
  )
}
