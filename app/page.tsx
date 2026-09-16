"use client"

import React, { useState, useEffect, useCallback } from "react"
import { toast } from "sonner"
import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import { DashboardSidebar } from "@/components/DashboardSidebar"
import { OverallStatsPanel } from "@/components/OverallStatsPanel"
import { TopHabitsPanel } from "@/components/TopHabitsPanel"
import { HabitMatrixTable, TaskWithOccurrences, ColumnDay } from "@/components/HabitMatrixTable"
import { MonthlyCompletionChart } from "@/components/MonthlyCompletionChart"
import { AddEditTaskModal, TaskFormData } from "@/components/AddEditTaskModal"
import { TaskDetailModal } from "@/components/TaskDetailModal"
import { DashboardSkeleton } from "@/components/DashboardSkeleton"
import { OnboardingModal } from "@/components/OnboardingModal"
import { HeaderNav } from "@/components/HeaderNav"
import { Status, Category, Recurrence } from "@/lib/types"
import { ConsistencyHeatmap } from "@/components/ConsistencyHeatmap"
import { WeeklySummaryCard } from "@/components/WeeklySummaryCard"
import { AlertTriangle, RefreshCw, Plus } from "lucide-react"

export default function DashboardPage() {
  const { data: session, status } = useSession()
  const router = useRouter()

  const today = new Date()
  const [selectedYear, setSelectedYear] = useState(today.getFullYear())
  const [selectedMonth, setSelectedMonth] = useState(today.getMonth())

  const [tasks, setTasks] = useState<TaskWithOccurrences[]>([])
  const [columns, setColumns] = useState<ColumnDay[]>([])
  const [isAddModalOpen, setIsAddModalOpen] = useState(false)
  const [editingTask, setEditingTask] = useState<TaskFormData | null>(null)
  const [selectedTaskForDetail, setSelectedTaskForDetail] = useState<TaskWithOccurrences | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [fetchError, setFetchError] = useState<string | null>(null)
  const [showOnboarding, setShowOnboarding] = useState(false)
  const [analyticsData, setAnalyticsData] = useState({
    consistencyScore: 0,
    scoreChange: "",
    timeSeries: [] as { period: string; done: number; missed: number }[],
    categoryDistribution: [] as { name: string; value: number }[],
  })

  const daysInSelectedMonth = new Date(selectedYear, selectedMonth + 1, 0).getDate()

  // Compute all days in the selected month as columns
  const computeMonthColumns = useCallback(
    (year: number, month: number): ColumnDay[] => {
      const todayKey = today.toISOString().split("T")[0]
      const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]
      const daysInMonth = new Date(year, month + 1, 0).getDate()
      const cols: ColumnDay[] = []

      for (let d = 1; d <= daysInMonth; d++) {
        const date = new Date(year, month, d)
        const key = date.toISOString().split("T")[0]
        cols.push({
          key,
          dayLabel: dayNames[date.getDay()],
          dateLabel: `${d}`,
          isToday: key === todayKey,
        })
      }
      return cols
    },
    []
  )

  const fetchTasksForColumns = useCallback(async (cols: ColumnDay[]) => {
    if (!cols || cols.length === 0) return
    try {
      const start = cols[0].key
      const end = cols[cols.length - 1].key
      const res = await fetch(`/api/tasks?start=${start}&end=${end}`)
      if (res.ok) {
        const data = await res.json()
        setTasks(data)
        setFetchError(null)
      } else {
        throw new Error("Failed to load tasks")
      }
    } catch (err) {
      console.error("Error fetching tasks:", err)
      setFetchError("Could not load your habits. Check your connection and try again.")
    }
  }, [])

  const fetchAnalytics = useCallback(async () => {
    try {
      const res = await fetch("/api/analytics")
      if (res.ok) {
        const data = await res.json()
        setAnalyticsData({
          consistencyScore: data.consistencyScore,
          scoreChange: data.scoreChange,
          timeSeries: data.timeSeries,
          categoryDistribution: data.categoryDistribution || [],
        })
      }
    } catch (err) {
      console.error("Error fetching analytics:", err)
    }
  }, [])

  // Load when selected year/month changes
  useEffect(() => {
    const newCols = computeMonthColumns(selectedYear, selectedMonth)
    setColumns(newCols)
    const load = async () => {
      setIsLoading(true)
      await Promise.all([fetchTasksForColumns(newCols), fetchAnalytics()])
      setIsLoading(false)
    }
    load()
  }, [selectedYear, selectedMonth, computeMonthColumns, fetchTasksForColumns, fetchAnalytics])

  useEffect(() => {
    if (!isLoading && tasks.length === 0) {
      const done = localStorage.getItem("onboarding_complete")
      if (!done) setShowOnboarding(true)
    }
  }, [isLoading, tasks.length])

  const handleToggleStatus = async (
    occurrenceId: string,
    currentStatus: Status,
    taskId: string,
    dateStr: string
  ) => {
    const statusCycle: Record<Status, Status> = {
      [Status.PENDING]: Status.DONE,
      [Status.DONE]: Status.MISSED,
      [Status.MISSED]: Status.SKIPPED,
      [Status.SKIPPED]: Status.PENDING,
    }
    const nextStatus = statusCycle[currentStatus] || Status.DONE

    setTasks((prevTasks) =>
      prevTasks.map((t) => {
        if (t.id !== taskId) return t
        return {
          ...t,
          occurrences: t.occurrences.map((o) =>
            o.id === occurrenceId ? { ...o, status: nextStatus } : o
          ),
        }
      })
    )

    if (nextStatus === Status.DONE) {
      toast.success("Marked as done! 🔥", { duration: 2000 })
    }

    try {
      await fetch(`/api/occurrences/${occurrenceId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      })
      fetchAnalytics()
    } catch (err) {
      console.error("Error updating occurrence:", err)
      toast.error("Failed to save. Please try again.")
      fetchTasksForColumns(columns)
    }
  }

  const handleSaveTask = async (data: TaskFormData) => {
    if (editingTask && editingTask.id) {
      const res = await fetch(`/api/tasks/${editingTask.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      })
      if (res.ok) {
        toast.success("Habit updated!")
        fetchTasksForColumns(columns)
        fetchAnalytics()
      } else {
        const errData = await res.json().catch(() => ({}))
        toast.error(`Error updating habit: ${errData.error || "Please check your DATABASE_URL."}`)
      }
    } else {
      const tempId = `temp-${Date.now()}`
      const tempOccurrences = columns.map((col) => ({
        id: `occ-${tempId}-${col.key}`,
        taskId: tempId,
        date: col.key,
        status: Status.PENDING,
        completedAt: null,
        notes: null,
        lastReminderSentAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      }))

      const optimisticTask: TaskWithOccurrences = {
        id: tempId,
        userId: "default-user",
        title: data.title,
        category: (data.category as Category) || Category.PERSONAL,
        recurrence: data.recurrence || Recurrence.DAILY,
        scheduledTime: data.scheduledTime || "08:00 AM",
        startDate: new Date(data.startDate),
        endDate: null,
        emailReminderEnabled: data.emailReminderEnabled ?? true,
        archived: false,
        createdAt: new Date(),
        updatedAt: new Date(),
        occurrences: tempOccurrences,
      }

      setTasks((prev) => [...prev, optimisticTask])

      const res = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      })

      if (res.ok) {
        toast.success(`Habit "${data.title}" created! 🌱`)
        localStorage.setItem("onboarding_complete", "1")
        setShowOnboarding(false)
        fetchTasksForColumns(columns)
        fetchAnalytics()
      } else {
        const errData = await res.json().catch(() => ({}))
        toast.error(
          `Database error: ${errData.error || "Could not reach the database. Please verify your DATABASE_URL in .env."}`
        )
      }
    }
    setEditingTask(null)
  }

  const handleDeleteTask = async (taskId: string) => {
    if (!confirm("Are you sure you want to delete this habit?")) return
    const prevTasks = tasks
    setTasks((prev) => prev.filter((t) => t.id !== taskId))
    try {
      const res = await fetch(`/api/tasks/${taskId}`, { method: "DELETE" })
      if (res.ok) {
        toast.success("Habit deleted.")
        fetchAnalytics()
      } else {
        throw new Error("Delete failed")
      }
    } catch (err) {
      console.error("Error deleting task:", err)
      toast.error("Failed to delete. Please try again.")
      setTasks(prevTasks)
    }
  }

  const openAddModal = () => {
    if (status === "unauthenticated") {
      router.push("/signup")
      return
    }
    setEditingTask(null)
    setIsAddModalOpen(true)
  }

  // Overall stats
  const totalCompleted = tasks.reduce(
    (sum, t) => sum + t.occurrences.filter((o) => o.status === Status.DONE).length,
    0
  )
  const totalGoal = tasks.length * daysInSelectedMonth

  // Daily progress series — done/missed counts per day in the selected month
  const dailyTimeSeries = columns.map((col) => {
    let done = 0
    let missed = 0
    tasks.forEach((t) => {
      t.occurrences.forEach((o) => {
        if (o.date === col.key) {
          if (o.status === Status.DONE) done++
          else if (o.status === Status.MISSED) missed++
        }
      })
    })
    return { period: col.dateLabel, done, missed }
  })

  // Weekly progress series — done/missed counts grouped by week (Mon-Sun)
  const weeklyTimeSeries = (() => {
    const weeks: { period: string; done: number; missed: number }[] = []
    let wNum = 1
    let bucketStart = 0

    for (let i = 0; i < columns.length; i++) {
      const isLast = i === columns.length - 1
      const nextIsMon = i + 1 < columns.length && columns[i + 1].dayLabel === "Mon"

      if (nextIsMon || isLast) {
        const bucket = columns.slice(bucketStart, i + 1)
        const done = tasks.reduce((s, t) => {
          return s + t.occurrences.filter((o) => bucket.some((c) => c.key === o.date) && o.status === Status.DONE).length
        }, 0)
        const missed = tasks.reduce((s, t) => {
          return s + t.occurrences.filter((o) => bucket.some((c) => c.key === o.date) && o.status === Status.MISSED).length
        }, 0)
        weeks.push({ period: `W${wNum++}`, done, missed })
        bucketStart = i + 1
      }
    }
    return weeks
  })()

  return (
    <div className="min-h-screen flex flex-col bg-[var(--background)] text-[var(--foreground)] font-sans antialiased">
      {/* Top Nav */}
      <HeaderNav
        onAddHabitClick={openAddModal}
        activeView="Month"
      />

      {isLoading ? (
        <DashboardSkeleton />
      ) : (
        <div className="flex flex-col md:flex-row flex-1 overflow-hidden">
          {/* Left Sidebar */}
          <DashboardSidebar
            selectedYear={selectedYear}
            selectedMonth={selectedMonth}
            onYearChange={(y) => setSelectedYear(y)}
            onMonthChange={(m) => setSelectedMonth(m)}
          />

          {/* Main Content */}
          <main className="flex-1 flex flex-col overflow-auto">
            <WeeklySummaryCard />

            {/* TOP ROW: Charts + Overall Stats */}
            <div className="flex flex-col xl:flex-row border-b border-[var(--border)] shrink-0">
              {/* Daily Progress Chart */}
              <div className="flex-1 p-4 border-b xl:border-b-0 xl:border-r border-[var(--border)] min-w-0">
                <p className="text-[10px] font-bold tracking-widest uppercase text-[var(--muted-foreground)] mb-2">Daily Progress</p>
                <MonthlyCompletionChart data={dailyTimeSeries} compact />
              </div>
              {/* Weekly Progress Chart */}
              <div className="flex-1 p-4 border-b xl:border-b-0 xl:border-r border-[var(--border)] min-w-0">
                <p className="text-[10px] font-bold tracking-widest uppercase text-[var(--muted-foreground)] mb-2">Weekly Progress</p>
                <MonthlyCompletionChart data={weeklyTimeSeries} compact />
              </div>
              {/* Overall Stats */}
              <div className="w-full xl:w-[200px] shrink-0 p-4">
                <OverallStatsPanel goal={totalGoal} completed={totalCompleted} />
              </div>
            </div>

            {/* Error Banner */}
            {fetchError && (
              <div className="flex items-center gap-3 px-4 py-2 bg-red-50 dark:bg-red-950/30 border-b border-red-200 dark:border-red-900 text-red-700 dark:text-red-400 text-xs">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span className="flex-1">{fetchError}</span>
                <button
                  onClick={() => {
                    setFetchError(null)
                    fetchTasksForColumns(columns)
                    fetchAnalytics()
                  }}
                  className="flex items-center gap-1 text-xs font-medium underline-offset-2 hover:underline"
                >
                  <RefreshCw className="w-3 h-3" /> Retry
                </button>
              </div>
            )}

            {/* MATRIX: Habit rows */}
            <div className="flex-1 overflow-auto p-0">
              <div className="flex items-center justify-between px-4 py-2 border-b border-[var(--border)] bg-[var(--card)]">
                <h2 className="text-xs font-bold tracking-widest uppercase text-[var(--muted-foreground)]">My Habits</h2>
                <button
                  onClick={openAddModal}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-[var(--primary)] text-[var(--primary-foreground)] hover:opacity-90 transition-opacity"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Habit
                </button>
              </div>
              <HabitMatrixTable
                tasks={tasks}
                columns={columns}
                daysInPeriod={daysInSelectedMonth}
                onToggleStatus={handleToggleStatus}
                onAddTask={openAddModal}
                onEditTask={(task) => {
                  setEditingTask({
                    id: task.id,
                    title: task.title,
                    category: task.category || Category.PERSONAL,
                    recurrence: (task.recurrence as Recurrence) || Recurrence.DAILY,
                    scheduledTime: task.scheduledTime || "08:00 AM",
                    startDate: new Date(task.startDate).toISOString().split("T")[0],
                    emailReminderEnabled: task.emailReminderEnabled,
                  })
                  setIsAddModalOpen(true)
                }}
                onDeleteTask={handleDeleteTask}
              />
            </div>

            {/* BOTTOM ROW: Heatmap + Top 10 */}
            <div className="flex flex-col xl:flex-row border-t border-[var(--border)] shrink-0 min-h-[280px]">
              <div className="flex-1 p-4 border-b xl:border-b-0 xl:border-r border-[var(--border)] overflow-hidden">
                <ConsistencyHeatmap
                  tasks={tasks}
                  columns={columns}
                  selectedYear={selectedYear}
                  selectedMonth={selectedMonth}
                />
              </div>
              <div className="w-full xl:w-[240px] shrink-0 p-4">
                <TopHabitsPanel tasks={tasks} />
              </div>
            </div>
          </main>
        </div>
      )}

      {/* Modals */}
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

      {showOnboarding && (
        <OnboardingModal
          onComplete={async (data) => {
            await handleSaveTask(data)
          }}
          onDismiss={() => {
            setShowOnboarding(false)
            localStorage.setItem("onboarding_complete", "1")
          }}
        />
      )}

      <footer className="border-t border-[var(--border)] bg-[var(--card)] py-4 shrink-0">
        <div className="px-6 flex flex-col sm:flex-row items-center justify-between text-xs text-[var(--muted-foreground)] gap-2">
          <div>© 2026 Serene Habit. Stay Mindful.</div>
          <div className="flex items-center gap-6">
            <a href="#" className="hover:text-[var(--foreground)] transition-colors">Privacy</a>
            <a href="/settings" className="hover:text-[var(--foreground)] transition-colors">Settings</a>
            <a href="#" className="hover:text-[var(--foreground)] transition-colors">Support</a>
          </div>
        </div>
      </footer>
    </div>
  )
}

