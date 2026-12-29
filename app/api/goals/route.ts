import { NextRequest, NextResponse } from "next/server"
import { GoalPeriod, Status } from "@prisma/client"
import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"
import { formatDateKey, formatDateKeyInTimeZone, parseDateKey } from "@/lib/date"

/**
 * Compute start/end YYYY-MM-DD keys for the current week, month, or year
 * in the user's own timezone.
 */
function getPeriodRange(period: GoalPeriod, timeZone: string) {
  const todayKey = formatDateKeyInTimeZone(new Date(), timeZone)
  const today = parseDateKey(todayKey)

  if (period === GoalPeriod.WEEKLY) {
    // Monday to Sunday
    const offset = (today.getDay() + 6) % 7
    const start = new Date(today)
    start.setDate(today.getDate() - offset)
    const end = new Date(start)
    end.setDate(start.getDate() + 6)
    return {
      startKey: formatDateKey(start),
      endKey: formatDateKey(end),
      periodLabel: `This week (${formatDateKey(start)} – ${formatDateKey(end)})`,
    }
  }

  if (period === GoalPeriod.MONTHLY) {
    const start = new Date(today.getFullYear(), today.getMonth(), 1)
    const end = new Date(today.getFullYear(), today.getMonth() + 1, 0)
    const label = today.toLocaleDateString(undefined, { month: "long", year: "numeric" })
    return {
      startKey: formatDateKey(start),
      endKey: formatDateKey(end),
      periodLabel: label,
    }
  }

  // YEARLY
  const year = today.getFullYear()
  return {
    startKey: `${year}-01-01`,
    endKey: `${year}-12-31`,
    periodLabel: String(year),
  }
}

export async function GET() {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }
    const userId = session.user.id

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { timezone: true },
    })
    const userTimeZone = user?.timezone || "UTC"

    const goals = await prisma.goal.findMany({
      where: { userId },
      include: {
        task: {
          include: {
            occurrences: {
              where: { status: Status.DONE },
              select: { date: true },
            },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    })

    const enriched = goals.map((goal) => {
      const { startKey, endKey, periodLabel } = getPeriodRange(goal.period, userTimeZone)
      const completedCount = goal.task.occurrences.filter(
        (o) => o.date >= startKey && o.date <= endKey
      ).length
      const percentage =
        goal.targetCount > 0
          ? Math.min(100, Math.round((completedCount / goal.targetCount) * 100))
          : 0

      return {
        id: goal.id,
        title: goal.title,
        period: goal.period,
        targetCount: goal.targetCount,
        taskId: goal.taskId,
        taskTitle: goal.task.title,
        taskCategory: goal.task.category,
        completedCount,
        percentage,
        periodLabel,
      }
    })

    return NextResponse.json(enriched)
  } catch (error) {
    console.error("GET /api/goals error:", error)
    return NextResponse.json({ error: "Failed to load goals" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }
    const userId = session.user.id

    const body = await request.json()
    const title = typeof body?.title === "string" ? body.title.trim() : ""
    const taskId = typeof body?.taskId === "string" ? body.taskId : ""
    const period = body?.period as GoalPeriod
    const targetCount = Number(body?.targetCount)

    if (!title) {
      return NextResponse.json({ error: "Title is required" }, { status: 400 })
    }
    if (!taskId) {
      return NextResponse.json({ error: "Please select a linked habit" }, { status: 400 })
    }
    if (!Object.values(GoalPeriod).includes(period)) {
      return NextResponse.json({ error: "Invalid goal period" }, { status: 400 })
    }
    if (!Number.isInteger(targetCount) || targetCount < 1) {
      return NextResponse.json(
        { error: "Target count must be a whole number of at least 1" },
        { status: 400 }
      )
    }

    // Confirm the linked habit belongs to this user
    const task = await prisma.task.findFirst({
      where: { id: taskId, userId },
      select: { id: true },
    })
    if (!task) {
      return NextResponse.json({ error: "Linked habit not found" }, { status: 404 })
    }

    const goal = await prisma.goal.create({
      data: {
        userId,
        taskId,
        title,
        period,
        targetCount,
      },
    })

    return NextResponse.json(goal, { status: 201 })
  } catch (error) {
    console.error("POST /api/goals error:", error)
    return NextResponse.json({ error: "Failed to create goal" }, { status: 500 })
  }
}
