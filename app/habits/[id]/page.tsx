"use client"

import React, { useState, useEffect, useCallback } from "react"
import Link from "next/link"
import { useParams, useRouter } from "next/navigation"
import { useSession } from "next-auth/react"
import { toast } from "sonner"
import {
  ArrowLeft,
  Flame,
  Trophy,
  CheckCircle2,
  XCircle,
  MinusCircle,
  Circle,
  Edit2,
  AlertTriangle,
  RefreshCw,
  StickyNote,
} from "lucide-react"
import { AppShell } from "@/components/AppShell"
import { HeaderNav } from "@/components/HeaderNav"
import { StreakHeatmap } from "@/components/StreakHeatmap"
import { AddEditTaskModal, TaskFormData } from "@/components/AddEditTaskModal"
import { TaskWithOccurrences } from "@/components/HabitMatrixTable"
import { DashboardSkeleton } from "@/components/DashboardSkeleton"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Status, Category, Recurrence } from "@/lib/types"
import { calculateStreaks } from "@/lib/streaks"
import { formatDateKey } from "@/lib/date"

function StatusIcon({ status }: { status: Status }) {
  switch (status) {
    case Status.DONE:
      return <CheckCircle2 className="w-4 h-4 text-[var(--status-done)]" />
    case Status.MISSED:
      return <XCircle className="w-4 h-4 text-[var(--status-missed)]" />
    case Status.SKIPPED:
      return <MinusCircle className="w-4 h-4 text-[var(--status-skipped)]" />
    case Status.PENDING:
    default:
      return <Circle className="w-4 h-4 text-[var(--status-pending)]" />
  }
}

