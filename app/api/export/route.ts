import { NextResponse } from "next/server"
import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"
import { formatDateKeyInTimeZone } from "@/lib/date"

const WEEKDAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]

/**
 * Safely escapes a CSV cell value according to RFC 4180.
 */
function csvCell(value: string | number | boolean | null | undefined): string {
  const str = value === null || value === undefined ? "" : String(value)
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`
  }
  return str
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
    const todayKey = formatDateKeyInTimeZone(new Date(), user?.timezone || "UTC")

    const tasks = await prisma.task.findMany({
      where: { userId },
      include: {
        occurrences: {
          orderBy: { date: "asc" },
        },
      },
      orderBy: { createdAt: "asc" },
    })

    const header = [
      "Habit",
      "Category",
      "Recurrence",
      "RepeatDays",
      "ScheduledTime",
      "Archived",
      "Date",
      "Status",
      "Notes",
    ].join(",")

    const rows: string[] = [header]

    for (const task of tasks) {
      const repeatDaysLabel =
        task.repeatDays && task.repeatDays.length > 0
          ? task.repeatDays.map((d) => WEEKDAY_NAMES[d] ?? d).join(";")
          : ""

      if (task.occurrences.length === 0) {
        rows.push(
          [
            task.title,
            task.category ?? "PERSONAL",
            task.recurrence,
            repeatDaysLabel,
            task.scheduledTime ?? "",
            task.archived,
            "",
            "",
            "",
          ]
            .map(csvCell)
            .join(",")
        )
      } else {
        for (const occ of task.occurrences) {
          rows.push(
            [
              task.title,
              task.category ?? "PERSONAL",
              task.recurrence,
              repeatDaysLabel,
              task.scheduledTime ?? "",
              task.archived,
              occ.date,
              occ.status,
              occ.notes ?? "",
            ]
              .map(csvCell)
              .join(",")
          )
        }
      }
    }

    const csv = rows.join("\n")

    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="serene-habit-export-${todayKey}.csv"`,
      },
    })
  } catch (error) {
    console.error("GET /api/export error:", error)
    return NextResponse.json({ error: "Failed to export CSV" }, { status: 500 })
  }
}
