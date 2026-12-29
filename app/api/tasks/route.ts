import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { ensureOccurrencesForRange } from "@/lib/recurrence"
import { Category, Recurrence } from "@/lib/types"
import { auth } from "@/auth"
import { formatDateKey } from "@/lib/date"

export async function GET(request: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }
    const userId = session.user.id

    const { searchParams } = new URL(request.url)
    const start = searchParams.get("start")
    const end = searchParams.get("end")
    const includeArchived = searchParams.get("includeArchived") === "true"

    // If a date range is requested, ensure occurrence records exist lazily
    if (start && end) {
      await ensureOccurrencesForRange(start, end, userId)
    }

    const tasks = await prisma.task.findMany({
      where: {
        userId,
        ...(includeArchived ? {} : { archived: false }),
      },
      include: {
        occurrences: start && end ? {
          where: {
            date: {
              gte: start,
              lte: end,
            },
          },
          orderBy: { date: "asc" },
        } : {
          orderBy: { date: "asc" },
        },
      },
      orderBy: { createdAt: "asc" },
    })

    return NextResponse.json(tasks)
  } catch (error) {
    console.error("GET /api/tasks error:", error)
    return NextResponse.json({ error: "Failed to fetch tasks" }, { status: 500 })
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
    const {
      title,
      category,
      recurrence,
      repeatDays,
      scheduledTime,
      startDate,
      endDate,
      emailReminderEnabled,
    } = body

    if (!title || typeof title !== "string" || !title.trim()) {
      return NextResponse.json({ error: "Title is required" }, { status: 400 })
    }

    // Keep only unique weekday numbers 0 (Sun) through 6 (Sat)
    const sanitizedRepeatDays: number[] = Array.isArray(repeatDays)
      ? Array.from(
          new Set(
            repeatDays
              .map(Number)
              .filter((d) => Number.isInteger(d) && d >= 0 && d <= 6)
          )
        ).sort((a, b) => a - b)
      : []

    const newTask = await prisma.task.create({
      data: {
        userId,
        title: title.trim(),
        category: category && Object.values(Category).includes(category) ? category : Category.PERSONAL,
        recurrence: recurrence && Object.values(Recurrence).includes(recurrence) ? recurrence : Recurrence.DAILY,
        repeatDays: sanitizedRepeatDays,
        scheduledTime: scheduledTime || null,
        startDate: startDate ? new Date(startDate) : new Date(),
        endDate: endDate ? new Date(endDate) : null,
        emailReminderEnabled: emailReminderEnabled !== undefined ? emailReminderEnabled : true,
      },
    })

    // Pre-generate occurrences for the immediate 14-day window around creation
    const today = new Date()
    const twoWeeksLater = new Date(today)
    twoWeeksLater.setDate(today.getDate() + 14)
    
    const startStr = formatDateKey(today)
    const endStr = formatDateKey(twoWeeksLater)

    await ensureOccurrencesForRange(startStr, endStr, userId)

    const taskWithOccurrences = await prisma.task.findUnique({
      where: { id: newTask.id },
      include: { occurrences: true },
    })

    return NextResponse.json(taskWithOccurrences, { status: 201 })
  } catch (error) {
    console.error("POST /api/tasks error:", error)
    return NextResponse.json({ error: "Failed to create task" }, { status: 500 })
  }
}
