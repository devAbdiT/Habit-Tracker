import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { Category, Recurrence } from "@/lib/types"
import { auth } from "@/auth"

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { id } = await params

    const task = await prisma.task.findFirst({
      where: { id, userId: session.user.id },
      include: {
        occurrences: {
          orderBy: { date: "desc" },
        },
      },
    })

    if (!task) {
      return NextResponse.json({ error: "Task not found" }, { status: 404 })
    }

    return NextResponse.json(task)
  } catch (error) {
    console.error("GET /api/tasks/[id] error:", error)
    return NextResponse.json({ error: "Failed to fetch task" }, { status: 500 })
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { id } = await params
    const body = await request.json()
    const {
      title,
      category,
      recurrence,
      repeatDays,
      scheduledTime,
      startDate,
      endDate,
      archived,
      emailReminderEnabled,
    } = body

    const existingTask = await prisma.task.findUnique({
      where: { id, userId: session.user.id },
    })

    if (!existingTask) {
      return NextResponse.json({ error: "Task not found" }, { status: 404 })
    }

    const sanitizedRepeatDays: number[] | undefined = Array.isArray(repeatDays)
      ? Array.from(
          new Set(
            repeatDays
              .map(Number)
              .filter((d) => Number.isInteger(d) && d >= 0 && d <= 6)
          )
        ).sort((a, b) => a - b)
      : undefined

    const updatedTask = await prisma.task.update({
      where: { id },
      data: {
        ...(title !== undefined && { title: title.trim() }),
        ...(category !== undefined && {
          category: category && Object.values(Category).includes(category) ? category : null,
        }),
        ...(recurrence !== undefined && {
          recurrence: Object.values(Recurrence).includes(recurrence) ? recurrence : existingTask.recurrence,
        }),
        ...(sanitizedRepeatDays !== undefined && { repeatDays: sanitizedRepeatDays }),
        ...(scheduledTime !== undefined && { scheduledTime }),
        ...(startDate !== undefined && { startDate: new Date(startDate) }),
        ...(endDate !== undefined && { endDate: endDate ? new Date(endDate) : null }),
        ...(archived !== undefined && { archived: Boolean(archived) }),
        ...(emailReminderEnabled !== undefined && { emailReminderEnabled: Boolean(emailReminderEnabled) }),
      },
      include: {
        occurrences: true,
      },
    })

    return NextResponse.json(updatedTask)
  } catch (error) {
    console.error("PATCH /api/tasks/[id] error:", error)
    return NextResponse.json({ error: "Failed to update task" }, { status: 500 })
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { id } = await params

    const existingTask = await prisma.task.findUnique({
      where: { id, userId: session.user.id },
    })

    if (!existingTask) {
      return NextResponse.json({ error: "Task not found" }, { status: 404 })
    }

    await prisma.task.delete({
      where: { id },
    })

    return NextResponse.json({ success: true, message: "Task deleted successfully" })
  } catch (error) {
    console.error("DELETE /api/tasks/[id] error:", error)
    return NextResponse.json({ error: "Failed to delete task" }, { status: 500 })
  }
}
