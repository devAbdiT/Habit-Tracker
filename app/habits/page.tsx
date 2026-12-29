"use client"

import React, { useState, useEffect, useCallback, useMemo } from "react"
import Link from "next/link"
import { toast } from "sonner"
import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import {
  Search,
  Plus,
  Edit2,
  Trash2,
  Archive,
  ArchiveRestore,
  AlertTriangle,
  RefreshCw,
  Download,
} from "lucide-react"
import { AppShell } from "@/components/AppShell"
import { HeaderNav } from "@/components/HeaderNav"
import { AddEditTaskModal, TaskFormData } from "@/components/AddEditTaskModal"
import { TaskWithOccurrences } from "@/components/HabitMatrixTable"
import { DashboardSkeleton } from "@/components/DashboardSkeleton"
import { EmptyState } from "@/components/EmptyState"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Category, Recurrence } from "@/lib/types"
import { formatDateKey } from "@/lib/date"

const CATEGORY_COLOR: Record<Category, string> = {
  HEALTH: "var(--cat-health)",
  WORK: "var(--cat-work)",
  LEARNING: "var(--cat-learning)",
  PERSONAL: "var(--cat-personal)",
}

export default function HabitsPage() {
  const { status } = useSession()
  const router = useRouter()

  const [tasks, setTasks] = useState<TaskWithOccurrences[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [fetchError, setFetchError] = useState<string | null>(null)

  const [searchQuery, setSearchQuery] = useState("")
  const [categoryFilter, setCategoryFilter] = useState<string>("ALL")
  const [archiveFilter, setArchiveFilter] = useState<"ACTIVE" | "ARCHIVED" | "ALL">("ACTIVE")

  const [isAddModalOpen, setIsAddModalOpen] = useState(false)
  const [editingTask, setEditingTask] = useState<TaskFormData | null>(null)

  useEffect(() => {
    if (status === "unauthenticated") {
      router.replace("/signin?callbackUrl=/habits")
    }
  }, [status, router])

  const fetchHabits = useCallback(async () => {
    try {
      const res = await fetch("/api/tasks?includeArchived=true")
      if (res.status === 401) {
        router.replace("/signin?callbackUrl=/habits")
        return
      }
      if (!res.ok) throw new Error("Failed to load habits")
      const data = await res.json()
      setTasks(data)
      setFetchError(null)
    } catch {
      setFetchError("Could not load habits. Please try again.")
    } finally {
      setIsLoading(false)
    }
  }, [router])

  useEffect(() => {
    if (status === "authenticated") {
      fetchHabits()
    }
  }, [status, fetchHabits])

  const filteredTasks = useMemo(() => {
    return tasks.filter((task) => {
      if (archiveFilter === "ACTIVE" && task.archived) return false
      if (archiveFilter === "ARCHIVED" && !task.archived) return false
      if (categoryFilter !== "ALL" && (task.category ?? "PERSONAL") !== categoryFilter) {
        return false
      }
      if (
        searchQuery.trim() &&
        !task.title.toLowerCase().includes(searchQuery.trim().toLowerCase())
      ) {
        return false
      }
      return true
    })
  }, [tasks, searchQuery, categoryFilter, archiveFilter])

  const handleSaveTask = async (data: TaskFormData) => {
    if (editingTask?.id) {
      const res = await fetch(`/api/tasks/${editingTask.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      })
      if (res.ok) {
        toast.success("Habit updated!")
        fetchHabits()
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
        fetchHabits()
      } else {
        toast.error("Failed to create habit.")
      }
    }
    setEditingTask(null)
  }

  const handleToggleArchive = async (task: TaskWithOccurrences) => {
    const nextArchived = !task.archived
    setTasks((prev) =>
      prev.map((t) => (t.id === task.id ? { ...t, archived: nextArchived } : t))
    )
    try {
      const res = await fetch(`/api/tasks/${task.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ archived: nextArchived }),
      })
      if (!res.ok) throw new Error("Failed")
      toast.success(nextArchived ? "Habit archived." : "Habit restored.")
    } catch {
      toast.error("Failed to update habit.")
      fetchHabits()
    }
  }

  const handleDeleteTask = async (taskId: string) => {
    if (!confirm("Are you sure you want to permanently delete this habit?")) return
    const prev = tasks
    setTasks((curr) => curr.filter((t) => t.id !== taskId))
    try {
      const res = await fetch(`/api/tasks/${taskId}`, { method: "DELETE" })
      if (!res.ok) throw new Error("Failed")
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
          onAddHabitClick={() => {
            setEditingTask(null)
            setIsAddModalOpen(true)
          }}
        />

        {status === "loading" || status === "unauthenticated" || isLoading ? (
          <DashboardSkeleton />
        ) : (
          <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h1 className="text-2xl font-bold tracking-tight">Manage Habits</h1>
                <p className="text-xs text-[var(--muted-foreground)] mt-0.5">
                  Search, filter, archive, or click any habit to view its history.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <a href="/api/export" download>
                  <Button variant="outline" size="sm">
                    <Download className="w-4 h-4" />
                    Export CSV
                  </Button>
                </a>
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

            {/* Search & Filters */}
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[var(--muted-foreground)] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search habits..."
                  className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-[var(--border)] bg-[var(--card)] text-[var(--foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--ring)]"
                />
              </div>

              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                aria-label="Filter by category"
                className="px-3 py-2 text-sm rounded-lg border border-[var(--border)] bg-[var(--card)] text-[var(--foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--ring)]"
              >
                <option value="ALL">All categories</option>
                <option value={Category.HEALTH}>Health</option>
                <option value={Category.WORK}>Work</option>
                <option value={Category.LEARNING}>Learning</option>
                <option value={Category.PERSONAL}>Personal</option>
              </select>

              <select
                value={archiveFilter}
                onChange={(e) =>
                  setArchiveFilter(e.target.value as "ACTIVE" | "ARCHIVED" | "ALL")
                }
                aria-label="Filter by status"
                className="px-3 py-2 text-sm rounded-lg border border-[var(--border)] bg-[var(--card)] text-[var(--foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--ring)]"
              >
                <option value="ACTIVE">Active</option>
                <option value="ARCHIVED">Archived</option>
                <option value="ALL">All</option>
              </select>
            </div>

            {fetchError && (
              <div className="flex items-center gap-3 px-4 py-3 rounded-xl border border-[var(--border)] bg-[var(--card)] text-sm">
                <AlertTriangle className="w-4 h-4 text-[var(--primary)] shrink-0" />
                <span className="flex-1 text-[var(--muted-foreground)]">{fetchError}</span>
                <Button variant="outline" size="sm" onClick={fetchHabits}>
                  <RefreshCw className="w-3.5 h-3.5" />
                  Retry
                </Button>
              </div>
            )}

            {/* List */}
            {tasks.length === 0 ? (
              <Card>
                <EmptyState
                  onAddTask={() => {
                    setEditingTask(null)
                    setIsAddModalOpen(true)
                  }}
                />
              </Card>
            ) : filteredTasks.length === 0 ? (
              <Card className="p-10 text-center space-y-2">
                <p className="text-sm font-medium">No habits match your filters</p>
                <p className="text-xs text-[var(--muted-foreground)]">
                  Try clearing your search or changing the category/status filter.
                </p>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredTasks.map((task) => {
                  const catColor = task.category
                    ? CATEGORY_COLOR[task.category]
                    : "var(--cat-personal)"

                  return (
                    <Card
                      key={task.id}
                      className={`p-4 flex flex-col justify-between gap-4 ${
                        task.archived ? "opacity-75" : ""
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3 min-w-0">
                          <span
                            className="w-3 h-3 rounded-full mt-1.5 shrink-0"
                            style={{ backgroundColor: catColor }}
                          />
                          <div className="min-w-0">
                            <Link
                              href={`/habits/${task.id}`}
                              className="text-base font-semibold text-[var(--foreground)] hover:underline truncate block"
                            >
                              {task.title}
                            </Link>
                            <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-[var(--muted-foreground)]">
                              <span>{task.category ?? "PERSONAL"}</span>
                              <span>·</span>
                              <span>{task.recurrence}</span>
                              {task.scheduledTime && (
                                <>
                                  <span>·</span>
                                  <span>{task.scheduledTime}</span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>
                        {task.archived && (
                          <Badge variant="secondary">Archived</Badge>
                        )}
                      </div>

                      <div className="flex items-center justify-between pt-3 border-t border-[var(--border)]">
                        <Link
                          href={`/habits/${task.id}`}
                          className="text-xs font-medium text-[var(--primary)] hover:underline"
                        >
                          View history →
                        </Link>
                        <div className="flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            title="Edit"
                            onClick={() => {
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
                          >
                            <Edit2 className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            title={task.archived ? "Restore" : "Archive"}
                            onClick={() => handleToggleArchive(task)}
                          >
                            {task.archived ? (
                              <ArchiveRestore className="w-4 h-4" />
                            ) : (
                              <Archive className="w-4 h-4" />
                            )}
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            title="Delete"
                            onClick={() => handleDeleteTask(task.id)}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    </Card>
                  )
                })}
              </div>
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
      </div>
    </AppShell>
  )
}
