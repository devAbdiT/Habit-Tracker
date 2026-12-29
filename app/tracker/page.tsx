"use client"

import React, { useState, useEffect, useCallback, useMemo } from "react"
import Link from "next/link"
import { toast } from "sonner"
import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  AlertTriangle,
  RefreshCw,
} from "lucide-react"
import { AppShell } from "@/components/AppShell"
import { HeaderNav } from "@/components/HeaderNav"
import { HabitMatrixTable, TaskWithOccurrences, ColumnDay } from "@/components/HabitMatrixTable"
import { AddEditTaskModal, TaskFormData } from "@/components/AddEditTaskModal"
import { TaskDetailModal } from "@/components/TaskDetailModal"
import { DashboardSkeleton } from "@/components/DashboardSkeleton"
import { EmptyState } from "@/components/EmptyState"
import { Button } from "@/components/ui/button"
import { Status, Category, Recurrence } from "@/lib/types"
import { formatDateKey } from "@/lib/date"

type TrackerView = "Day" | "Week" | "Month" | "Year"

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]
const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
]
const MONTH_ABBR = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
]

function buildColumnsForView(view: TrackerView, anchorDate: Date): ColumnDay[] {
  const todayKey = formatDateKey(new Date())

  if (view === "Day") {
    const key = formatDateKey(anchorDate)
    return [
      {
        key,
        dayLabel: DAY_NAMES[anchorDate.getDay()],
        dateLabel: `${anchorDate.getDate()} ${MONTH_ABBR[anchorDate.getMonth()]}`,
        isToday: key === todayKey,
      },
    ]
  }

  if (view === "Week") {
    // Start week on Monday
    const monday = new Date(anchorDate)
    monday.setHours(0, 0, 0, 0)
    const offset = (monday.getDay() + 6) % 7
    monday.setDate(monday.getDate() - offset)

    return Array.from({ length: 7 }).map((_, i) => {
      const d = new Date(monday)
      d.setDate(monday.getDate() + i)
      const key = formatDateKey(d)
      return {
        key,
        dayLabel: DAY_NAMES[d.getDay()],
        dateLabel: `${d.getDate()} ${MONTH_ABBR[d.getMonth()]}`,
        isToday: key === todayKey,
      }
    })
  }

  if (view === "Month") {
    const year = anchorDate.getFullYear()
    const month = anchorDate.getMonth()
    const daysInMonth = new Date(year, month + 1, 0).getDate()

    return Array.from({ length: daysInMonth }).map((_, idx) => {
      const d = new Date(year, month, idx + 1)
      const key = formatDateKey(d)
      return {
        key,
        dayLabel: DAY_NAMES[d.getDay()],
        dateLabel: `${idx + 1}`,
        isToday: key === todayKey,
      }
    })
  }

  // Year view: 12 monthly columns
  const year = anchorDate.getFullYear()
  return MONTH_ABBR.map((label, idx) => {
    const mm = String(idx + 1).padStart(2, "0")
    return {
      key: `${year}-${mm}`,
      dayLabel: label,
      dateLabel: String(year),
      isToday:
        year === new Date().getFullYear() && idx === new Date().getMonth(),
    }
  })
}

