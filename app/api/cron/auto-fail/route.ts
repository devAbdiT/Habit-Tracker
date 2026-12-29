import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { Status } from "@prisma/client"
import { formatDateKeyInTimeZone } from "@/lib/date"

export async function GET(request: Request) {
  try {
    // Reject the request if CRON_SECRET is missing or does not match
    const authHeader = request.headers.get("authorization")
    const cronSecret = process.env.CRON_SECRET
    if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const now = new Date()

    // Load pending occurrences along with each owner's timezone
    const pendingOccurrences = await prisma.occurrence.findMany({
      where: {
        status: Status.PENDING,
      },
      select: {
        id: true,
        date: true,
        task: {
          select: {
            user: {
              select: {
                timezone: true,
              },
            },
          },
        },
      },
    })

    // Cache today's date string per timezone so we only format each timezone once
    const todayByTz = new Map<string, string>()
    const idsToFail: string[] = []

    for (const occ of pendingOccurrences) {
      const tz = occ.task.user.timezone || "UTC"
      let userToday = todayByTz.get(tz)
      if (!userToday) {
        userToday = formatDateKeyInTimeZone(now, tz)
        todayByTz.set(tz, userToday)
      }

      // Strictly BEFORE the user's own local today (never fail today's habits)
      if (occ.date < userToday) {
        idsToFail.push(occ.id)
      }
    }

    if (idsToFail.length > 0) {
      await prisma.occurrence.updateMany({
        where: { id: { in: idsToFail } },
        data: { status: Status.MISSED },
      })
    }

    return NextResponse.json({
      success: true,
      processed: idsToFail.length,
      message: `Automatically marked ${idsToFail.length} overdue pending habits as missed.`,
    })
  } catch (error) {
    console.error("Error in auto-fail cron:", error)
    return NextResponse.json({ error: "Failed to process auto-fail" }, { status: 500 })
  }
}
