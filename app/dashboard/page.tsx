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

const CATEGORY_META: Record<Category, { label: string; color: string }> = {
  HEALTH: { label: "Health", color: "var(--cat-health)" },
  WORK: { label: "Work", color: "var(--cat-work)" },
  LEARNING: { label: "Learning", color: "var(--cat-learning)" },
  PERSONAL: { label: "Personal", color: "var(--cat-personal)" },
}

const STATUS_LABEL: Record<Status, string> = {
  DONE: "Done",
  MISSED: "Missed",
  SKIPPED: "Skipped",
  PENDING: "Pending",
}

function StatusIcon({ status }: { status: Status }) {
  // Status colors are reserved strictly for status indicators paired with icons
  switch (status) {
    case Status.DONE:
      return <CheckCircle2 className="w-6 h-6 text-[var(--status-done)] fill-[var(--status-done)]/10" />
    case Status.MISSED:
      return <XCircle className="w-6 h-6 text-[var(--status-missed)] fill-[var(--status-missed)]/10" />
    case Status.SKIPPED:
      return <MinusCircle className="w-6 h-6 text-[var(--status-skipped)] fill-[var(--status-skipped)]/10" />
    case Status.PENDING:
    default:
      return <Circle className="w-6 h-6 text-[var(--status-pending)] stroke-[1.75]" />
  }
}

function getGreeting(): string {
  const hour = new Date().getHours()
  if (hour < 12) return "Good morning"
  if (hour < 18) return "Good afternoon"
  return "Good evening"
}

