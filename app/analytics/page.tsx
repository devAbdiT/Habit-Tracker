"use client"

import React, { useState, useEffect, useCallback, useMemo } from "react"
import Link from "next/link"
import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import { AlertTriangle, RefreshCw } from "lucide-react"
import { AppShell } from "@/components/AppShell"
import { HeaderNav } from "@/components/HeaderNav"
import { ConsistencyScoreCard } from "@/components/ConsistencyScoreCard"
import { CategoryDistributionChart } from "@/components/CategoryDistributionChart"
import { MonthlyCompletionChart } from "@/components/MonthlyCompletionChart"
import { ConsistencyHeatmap } from "@/components/ConsistencyHeatmap"
import { TaskWithOccurrences } from "@/components/HabitMatrixTable"
import { DashboardSkeleton } from "@/components/DashboardSkeleton"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Status } from "@/lib/types"
import { formatDateKey } from "@/lib/date"

type BreakdownMode = "Daily" | "Weekly" | "Monthly"

interface AnalyticsResponse {
  consistencyScore: number | null
  scoreChange: string
  categoryDistribution: { name: string; value: number }[]
  perTaskStats: {
    taskId: string
    title: string
    category: string | null
    completionRate: number
    doneCount: number
    missedCount: number
    currentStreak: number
    bestStreak: number
  }[]
}

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]

