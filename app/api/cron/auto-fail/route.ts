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

    // Determine "today" in the configured local timezone (optional ?timezone= query param or APP_TIMEZONE env var)
    const { searchParams } = new URL(request.url)
    const timeZone = searchParams.get("timezone") || process.env.APP_TIMEZONE
    const today = formatDateKeyInTimeZone(new Date(), timeZone)

    // Only mark pending occurrences strictly BEFORE today as missed (never fail today's habits)
    const result = await prisma.occurrence.updateMany({
      where: {
        status: Status.PENDING,
        date: {
          lt: today,
        },
      },
      data: {
        status: Status.MISSED,
      },
    })

    return NextResponse.json({
      success: true,
      today,
      processed: result.count,
      message: `Automatically marked ${result.count} pending habits before ${today} as missed.`,
    })
  } catch (error) {
    console.error("Error in auto-fail cron:", error)
    return NextResponse.json({ error: "Failed to process auto-fail" }, { status: 500 })
  }
}
