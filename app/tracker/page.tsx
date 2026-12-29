"use client"

import React, { useState, useEffect, useCallback, useMemo } from "react"
import Link from "next/link"
import { toast } from "sonner"
import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import {
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
  RefreshCw,
  CheckCircle2,
  XCircle,
  MinusCircle,
  Circle,
} from "lucide-react"
import { AppShell } from "@/components/AppShell"
import { HeaderNav } from "@/components/HeaderNav"
import { HabitMatrixTable, TaskWithOccurrences, ColumnDay } from "@/components/HabitMatrixTable"
import { AddEditTaskModal, TaskFormData } from "@/components/AddEditTaskModal"
import { TaskDetailModal } from "@/components/TaskDetailModal"
import { DashboardSkeleton } from "@/components/DashboardSkeleton"
import { EmptyState } from "@/components/EmptyState"
import { Card } from "@/components/ui/card"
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
        dateLabel: `${anchorDate.getDate()}`,
        isToday: key === todayKey,
      },
    ]
  }

  if (view === "Week") {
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
        dateLabel: `${d.getDate()}`,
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

  // Default to Week view on phones so cells remain large and easy to tap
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
    if (typeof window !== "undefined" && window.innerWidth < 768) {
      setView("Week")
    }
  }, [])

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
        weekday: "long",
        month: "long",
        day: "numeric",
        year: "numeric",
      })
    }
    if (view === "Week") {
      return `Week of ${columns[0].key}`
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
          pageTitle="Tracker"
          activeView={view}
          onViewChange={(v) => setView(v === "Today" ? "Day" : (v as TrackerView))}
          onAddHabitClick={() => {
            setEditingTask(null)
            setIsAddModalOpen(true)
          }}
        />

        {status === "loading" || status === "unauthenticated" || isLoading ? (
          <DashboardSkeleton />
        ) : (
          <main className="flex-1 p-4 sm:p-6 lg:p-8 space-y-6 min-w-0">
            {/* Period Controls */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-[var(--foreground)]">
                  {periodHeading}
                </h2>
                <p className="text-sm text-[var(--muted-foreground)] mt-0.5">
                  Click any cell to cycle Done, Missed, Skipped, or Pending.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {/* Mobile / Tablet View Switcher */}
                <div className="flex lg:hidden rounded-xl border border-[var(--border)] bg-[var(--card)] p-1">
                  {(["Day", "Week", "Month", "Year"] as TrackerView[]).map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setView(v)}
                      className={`px-3 py-1 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                        view === v
                          ? "bg-[var(--primary)] text-[var(--primary-foreground)]"
                          : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                      }`}
                    >
                      {v}
                    </button>
                  ))}
                </div>

                {/* Period Prev / Today / Next */}
                <div className="flex items-center gap-1.5">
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
              </div>
            </div>

            {fetchError && (
              <Card className="p-4 flex items-center gap-3">
                <AlertTriangle className="w-4 h-4 text-[var(--primary)] shrink-0" />
                <span className="flex-1 text-sm text-[var(--muted-foreground)]">{fetchError}</span>
                <Button variant="outline" size="sm" onClick={fetchTasks}>
                  <RefreshCw className="w-3.5 h-3.5" />
                  Retry
                </Button>
              </Card>
            )}

            {/* View Body */}
            {view === "Day" ? (
              <Card className="overflow-hidden">
                {tasks.length === 0 ? (
                  <EmptyState
                    onAddTask={() => {
                      setEditingTask(null)
                      setIsAddModalOpen(true)
                    }}
                  />
                ) : (
                  <ul className="divide-y divide-[var(--border)]">
                    {tasks.map((task) => {
                      const dayKey = columns[0].key
                      const occ = task.occurrences.find((o) => o.date === dayKey)
                      const statusLabel = occ
                        ? occ.status.charAt(0) + occ.status.slice(1).toLowerCase()
                        : "Not scheduled"
                      const statusIcon = (() => {
                        if (!occ) return <Circle className="w-5 h-5 text-[var(--muted-foreground)] opacity-30" />
                        switch (occ.status) {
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
                      })()

                      return (
                        <li key={task.id} className="p-4 sm:px-6 flex items-center justify-between gap-4">
                          <button
                            type="button"
                            onClick={() => setSelectedTaskForDetail(task)}
                            className="text-left min-w-0 flex-1 cursor-pointer group"
                          >
                            <p className="text-[15px] font-medium text-[var(--foreground)] truncate group-hover:underline">
                              {task.title}
                            </p>
                            {task.scheduledTime && (
                              <p className="text-xs text-[var(--muted-foreground)] tabular-nums mt-0.5">
                                {task.scheduledTime}
                              </p>
                            )}
                          </button>

                          {occ ? (
                            <button
                              type="button"
                              onClick={() => handleToggleStatus(occ.id, occ.status, task.id)}
                              className="inline-flex items-center gap-2 h-10 px-3.5 rounded-xl border border-[var(--border)] bg-[var(--background)] hover:bg-[var(--muted)] text-sm font-medium transition-colors cursor-pointer shrink-0"
                            >
                              {statusIcon}
                              <span>{statusLabel}</span>
                            </button>
                          ) : (
                            <span className="text-xs text-[var(--muted-foreground)] shrink-0">
                              Not scheduled
                            </span>
                          )}
                        </li>
                      )
                    })}
                  </ul>
                )}
              </Card>
            ) : view === "Year" ? (
              <div className="w-full overflow-x-auto max-h-[70vh] rounded-2xl border border-[var(--border)] bg-[var(--card)] shadow-[var(--shadow-soft)]">
                {tasks.length === 0 ? (
                  <EmptyState
                    onAddTask={() => {
                      setEditingTask(null)
                      setIsAddModalOpen(true)
                    }}
                  />
                ) : (
                  <table className="w-full text-left border-collapse min-w-[780px]">
                    <thead className="sticky top-0 z-20 bg-[var(--card)]">
                      <tr className="border-b border-[var(--border)] text-xs font-medium text-[var(--muted-foreground)]">
                        <th className="py-3.5 px-5 sticky left-0 z-30 bg-[var(--card)] border-r border-[var(--border)] w-[240px]">
                          Habit
                        </th>
                        {columns.map((col) => (
                          <th
                            key={col.key}
                            className={`py-3.5 px-2 text-center ${
                              col.isToday ? "bg-[var(--accent)] text-[var(--primary)] font-semibold" : ""
                            }`}
                          >
                            {col.dayLabel}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border)] text-sm">
                      {tasks.map((task) => (
                        <tr key={task.id} className="hover:bg-[var(--muted)]/25">
                          <td className="py-3.5 px-5 font-medium sticky left-0 z-10 bg-[var(--card)] border-r border-[var(--border)]">
                            <Link
                              href={`/habits/${task.id}`}
                              className="hover:underline truncate block max-w-[200px]"
                            >
                              {task.title}
                            </Link>
                          </td>
                          {columns.map((col) => {
                            const monthOccs = task.occurrences.filter((o) =>
                              o.date.startsWith(col.key)
                            )
                            const done = monthOccs.filter((o) => o.status === Status.DONE).length
                            const missed = monthOccs.filter((o) => o.status === Status.MISSED).length
                            const evaluated = done + missed
                            const pct = evaluated > 0 ? Math.round((done / evaluated) * 100) : null
                            const color =
                              pct === null
                                ? "var(--muted-foreground)"
                                : pct >= 80
                                ? "var(--threshold-high)"
                                : pct >= 50
                                ? "var(--threshold-mid)"
                                : "var(--threshold-low)"

                            return (
                              <td
                                key={col.key}
                                className={`py-3.5 px-2 text-center tabular-nums ${
                                  col.isToday ? "bg-[var(--accent)]/40" : ""
                                }`}
                              >
                                {pct === null ? (
                                  <span className="text-[var(--muted-foreground)] opacity-40">—</span>
                                ) : (
                                  <span className="font-semibold" style={{ color }}>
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