export default function TrackerPage() {
  const { status } = useSession()
  const router = useRouter()

  const [view, setView] = useState<TrackerView>("Month")
  const [anchorDate, setAnchorDate] = useState(() => new Date())
  const [tasks, setTasks] = useState<TaskWithOccurrences[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [fetchError, setFetchError] = useState<string | null>(null)
  const [isAddModalOpen, setIsAddModalOpen] = useState(false)
  const [editingTask, setEditingTask] = useState<TaskFormData | null>(null)
  const [selectedTaskForDetail, setSelectedTaskForDetail] =
    useState<TaskWithOccurrences | null>(null)

  useEffect(() => {
    if (status === "unauthenticated") {
      router.replace("/signin?callbackUrl=/tracker")
    }
  }, [status, router])

  const columns = useMemo(
    () => buildColumnsForView(view, anchorDate),
    [view, anchorDate]
  )

  const rangeBounds = useMemo(() => {
    if (view === "Year") {
      const year = anchorDate.getFullYear()
      return { start: `${year}-01-01`, end: `${year}-12-31` }
    }
    return {
      start: columns[0].key,
      end: columns[columns.length - 1].key,
    }
  }, [view, anchorDate, columns])

  const fetchTasks = useCallback(async () => {
    try {
      const res = await fetch(
        `/api/tasks?start=${rangeBounds.start}&end=${rangeBounds.end}`
      )
      if (res.status === 401) {
        router.replace("/signin?callbackUrl=/tracker")
        return
      }
      if (!res.ok) throw new Error("Failed to load tracker data")
      const data = await res.json()
      setTasks(data)
      setFetchError(null)
    } catch {
      setFetchError("Could not load tracker data. Please try again.")
    } finally {
      setIsLoading(false)
    }
  }, [rangeBounds, router])

  useEffect(() => {
    if (status === "authenticated") {
      setIsLoading(true)
      fetchTasks()
    }
  }, [status, fetchTasks])

  const shiftPeriod = (direction: -1 | 1) => {
    const next = new Date(anchorDate)
    if (view === "Day") next.setDate(next.getDate() + direction)
    else if (view === "Week") next.setDate(next.getDate() + direction * 7)
    else if (view === "Month") next.setMonth(next.getMonth() + direction)
    else next.setFullYear(next.getFullYear() + direction)
    setAnchorDate(next)
  }

  const periodHeading = useMemo(() => {
    if (view === "Day") {
      return anchorDate.toLocaleDateString(undefined, {
        weekday: "short",
        month: "long",
        day: "numeric",
        year: "numeric",
      })
    }
    if (view === "Week") {
      return `${columns[0].dateLabel} – ${columns[columns.length - 1].dateLabel}, ${anchorDate.getFullYear()}`
    }
    if (view === "Month") {
      return `${MONTH_NAMES[anchorDate.getMonth()]} ${anchorDate.getFullYear()}`
    }
    return `${anchorDate.getFullYear()}`
  }, [view, anchorDate, columns])

  const handleToggleStatus = async (
    occurrenceId: string,
    currentStatus: Status,
    taskId: string
  ) => {
    const cycle: Record<Status, Status> = {
      [Status.PENDING]: Status.DONE,
      [Status.DONE]: Status.MISSED,
      [Status.MISSED]: Status.SKIPPED,
      [Status.SKIPPED]: Status.PENDING,
    }
    const nextStatus = cycle[currentStatus] || Status.DONE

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

    try {
      const res = await fetch(`/api/occurrences/${occurrenceId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      })
      if (!res.ok) throw new Error("Failed")
    } catch {
      toast.error("Failed to save. Please try again.")
      fetchTasks()
    }
  }

  const handleSaveTask = async (data: TaskFormData) => {
    if (editingTask?.id) {
      const res = await fetch(`/api/tasks/${editingTask.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      })
      if (res.ok) {
        toast.success("Habit updated!")
        fetchTasks()
      } else {
        toast.error("Failed to update habit.")
      }
    } else {
      const res = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      })
      if (res.ok) {
        toast.success(`Habit "${data.title}" created!`)
        fetchTasks()
      } else {
        toast.error("Failed to create habit.")
      }
    }
    setEditingTask(null)
  }

  const handleDeleteTask = async (taskId: string) => {
    if (!confirm("Are you sure you want to delete this habit?")) return
    const prev = tasks
    setTasks((curr) => curr.filter((t) => t.id !== taskId))
    try {
      const res = await fetch(`/api/tasks/${taskId}`, { method: "DELETE" })
      if (!res.ok) throw new Error("Delete failed")
      toast.success("Habit deleted.")
    } catch {
      toast.error("Failed to delete habit.")
      setTasks(prev)
    }
  }

  return (
    <AppShell>
      <div className="min-h-screen flex flex-col bg-[var(--background)]">
        <HeaderNav
          activeView={view}
          onViewChange={(v) => setView(v as TrackerView)}
          onAddHabitClick={() => {
            setEditingTask(null)
            setIsAddModalOpen(true)
          }}
        />

        {status === "loading" || status === "unauthenticated" || isLoading ? (
          <DashboardSkeleton />
        ) : (
          <main className="flex-1 p-4 sm:p-6 space-y-4 min-w-0">
            {/* Controls Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h1 className="text-2xl font-bold tracking-tight">Habit Tracker</h1>
                <p className="text-xs text-[var(--muted-foreground)] mt-0.5">
                  {periodHeading}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {/* Mobile / Compact View Switcher */}
                <div className="flex md:hidden rounded-lg border border-[var(--border)] bg-[var(--card)] p-0.5">
                  {(["Day", "Week", "Month", "Year"] as TrackerView[]).map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setView(v)}
                      className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                        view === v
                          ? "bg-[var(--primary)] text-[var(--primary-foreground)]"
                          : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                      }`}
                    >
                      {v}
                    </button>
                  ))}
                </div>

                {/* Period Navigation */}
                <div className="flex items-center gap-1">
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => shiftPeriod(-1)}
                    aria-label="Previous period"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setAnchorDate(new Date())}
                  >
                    Today
                  </Button>
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => shiftPeriod(1)}
                    aria-label="Next period"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </Button>
                </div>

                <Button
                  size="sm"
                  onClick={() => {
                    setEditingTask(null)
                    setIsAddModalOpen(true)
                  }}
                >
                  <Plus className="w-4 h-4" />
                  Add Habit
                </Button>
              </div>
            </div>

            {fetchError && (
              <div className="flex items-center gap-3 px-4 py-3 rounded-xl border border-[var(--border)] bg-[var(--card)] text-sm">
                <AlertTriangle className="w-4 h-4 text-[var(--primary)] shrink-0" />
                <span className="flex-1 text-[var(--muted-foreground)]">{fetchError}</span>
                <Button variant="outline" size="sm" onClick={fetchTasks}>
                  <RefreshCw className="w-3.5 h-3.5" />
                  Retry
                </Button>
              </div>
            )}

            {/* Matrix Table */}
            {view === "Year" ? (
              <div className="w-full overflow-x-auto rounded-xl border border-[var(--border)] bg-[var(--card)] shadow-xs">
                {tasks.length === 0 ? (
                  <EmptyState
                    onAddTask={() => {
                      setEditingTask(null)
                      setIsAddModalOpen(true)
                    }}
                  />
                ) : (
                  <table className="w-full text-left border-collapse min-w-[780px]">
                    <thead>
                      <tr className="border-b border-[var(--border)] bg-[var(--muted)]/50 text-[11px] font-semibold text-[var(--muted-foreground)]">
                        <th className="py-3 px-4 sticky left-0 z-10 bg-[var(--card)] border-r border-[var(--border)] w-[220px]">
                          Habit
                        </th>
                        {columns.map((col) => (
                          <th key={col.key} className="py-3 px-2 text-center">
                            {col.dayLabel}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border)] text-xs">
                      {tasks.map((task) => (
                        <tr key={task.id} className="hover:bg-[var(--muted)]/20">
                          <td className="py-3 px-4 font-semibold sticky left-0 z-10 bg-[var(--card)] border-r border-[var(--border)]">
                            <Link
                              href={`/habits/${task.id}`}
                              className="hover:underline truncate block max-w-[190px]"
                            >
                              {task.title}
                            </Link>
                          </td>
                          {columns.map((col) => {
                            const monthOccs = task.occurrences.filter((o) =>
                              o.date.startsWith(col.key)
                            )
                            const done = monthOccs.filter(
                              (o) => o.status === Status.DONE
                            ).length
                            const missed = monthOccs.filter(
                              (o) => o.status === Status.MISSED
                            ).length
                            const evaluated = done + missed
                            const pct =
                              evaluated > 0
                                ? Math.round((done / evaluated) * 100)
                                : null
                            const color =
                              pct === null
                                ? "var(--muted-foreground)"
                                : pct >= 80
                                ? "var(--threshold-high)"
                                : pct >= 50
                                ? "var(--threshold-mid)"
                                : "var(--threshold-low)"

                            return (
                              <td key={col.key} className="py-3 px-2 text-center">
                                {pct === null ? (
                                  <span className="text-[var(--muted-foreground)] opacity-50">
                                    —
                                  </span>
                                ) : (
                                  <span className="font-bold" style={{ color }}>
                                    {pct}%
                                  </span>
                                )}
                              </td>
                            )
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            ) : (
              <HabitMatrixTable
                tasks={tasks}
                columns={columns}
                daysInPeriod={columns.length}
                onToggleStatus={(occurrenceId, currentStatus, taskId) =>
                  handleToggleStatus(occurrenceId, currentStatus, taskId)
                }
                onSelectTask={(task) => setSelectedTaskForDetail(task)}
                onAddTask={() => {
                  setEditingTask(null)
                  setIsAddModalOpen(true)
                }}
                onEditTask={(task) => {
                  setEditingTask({
                    id: task.id,
                    title: task.title,
                    category: task.category || Category.PERSONAL,
                    recurrence: (task.recurrence as Recurrence) || Recurrence.DAILY,
                    repeatDays: task.repeatDays ?? [],
                    scheduledTime: task.scheduledTime || "08:00 AM",
                    startDate: formatDateKey(new Date(task.startDate)),
                    emailReminderEnabled: task.emailReminderEnabled,
                  })
                  setIsAddModalOpen(true)
                }}
                onDeleteTask={handleDeleteTask}
              />
            )}
          </main>
        )}

        <AddEditTaskModal
          isOpen={isAddModalOpen}
          onClose={() => {
            setIsAddModalOpen(false)
            setEditingTask(null)
          }}
          onSubmit={handleSaveTask}
          initialData={editingTask}
        />

        <TaskDetailModal
          task={selectedTaskForDetail}
          isOpen={Boolean(selectedTaskForDetail)}
          onClose={() => setSelectedTaskForDetail(null)}
        />
      </div>
    </AppShell>
  )
}
