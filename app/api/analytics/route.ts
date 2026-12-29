import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { Status, Recurrence } from "@/lib/types"
import { auth } from "@/auth"
import { calculateStreaks } from "@/lib/streaks"
import { formatDateKey, formatDateKeyInTimeZone, parseDateKey } from "@/lib/date"

export async function GET(request: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }
    const userId = session.user.id

    const userRecord = await prisma.user.findUnique({
      where: { id: userId },
      select: { timezone: true },
    })
    const userTimeZone = userRecord?.timezone || "UTC"

    const { searchParams } = new URL(request.url)
    const taskId = searchParams.get("taskId")
    const range  = searchParams.get("range") ?? "default"

    // ── Single-task heatmap mode ──────────────────────────────────────────
    if (taskId) {
      const task = await prisma.task.findFirst({
        where: { id: taskId, userId },
        include: {
          occurrences: {
            orderBy: { date: "asc" },
            // For a full year, don't limit; for default only last 26 weeks
            ...(range === "year" ? {} : {
              where: {
                date: {
                  gte: (() => {
                    const d = new Date()
                    d.setDate(d.getDate() - 26 * 7)
                    return formatDateKey(d)
                  })(),
                },
              },
            }),
          },
        },
      })

      if (!task) {
        return NextResponse.json({ error: "Task not found" }, { status: 404 })
      }

      const occurrences = task.occurrences
      const heatmapData = occurrences.map(o => ({ date: o.date, status: o.status }))
      const { currentStreak, bestStreak } = calculateStreaks(occurrences, task, userTimeZone)

      const doneCount   = occurrences.filter(o => o.status === Status.DONE).length
      const missedCount = occurrences.filter(o => o.status === Status.MISSED).length
      const total       = doneCount + missedCount
      const completionRate = total > 0 ? Math.round((doneCount / total) * 100) : 0

      return NextResponse.json({
        taskId: task.id,
        title:  task.title,
        heatmapData,
        currentStreak,
        bestStreak,
        completionRate,
        doneCount,
        missedCount,
      })
    }

    // ── Full dashboard analytics ──────────────────────────────────────────
    // Fetch all active tasks for user with occurrences
    const tasks = await prisma.task.findMany({
      where: {
        userId,
        archived: false,
      },
      include: {
        occurrences: {
          orderBy: { date: "asc" },
        },
      },
    })

    // Compute overall completion stats
    let totalDone = 0
    let totalMissed = 0
    let totalEvaluated = 0

    const perTaskStats = tasks.map((task) => {
      const occurrences = task.occurrences || []
      const doneCount = occurrences.filter((o) => o.status === Status.DONE).length
      const missedCount = occurrences.filter((o) => o.status === Status.MISSED).length
      const totalEvaluatedTask = doneCount + missedCount

      const rate = totalEvaluatedTask > 0 ? Math.round((doneCount / totalEvaluatedTask) * 100) : 0

      totalDone += doneCount
      totalMissed += missedCount
      totalEvaluated += totalEvaluatedTask

      // Sparkline points (last 8 occurrences)
      const sparkline = occurrences.slice(-8).map((o) => ({
        date: o.date,
        value: o.status === Status.DONE ? 1 : 0,
      }))

      const { currentStreak, bestStreak } = calculateStreaks(
        occurrences,
        task,
        userTimeZone
      )

      return {
        taskId: task.id,
        title: task.title,
        category: task.category,
        completionRate: rate,
        doneCount,
        missedCount,
        totalScheduled: occurrences.length,
        sparkline,
        currentStreak,
        bestStreak,
      }
    })

    // Overall Consistency Score (null when there are no evaluated occurrences yet)
    const overallScore = totalEvaluated > 0 ? Math.round((totalDone / totalEvaluated) * 100) : null

    // Real week-over-week score change using the user's local timezone
    const todayKey = formatDateKeyInTimeZone(new Date(), userTimeZone)
    const todayDate = parseDateKey(todayKey)
    const thisWeekStart = new Date(todayDate)
    thisWeekStart.setDate(todayDate.getDate() - 6)
    const lastWeekStart = new Date(todayDate)
    lastWeekStart.setDate(todayDate.getDate() - 13)
    const lastWeekEnd = new Date(todayDate)
    lastWeekEnd.setDate(todayDate.getDate() - 7)

    const thisWeekStartKey = formatDateKey(thisWeekStart)
    const lastWeekStartKey = formatDateKey(lastWeekStart)
    const lastWeekEndKey = formatDateKey(lastWeekEnd)

    let thisWeekDone = 0
    let thisWeekTotal = 0
    let lastWeekDone = 0
    let lastWeekTotal = 0

    tasks.forEach((task) => {
      task.occurrences.forEach((o) => {
        const isEvaluated = o.status === Status.DONE || o.status === Status.MISSED
        if (!isEvaluated) return

        if (o.date >= thisWeekStartKey && o.date <= todayKey) {
          thisWeekTotal++
          if (o.status === Status.DONE) thisWeekDone++
        } else if (o.date >= lastWeekStartKey && o.date <= lastWeekEndKey) {
          lastWeekTotal++
          if (o.status === Status.DONE) lastWeekDone++
        }
      })
    })

    let scoreChange = "No data yet"
    if (thisWeekTotal > 0 && lastWeekTotal > 0) {
      const thisWeekRate = Math.round((thisWeekDone / thisWeekTotal) * 100)
      const lastWeekRate = Math.round((lastWeekDone / lastWeekTotal) * 100)
      const diff = thisWeekRate - lastWeekRate
      if (diff > 0) scoreChange = `+${diff}% this week`
      else if (diff < 0) scoreChange = `${diff}% this week`
      else scoreChange = "No change this week"
    }

    // Category Distribution
    const categoryCounts: Record<string, number> = {}
    tasks.forEach((t) => {
      categoryCounts[t.category ?? "PERSONAL"] = (categoryCounts[t.category ?? "PERSONAL"] || 0) + 1
    })
    const categoryDistribution = Object.entries(categoryCounts).map(([name, value]) => ({
      name,
      value,
    }))

    // Real Weekly Time Series — group occurrences by ISO week number
    const weekBuckets: Record<string, { done: number; missed: number }> = {}

    tasks.forEach((task) => {
      task.occurrences.forEach((o) => {
        // Get ISO week number
        const d = new Date(o.date)
        const startOfYear = new Date(d.getFullYear(), 0, 1)
        const weekNum = Math.ceil(
          ((d.getTime() - startOfYear.getTime()) / 86400000 + startOfYear.getDay() + 1) / 7
        )
        const key = `W${weekNum}`
        if (!weekBuckets[key]) weekBuckets[key] = { done: 0, missed: 0 }
        if (o.status === Status.DONE) weekBuckets[key].done++
        if (o.status === Status.MISSED) weekBuckets[key].missed++
      })
    })

    // Sort by week number and take last 8 weeks
    const timeSeries = Object.entries(weekBuckets)
      .sort((a, b) => {
        const numA = parseInt(a[0].replace("W", ""))
        const numB = parseInt(b[0].replace("W", ""))
        return numA - numB
      })
      .slice(-8)
      .map(([period, counts]) => ({ period, ...counts }))

    return NextResponse.json({
      consistencyScore: overallScore,
      scoreChange,
      perTaskStats,
      timeSeries,
      categoryDistribution,
    })
  } catch (error) {
    console.error("GET /api/analytics error:", error)
    return NextResponse.json({ error: "Failed to fetch analytics" }, { status: 500 })
  }
}
