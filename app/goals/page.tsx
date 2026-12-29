"use client"

import React, { useState, useEffect, useCallback, useMemo } from "react"
import Link from "next/link"
import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import {
  Target,
  Plus,
  Trash2,
  X,
  AlertTriangle,
  RefreshCw,
} from "lucide-react"
import { AppShell } from "@/components/AppShell"
import { HeaderNav } from "@/components/HeaderNav"
import { DashboardSkeleton } from "@/components/DashboardSkeleton"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"

type GoalPeriod = "WEEKLY" | "MONTHLY" | "YEARLY"

interface GoalItem {
  id: string
  title: string
  period: GoalPeriod
  targetCount: number
  taskId: string
  taskTitle: string
  taskCategory: string | null
  completedCount: number
  percentage: number
  periodLabel: string
}

interface SimpleHabit {
  id: string
  title: string
}

function getProgressColor(pct: number): string {
  // Uses the spec's completion % threshold colors
  if (pct >= 80) return "var(--threshold-high)"
  if (pct >= 50) return "var(--threshold-mid)"
  return "var(--threshold-low)"
}

export default function GoalsPage() {
  const { status } = useSession()
  const router = useRouter()

  const [goals, setGoals] = useState<GoalItem[]>([])
  const [habits, setHabits] = useState<SimpleHabit[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [periodFilter, setPeriodFilter] = useState<"ALL" | GoalPeriod>("ALL")

  const [isModalOpen, setIsModalOpen] = useState(false)
  const [title, setTitle] = useState("")
  const [taskId, setTaskId] = useState("")
  const [period, setPeriod] = useState<GoalPeriod>("WEEKLY")
  const [targetCount, setTargetCount] = useState("5")
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    if (status === "unauthenticated") {
      router.replace("/signin?callbackUrl=/goals")
    }
  }, [status, router])

  const loadData = useCallback(async () => {
    try {
      const [gRes, tRes] = await Promise.all([
        fetch("/api/goals"),
        fetch("/api/tasks"),
      ])
      if (gRes.status === 401 || tRes.status === 401) {
        router.replace("/signin?callbackUrl=/goals")
        return
      }
      if (!gRes.ok || !tRes.ok) throw new Error("Failed")
      const [gData, tData] = await Promise.all([gRes.json(), tRes.json()])
      setGoals(gData)
      setHabits(tData.map((t: { id: string; title: string }) => ({ id: t.id, title: t.title })))
      if (tData.length > 0 && !taskId) {
        setTaskId(tData[0].id)
      }
      setError(null)
    } catch {
      setError("Could not load goals. Please try again.")
    } finally {
      setIsLoading(false)
    }
  }, [router, taskId])

  useEffect(() => {
    if (status === "authenticated") {
      loadData()
    }
  }, [status, loadData])

  const filteredGoals = useMemo(() => {
    if (periodFilter === "ALL") return goals
    return goals.filter((g) => g.period === periodFilter)
  }, [goals, periodFilter])

  const handleCreateGoal = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim() || !taskId) return

    setIsSubmitting(true)
    try {
      const res = await fetch("/api/goals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          taskId,
          period,
          targetCount: Number(targetCount),
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        toast.error(data.error || "Could not create goal.")
        return
      }
      toast.success("Goal created!")
      setTitle("")
      setTargetCount(period === "WEEKLY" ? "5" : period === "MONTHLY" ? "20" : "200")
      setIsModalOpen(false)
      await loadData()
    } catch {
      toast.error("Something went wrong. Please try again.")
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDeleteGoal = async (id: string) => {
    if (!confirm("Delete this goal?")) return
    const prev = goals
    setGoals((curr) => curr.filter((g) => g.id !== id))
    try {
      const res = await fetch(`/api/goals/${id}`, { method: "DELETE" })
      if (!res.ok) throw new Error("Failed")
      toast.success("Goal deleted.")
    } catch {
      toast.error("Failed to delete goal.")
      setGoals(prev)
    }
  }

  return (
    <AppShell>
      <div className="min-h-screen flex flex-col bg-[var(--background)]">
        <HeaderNav />

        {status === "loading" || status === "unauthenticated" || isLoading ? (
          <DashboardSkeleton />
        ) : (
          <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h1 className="text-2xl font-bold tracking-tight">Goals</h1>
                <p className="text-xs text-[var(--muted-foreground)] mt-0.5">
                  Set weekly, monthly, and yearly targets linked to your habits.
                </p>
              </div>
              <Button
                size="sm"
                disabled={habits.length === 0}
                onClick={() => setIsModalOpen(true)}
              >
                <Plus className="w-4 h-4" />
                Add Goal
              </Button>
            </div>

            {/* Period Filter Tabs */}
            <div className="flex flex-wrap gap-2">
              {(["ALL", "WEEKLY", "MONTHLY", "YEARLY"] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPeriodFilter(p)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                    periodFilter === p
                      ? "bg-[var(--primary)] text-[var(--primary-foreground)] border-[var(--primary)]"
                      : "bg-[var(--card)] text-[var(--muted-foreground)] border-[var(--border)] hover:text-[var(--foreground)]"
                  }`}
                >
                  {p === "ALL" ? "All" : p.charAt(0) + p.slice(1).toLowerCase()}
                </button>
              ))}
            </div>

            {error && (
              <div className="flex items-center gap-3 px-4 py-3 rounded-xl border border-[var(--border)] bg-[var(--card)] text-sm">
                <AlertTriangle className="w-4 h-4 text-[var(--primary)] shrink-0" />
                <span className="flex-1 text-[var(--muted-foreground)]">{error}</span>
                <Button variant="outline" size="sm" onClick={loadData}>
                  <RefreshCw className="w-3.5 h-3.5" />
                  Retry
                </Button>
              </div>
            )}

            {habits.length === 0 ? (
              <Card className="p-10 text-center space-y-3">
                <Target className="w-10 h-10 mx-auto text-[var(--primary)] opacity-80" />
                <p className="text-sm font-semibold">Create a habit first</p>
                <p className="text-xs text-[var(--muted-foreground)] max-w-sm mx-auto">
                  Goals track progress from a linked habit. Add at least one habit before setting a goal.
                </p>
                <Link href="/habits">
                  <Button size="sm">Go to Habits</Button>
                </Link>
              </Card>
            ) : filteredGoals.length === 0 ? (
              <Card className="p-10 text-center space-y-3">
                <Target className="w-10 h-10 mx-auto text-[var(--primary)] opacity-80" />
                <p className="text-sm font-semibold">No goals yet</p>
                <p className="text-xs text-[var(--muted-foreground)]">
                  Create a weekly, monthly, or yearly goal to measure your momentum.
                </p>
                <Button size="sm" onClick={() => setIsModalOpen(true)}>
                  <Plus className="w-4 h-4" />
                  Add your first goal
                </Button>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredGoals.map((goal) => {
                  const barColor = getProgressColor(goal.percentage)
                  return (
                    <Card key={goal.id}>
                      <CardHeader className="pb-3 flex flex-row items-start justify-between gap-2 space-y-0">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <CardTitle className="text-base truncate">{goal.title}</CardTitle>
                            <Badge variant="outline" className="text-[10px]">
                              {goal.period}
                            </Badge>
                          </div>
                          <Link
                            href={`/habits/${goal.taskId}`}
                            className="text-xs text-[var(--muted-foreground)] hover:underline mt-1 block truncate"
                          >
                            Linked to: {goal.taskTitle}
                          </Link>
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          title="Delete goal"
                          onClick={() => handleDeleteGoal(goal.id)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </CardHeader>

                      <CardContent className="space-y-2">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-[var(--muted-foreground)]">
                            {goal.completedCount} / {goal.targetCount} completed
                          </span>
                          <span className="font-bold" style={{ color: barColor }}>
                            {goal.percentage}%
                          </span>
                        </div>
                        <div className="w-full h-2.5 rounded-full bg-[var(--muted)] overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-300"
                            style={{
                              width: `${goal.percentage}%`,
                              backgroundColor: barColor,
                            }}
                          />
                        </div>
                        <p className="text-[11px] text-[var(--muted-foreground)]">
                          {goal.periodLabel}
                        </p>
                      </CardContent>
                    </Card>
                  )
                })}
              </div>
            )}
          </main>
        )}

        {/* Create Goal Modal */}
        {isModalOpen && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4"
            onClick={(e) => {
              if (e.target === e.currentTarget) setIsModalOpen(false)
            }}
          >
            <div className="bg-[var(--card)] text-[var(--card-foreground)] rounded-xl border border-[var(--border)] shadow-xl max-w-md w-full p-6 space-y-5">
              <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
                <h2 className="text-lg font-semibold">Add Goal</h2>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  aria-label="Close"
                  className="p-1 rounded-md text-[var(--muted-foreground)] hover:bg-[var(--muted)] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleCreateGoal} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-[var(--muted-foreground)] mb-1">
                    Goal title
                  </label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Walk 5 days a week"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-[var(--border)] bg-[var(--background)] focus:outline-none focus:ring-2 focus:ring-[var(--ring)]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[var(--muted-foreground)] mb-1">
                    Linked habit
                  </label>
                  <select
                    value={taskId}
                    onChange={(e) => setTaskId(e.target.value)}
                    required
                    className="w-full px-3 py-2 text-sm rounded-lg border border-[var(--border)] bg-[var(--background)] focus:outline-none focus:ring-2 focus:ring-[var(--ring)]"
                  >
                    {habits.map((h) => (
                      <option key={h.id} value={h.id}>
                        {h.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[var(--muted-foreground)] mb-1">
                      Period
                    </label>
                    <select
                      value={period}
                      onChange={(e) => {
                        const next = e.target.value as GoalPeriod
                        setPeriod(next)
                        setTargetCount(
                          next === "WEEKLY" ? "5" : next === "MONTHLY" ? "20" : "200"
                        )
                      }}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-[var(--border)] bg-[var(--background)] focus:outline-none focus:ring-2 focus:ring-[var(--ring)]"
                    >
                      <option value="WEEKLY">Weekly</option>
                      <option value="MONTHLY">Monthly</option>
                      <option value="YEARLY">Yearly</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[var(--muted-foreground)] mb-1">
                      Target count
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={366}
                      required
                      value={targetCount}
                      onChange={(e) => setTargetCount(e.target.value)}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-[var(--border)] bg-[var(--background)] focus:outline-none focus:ring-2 focus:ring-[var(--ring)]"
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2 border-t border-[var(--border)]">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setIsModalOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" size="sm" disabled={isSubmitting}>
                    {isSubmitting ? "Creating..." : "Create Goal"}
                  </Button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  )
}