export default function HabitDetailPage() {
  const params = useParams<{ id: string }>()
  const id = params?.id
  const router = useRouter()
  const { status } = useSession()

  const [task, setTask] = useState<TaskWithOccurrences | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isEditOpen, setIsEditOpen] = useState(false)
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null)
  const [noteDraft, setNoteDraft] = useState("")
  const [isSavingNote, setIsSavingNote] = useState(false)

  useEffect(() => {
    if (status === "unauthenticated") {
      router.replace(`/signin?callbackUrl=/habits/${id}`)
    }
  }, [status, router, id])

  const fetchTask = useCallback(async () => {
    if (!id) return
    try {
      const res = await fetch(`/api/tasks/${id}`)
      if (res.status === 401) {
        router.replace(`/signin?callbackUrl=/habits/${id}`)
        return
      }
      if (res.status === 404) {
        setError("This habit could not be found.")
        return
      }
      if (!res.ok) throw new Error("Failed")
      const data = await res.json()
      setTask(data)
      setError(null)
    } catch {
      setError("Could not load habit details. Please try again.")
    } finally {
      setIsLoading(false)
    }
  }, [id, router])

  useEffect(() => {
    if (status === "authenticated") {
      fetchTask()
    }
  }, [status, fetchTask])

  const handleToggleOccurrence = async (occId: string, currentStatus: Status) => {
    if (!task) return
    const cycle: Record<Status, Status> = {
      [Status.PENDING]: Status.DONE,
      [Status.DONE]: Status.MISSED,
      [Status.MISSED]: Status.SKIPPED,
      [Status.SKIPPED]: Status.PENDING,
    }
    const nextStatus = cycle[currentStatus] || Status.DONE

    setTask((prev) =>
      prev
        ? {
            ...prev,
            occurrences: prev.occurrences.map((o) =>
              o.id === occId ? { ...o, status: nextStatus } : o
            ),
          }
        : prev
    )

    try {
      const res = await fetch(`/api/occurrences/${occId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      })
      if (!res.ok) throw new Error("Failed")
    } catch {
      toast.error("Failed to save status.")
      fetchTask()
    }
  }

  const handleSaveNote = async (occId: string) => {
    setIsSavingNote(true)
    try {
      const res = await fetch(`/api/occurrences/${occId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notes: noteDraft }),
      })
      if (!res.ok) throw new Error("Failed")
      const updated = await res.json()
      setTask((prev) =>
        prev
          ? {
              ...prev,
              occurrences: prev.occurrences.map((o) =>
                o.id === occId ? { ...o, notes: updated.notes } : o
              ),
            }
          : prev
      )
      setEditingNoteId(null)
      toast.success("Note saved!")
    } catch {
      toast.error("Failed to save note.")
    } finally {
      setIsSavingNote(false)
    }
  }

  const handleSaveEdit = async (data: TaskFormData) => {
    if (!task) return
    const res = await fetch(`/api/tasks/${task.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    })
    if (res.ok) {
      toast.success("Habit updated!")
      fetchTask()
    } else {
      toast.error("Failed to update habit.")
    }
  }

  const occurrences = task?.occurrences ?? []
  const doneCount = occurrences.filter((o) => o.status === Status.DONE).length
  const missedCount = occurrences.filter((o) => o.status === Status.MISSED).length
  const totalEvaluated = doneCount + missedCount
  const completionRate =
    totalEvaluated > 0 ? Math.round((doneCount / totalEvaluated) * 100) : null
  const rateColor =
    completionRate === null
      ? "var(--muted-foreground)"
      : completionRate >= 80
      ? "var(--threshold-high)"
      : completionRate >= 50
      ? "var(--threshold-mid)"
      : "var(--threshold-low)"

  const { currentStreak, bestStreak } = task
    ? calculateStreaks(occurrences, task)
    : { currentStreak: 0, bestStreak: 0 }

  return (
    <AppShell>
      <div className="min-h-screen flex flex-col bg-[var(--background)]">
        <HeaderNav />

        {status === "loading" || status === "unauthenticated" || isLoading ? (
          <DashboardSkeleton />
        ) : error || !task ? (
          <main className="flex-1 max-w-2xl w-full mx-auto px-4 py-16 text-center space-y-4">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-[var(--muted)] flex items-center justify-center">
              <AlertTriangle className="w-7 h-7 text-[var(--primary)]" />
            </div>
            <h1 className="text-xl font-bold">{error || "Habit not found"}</h1>
            <div className="flex items-center justify-center gap-3">
              <Button variant="outline" size="sm" onClick={fetchTask}>
                <RefreshCw className="w-3.5 h-3.5" />
                Retry
              </Button>
              <Link href="/habits">
                <Button size="sm">Back to Habits</Button>
              </Link>
            </div>
          </main>
        ) : (
          <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
            <Link
              href="/habits"
              className="inline-flex items-center gap-1.5 text-sm text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Habits
            </Link>

            {/* Title Header */}
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
                    {task.title}
                  </h1>
                  {task.category && <Badge>{task.category}</Badge>}
                  {task.archived && <Badge variant="secondary">Archived</Badge>}
                </div>
                <p className="text-sm text-[var(--muted-foreground)] mt-1">
                  {task.recurrence}
                  {task.scheduledTime ? ` · ${task.scheduledTime}` : ""} · Started{" "}
                  {new Date(task.startDate).toLocaleDateString()}
                </p>
              </div>
              <Button variant="outline" size="sm" onClick={() => setIsEditOpen(true)}>
                <Edit2 className="w-3.5 h-3.5" />
                Edit
              </Button>
            </div>

            {/* Stats Row */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <Card className="p-4">
                <p className="text-xs font-medium text-[var(--muted-foreground)]">
                  Completion Rate
                </p>
                <p className="text-2xl font-bold mt-1" style={{ color: rateColor }}>
                  {completionRate !== null ? `${completionRate}%` : "—"}
                </p>
              </Card>
              <Card className="p-4">
                <p className="text-xs font-medium text-[var(--muted-foreground)] flex items-center gap-1">
                  <Flame className="w-3.5 h-3.5 text-[var(--primary)]" /> Current Streak
                </p>
                <p className="text-2xl font-bold mt-1">{currentStreak}d</p>
              </Card>
              <Card className="p-4">
                <p className="text-xs font-medium text-[var(--muted-foreground)] flex items-center gap-1">
                  <Trophy className="w-3.5 h-3.5 text-[var(--primary)]" /> Best Streak
                </p>
                <p className="text-2xl font-bold mt-1">{bestStreak}d</p>
              </Card>
              <Card className="p-4">
                <p className="text-xs font-medium text-[var(--muted-foreground)]">
                  Done / Missed
                </p>
                <p className="text-2xl font-bold mt-1">
                  {doneCount} / {missedCount}
                </p>
              </Card>
            </div>

            {/* 26-Week Heatmap */}
            <Card>
              <CardHeader>
                <CardTitle className="text-sm font-bold uppercase tracking-widest text-[var(--muted-foreground)]">
                  Activity Heatmap (Last 26 Weeks)
                </CardTitle>
              </CardHeader>
              <CardContent>
                <StreakHeatmap
                  occurrences={occurrences}
                  weeks={26}
                  currentStreak={currentStreak}
                  bestStreak={bestStreak}
                />
              </CardContent>
            </Card>

            {/* Occurrence History */}
            <Card>
              <CardHeader>
                <CardTitle className="text-sm font-bold uppercase tracking-widest text-[var(--muted-foreground)]">
                  History
                </CardTitle>
              </CardHeader>
              <CardContent>
                {occurrences.length === 0 ? (
                  <p className="text-sm text-[var(--muted-foreground)] py-6 text-center">
                    No activity logged yet for this habit.
                  </p>
                ) : (
                  <ul className="divide-y divide-[var(--border)] max-h-[360px] overflow-y-auto">
                    {occurrences.slice(0, 60).map((occ) => {
                      const isEditingNote = editingNoteId === occ.id
                      return (
                        <li key={occ.id} className="py-3 space-y-2 text-sm">
                          <div className="flex items-center justify-between gap-3">
                            <div className="flex items-center gap-3 min-w-0">
                              <span className="font-mono text-xs text-[var(--muted-foreground)] shrink-0">
                                {occ.date}
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingNoteId(isEditingNote ? null : occ.id)
                                  setNoteDraft(occ.notes ?? "")
                                }}
                                className="inline-flex items-center gap-1 text-xs text-[var(--muted-foreground)] hover:text-[var(--foreground)] truncate cursor-pointer"
                                title={occ.notes ? "Edit note" : "Add note"}
                              >
                                <StickyNote className="w-3.5 h-3.5 shrink-0" />
                                <span className="truncate max-w-[200px] sm:max-w-[320px]">
                                  {occ.notes || "Add note"}
                                </span>
                              </button>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleToggleOccurrence(occ.id, occ.status)}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-[var(--border)] text-xs font-medium hover:bg-[var(--muted)] transition-colors cursor-pointer shrink-0"
                            >
                              <StatusIcon status={occ.status} />
                              {occ.status}
                            </button>
                          </div>

                          {isEditingNote && (
                            <div className="flex items-center gap-2 pl-0 sm:pl-20">
                              <input
                                type="text"
                                value={noteDraft}
                                onChange={(e) => setNoteDraft(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === "Enter") {
                                    e.preventDefault()
                                    handleSaveNote(occ.id)
                                  }
                                }}
                                placeholder="How did this day go?"
                                className="flex-1 px-2.5 py-1.5 text-xs rounded-md border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--ring)]"
                              />
                              <Button
                                type="button"
                                size="sm"
                                disabled={isSavingNote}
                                onClick={() => handleSaveNote(occ.id)}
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

            <AddEditTaskModal
              isOpen={isEditOpen}
              onClose={() => setIsEditOpen(false)}
              onSubmit={handleSaveEdit}
              initialData={{
                id: task.id,
                title: task.title,
                category: task.category || Category.PERSONAL,
                recurrence: (task.recurrence as Recurrence) || Recurrence.DAILY,
                repeatDays: task.repeatDays ?? [],
                scheduledTime: task.scheduledTime || "08:00 AM",
                startDate: formatDateKey(new Date(task.startDate)),
                emailReminderEnabled: task.emailReminderEnabled,
              }}
            />
          </main>
        )}
      </div>
    </AppShell>
  )
}