export default function DashboardPage() {
  const { data: session, status } = useSession()
  const router = useRouter()

  const todayKey = formatDateKey(new Date())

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

  // Fetch the last 60 days so streaks and today's occurrence stay accurate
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
    .slice(0, 4)

  const firstName = session?.user?.name?.split(" ")[0]

  return (
    <AppShell>
      <div className="min-h-screen flex flex-col bg-[var(--background)]">
        <HeaderNav
          pageTitle="Dashboard"
          onAddHabitClick={() => setIsAddModalOpen(true)}
        />

        {status === "loading" || status === "unauthenticated" || isLoading ? (
          <DashboardSkeleton />
        ) : (
          <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
            {/* Calm Greeting */}
            <div>
              <h2 className="text-2xl sm:text-[28px] font-semibold tracking-tight text-[var(--foreground)]">
                {getGreeting()}
                {firstName ? `, ${firstName}` : ""}
              </h2>
              <p className="text-sm text-[var(--muted-foreground)] mt-1 tabular-nums">
                {todayGoal > 0
                  ? `${todayCompleted} of ${todayGoal} ${todayGoal === 1 ? "habit" : "habits"} completed today`
                  : "No habits scheduled for today yet"}
              </p>
            </div>

            {/* Error Banner */}
            {fetchError && (
              <Card className="p-4 flex items-center gap-3">
                <AlertTriangle className="w-4 h-4 text-[var(--primary)] shrink-0" />
                <span className="flex-1 text-sm text-[var(--muted-foreground)]">
                  {fetchError}
                </span>
                <Button variant="outline" size="sm" onClick={fetchDashboardTasks}>
                  <RefreshCw className="w-3.5 h-3.5" />
                  Retry
                </Button>
              </Card>
            )}

            {/* Summary Row: Progress Ring + Current Streaks */}
            <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
              <div className="lg:col-span-3">
                <OverallStatsPanel
                  goal={todayGoal}
                  completed={todayCompleted}
                  showTrackerLink
                />
              </div>

              <Card className="lg:col-span-2 flex flex-col">
                <CardHeader className="pb-4">
                  <CardTitle className="flex items-center gap-2">
                    <Flame className="w-4 h-4 text-[var(--primary)]" />
                    Current streaks
                  </CardTitle>
                </CardHeader>
                <CardContent className="flex-1">
                  {topStreaks.length === 0 ? (
                    <p className="text-sm text-[var(--muted-foreground)]">
                      Start checking off habits to build your first streak.
                    </p>
                  ) : (
                    <ul className="space-y-3">
                      {topStreaks.map(({ task, currentStreak, bestStreak }) => (
                        <li
                          key={task.id}
                          className="flex items-center justify-between gap-3 text-sm"
                        >
                          <Link
                            href={`/habits/${task.id}`}
                            className="truncate text-[var(--foreground)] hover:underline font-medium"
                          >
                            {task.title}
                          </Link>
                          <span className="shrink-0 tabular-nums text-xs text-[var(--muted-foreground)]">
                            <strong className="text-sm font-semibold text-[var(--foreground)]">
                              {currentStreak}d
                            </strong>{" "}
                            (best {bestStreak}d)
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Today's Habits Checklist */}
            <Card>
              <CardHeader className="pb-4 flex flex-row items-center justify-between space-y-0">
                <div>
                  <CardTitle>Today&apos;s habits</CardTitle>
                  <p className="text-xs text-[var(--muted-foreground)] mt-1">
                    Click a circle to mark Done, Missed, Skipped, or Pending.
                  </p>
                </div>
                <Link
                  href="/habits"
                  className="text-sm font-medium text-[var(--primary)] hover:underline shrink-0"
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
                    <Link
                      href="/tracker"
                      className="text-[var(--primary)] hover:underline font-medium"
                    >
                      Tracker
                    </Link>{" "}
                    for upcoming days.
                  </div>
                ) : (
                  <ul className="divide-y divide-[var(--border)]">
                    {todaysItems.map(({ task, occurrence, streaks }) => {
                      if (!occurrence) return null
                      const catMeta =
                        CATEGORY_META[task.category ?? Category.PERSONAL]
                      const isEditingNote = editingNoteId === occurrence.id

                      return (
                        <li key={task.id} className="py-4 first:pt-1 last:pb-1 space-y-3">
                          <div className="flex items-center gap-3 sm:gap-4">
                            {/* Large 40x40 touch target for status icon */}
                            <button
                              type="button"
                              onClick={() =>
                                handleToggleToday(task.id, occurrence.id, occurrence.status)
                              }
                              aria-label={`${task.title}: ${STATUS_LABEL[occurrence.status]}. Click to change status.`}
                              title={`Status: ${STATUS_LABEL[occurrence.status]} (click to change)`}
                              className="w-10 h-10 shrink-0 rounded-full flex items-center justify-center hover:bg-[var(--muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] transition-colors cursor-pointer"
                            >
                              <StatusIcon status={occurrence.status} />
                            </button>

                            <div className="flex-1 min-w-0">
                              <Link
                                href={`/habits/${task.id}`}
                                className={`text-[15px] font-medium hover:underline truncate block ${
                                  occurrence.status === Status.DONE
                                    ? "text-[var(--muted-foreground)]"
                                    : "text-[var(--foreground)]"
                                }`}
                              >
                                {task.title}
                              </Link>
                              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1 text-xs text-[var(--muted-foreground)]">
                                <span className="inline-flex items-center gap-1.5">
                                  <span
                                    className="w-2 h-2 rounded-full"
                                    style={{ backgroundColor: catMeta.color }}
                                  />
                                  {catMeta.label}
                                </span>
                                {task.scheduledTime && (
                                  <span className="tabular-nums">{task.scheduledTime}</span>
                                )}
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingNoteId(isEditingNote ? null : occurrence.id)
                                    setNoteDraft(occurrence.notes ?? "")
                                  }}
                                  className="inline-flex items-center gap-1 hover:text-[var(--foreground)] transition-colors cursor-pointer"
                                >
                                  <StickyNote className="w-3.5 h-3.5" />
                                  <span className="truncate max-w-[200px]">
                                    {occurrence.notes || "Add note"}
                                  </span>
                                </button>
                              </div>
                            </div>

                            {streaks.currentStreak > 0 && (
                              <span
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[var(--accent)] text-[var(--primary)] text-xs font-semibold tabular-nums shrink-0"
                                title="Current streak"
                              >
                                <Flame className="w-3.5 h-3.5" />
                                {streaks.currentStreak}d
                              </span>
                            )}
                          </div>

                          {isEditingNote && (
                            <div className="flex items-center gap-2 pl-13 sm:pl-14">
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
                                className="flex-1 h-9 px-3 text-sm rounded-xl border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--ring)]"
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

            {/* Weekly AI Insight */}
            <WeeklySummaryCard />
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