export default function AnalyticsPage() {
  const { status } = useSession()
  const router = useRouter()

  const [mode, setMode] = useState<BreakdownMode>("Weekly")
  const [analytics, setAnalytics] = useState<AnalyticsResponse | null>(null)
  const [tasks, setTasks] = useState<TaskWithOccurrences[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const today = new Date()
  const currentYear = today.getFullYear()
  const currentMonth = today.getMonth()

  useEffect(() => {
    if (status === "unauthenticated") {
      router.replace("/signin?callbackUrl=/analytics")
    }
  }, [status, router])

  const loadAnalytics = useCallback(async () => {
    try {
      const [aRes, tRes] = await Promise.all([
        fetch("/api/analytics"),
        fetch("/api/tasks"),
      ])
      if (aRes.status === 401 || tRes.status === 401) {
        router.replace("/signin?callbackUrl=/analytics")
        return
      }
      if (!aRes.ok || !tRes.ok) throw new Error("Failed")
      const [aData, tData] = await Promise.all([aRes.json(), tRes.json()])
      setAnalytics(aData)
      setTasks(tData)
      setError(null)
    } catch {
      setError("Could not load analytics. Please try again.")
    } finally {
      setIsLoading(false)
    }
  }, [router])

  useEffect(() => {
    if (status === "authenticated") {
      loadAnalytics()
    }
  }, [status, loadAnalytics])

  // Columns for the current month heatmap
  const monthColumns = useMemo(() => {
    const now = new Date()
    const todayKey = formatDateKey(now)
    const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate()
    return Array.from({ length: daysInMonth }).map((_, idx) => {
      const d = new Date(now.getFullYear(), now.getMonth(), idx + 1)
      const key = formatDateKey(d)
      return {
        key,
        dayLabel: DAY_NAMES[d.getDay()],
        dateLabel: `${idx + 1}`,
        isToday: key === todayKey,
      }
    })
  }, [])

  // Daily breakdown: last 14 days
  const dailySeries = useMemo(() => {
    const now = new Date()
    now.setHours(0, 0, 0, 0)
    const points: { period: string; done: number; missed: number }[] = []

    for (let i = 13; i >= 0; i--) {
      const d = new Date(now)
      d.setDate(now.getDate() - i)
      const key = formatDateKey(d)
      let done = 0
      let missed = 0

      tasks.forEach((t) => {
        t.occurrences.forEach((o) => {
          if (o.date === key) {
            if (o.status === Status.DONE) done++
            else if (o.status === Status.MISSED) missed++
          }
        })
      })

      points.push({ period: `${d.getMonth() + 1}/${d.getDate()}`, done, missed })
    }
    return points
  }, [tasks])

  // Weekly breakdown: last 8 weeks
  const weeklySeries = useMemo(() => {
    const now = new Date()
    now.setHours(0, 0, 0, 0)
    const points: { period: string; done: number; missed: number }[] = []

    for (let w = 7; w >= 0; w--) {
      const end = new Date(now)
      end.setDate(now.getDate() - w * 7)
      const start = new Date(end)
      start.setDate(end.getDate() - 6)
      const startKey = formatDateKey(start)
      const endKey = formatDateKey(end)

      let done = 0
      let missed = 0

      tasks.forEach((t) => {
        t.occurrences.forEach((o) => {
          if (o.date >= startKey && o.date <= endKey) {
            if (o.status === Status.DONE) done++
            else if (o.status === Status.MISSED) missed++
          }
        })
      })

      points.push({ period: `W${8 - w}`, done, missed })
    }
    return points
  }, [tasks])

  // Monthly breakdown: last 6 months
  const monthlySeries = useMemo(() => {
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
    const now = new Date()
    const points: { period: string; done: number; missed: number }[] = []

    for (let m = 5; m >= 0; m--) {
      const d = new Date(now.getFullYear(), now.getMonth() - m, 1)
      const prefix = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`
      let done = 0
      let missed = 0

      tasks.forEach((t) => {
        t.occurrences.forEach((o) => {
          if (o.date.startsWith(prefix)) {
            if (o.status === Status.DONE) done++
            else if (o.status === Status.MISSED) missed++
          }
        })
      })

      points.push({ period: monthNames[d.getMonth()], done, missed })
    }
    return points
  }, [tasks])

  const activeSeries =
    mode === "Daily" ? dailySeries : mode === "Weekly" ? weeklySeries : monthlySeries

  return (
    <AppShell>
      <div className="min-h-screen flex flex-col bg-[var(--background)]">
        <HeaderNav pageTitle="Analytics" />

        {status === "loading" || status === "unauthenticated" || isLoading ? (
          <DashboardSkeleton />
        ) : (
          <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
            <div>
              <h2 className="text-2xl font-semibold tracking-tight">
                Insights &amp; trends
              </h2>
              <p className="text-sm text-[var(--muted-foreground)] mt-1">
                One clear idea per card across daily, weekly, and monthly views.
              </p>
            </div>

            {error && (
              <Card className="p-4 flex items-center gap-3">
                <AlertTriangle className="w-4 h-4 text-[var(--primary)] shrink-0" />
                <span className="flex-1 text-sm text-[var(--muted-foreground)]">{error}</span>
                <Button variant="outline" size="sm" onClick={loadAnalytics}>
                  <RefreshCw className="w-3.5 h-3.5" />
                  Retry
                </Button>
              </Card>
            )}

            {/* Row 1: Consistency Score + Category Distribution */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <ConsistencyScoreCard
                score={analytics?.consistencyScore ?? null}
                scoreChange={analytics?.scoreChange ?? "No data yet"}
                onViewInsights={() => router.push("/tracker")}
              />
              <CategoryDistributionChart
                data={analytics?.categoryDistribution ?? []}
              />
            </div>

            {/* Row 2: Completion Breakdown Chart */}
            <Card>
              <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <CardTitle>{mode} completion breakdown</CardTitle>
                <div className="flex rounded-xl border border-[var(--border)] bg-[var(--background)] p-1 self-start sm:self-auto">
                  {(["Daily", "Weekly", "Monthly"] as BreakdownMode[]).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setMode(m)}
                      className={`px-3 py-1 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                        mode === m
                          ? "bg-[var(--primary)] text-[var(--primary-foreground)]"
                          : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </CardHeader>
              <CardContent>
                {tasks.length === 0 ? (
                  <p className="py-12 text-center text-sm text-[var(--muted-foreground)]">
                    No data yet. Create habits to see your completion breakdown.
                  </p>
                ) : (
                  <MonthlyCompletionChart data={activeSeries} />
                )}
              </CardContent>
            </Card>

            {/* Row 3: Monthly Activity Heatmap */}
            <Card>
              <CardHeader>
                <CardTitle>Monthly activity heatmap</CardTitle>
              </CardHeader>
              <CardContent>
                <ConsistencyHeatmap
                  tasks={tasks}
                  columns={monthColumns}
                  selectedYear={currentYear}
                  selectedMonth={currentMonth}
                />
              </CardContent>
            </Card>

            {/* Row 4: Per-Habit Performance */}
            <Card>
              <CardHeader>
                <CardTitle>Per-habit performance</CardTitle>
              </CardHeader>
              <CardContent>
                {!analytics || analytics.perTaskStats.length === 0 ? (
                  <p className="py-6 text-center text-sm text-[var(--muted-foreground)]">
                    No data yet.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse min-w-[520px] text-sm">
                      <thead>
                        <tr className="border-b border-[var(--border)] text-xs font-medium text-[var(--muted-foreground)]">
                          <th className="py-3 pr-4">Habit</th>
                          <th className="py-3 px-3">Category</th>
                          <th className="py-3 px-3 text-right">Done</th>
                          <th className="py-3 px-3 text-right">Missed</th>
                          <th className="py-3 px-3 text-right">Streak</th>
                          <th className="py-3 pl-3 text-right">Rate</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--border)] tabular-nums">
                        {analytics.perTaskStats.map((stat) => {
                          const total = stat.doneCount + stat.missedCount
                          const color =
                            total === 0
                              ? "var(--muted-foreground)"
                              : stat.completionRate >= 80
                              ? "var(--threshold-high)"
                              : stat.completionRate >= 50
                              ? "var(--threshold-mid)"
                              : "var(--threshold-low)"

                          return (
                            <tr key={stat.taskId} className="hover:bg-[var(--muted)]/25">
                              <td className="py-3.5 pr-4 font-medium">
                                <Link href={`/habits/${stat.taskId}`} className="hover:underline">
                                  {stat.title}
                                </Link>
                              </td>
                              <td className="py-3.5 px-3 text-xs text-[var(--muted-foreground)]">
                                {stat.category
                                  ? stat.category.charAt(0) + stat.category.slice(1).toLowerCase()
                                  : "Personal"}
                              </td>
                              <td className="py-3.5 px-3 text-right">{stat.doneCount}</td>
                              <td className="py-3.5 px-3 text-right">{stat.missedCount}</td>
                              <td className="py-3.5 px-3 text-right">{stat.currentStreak}d</td>
                              <td className="py-3.5 pl-3 text-right font-semibold" style={{ color }}>
                                {total > 0 ? `${stat.completionRate}%` : "—"}
                              </td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>
          </main>
        )}
      </div>
    </AppShell>
  )
}
