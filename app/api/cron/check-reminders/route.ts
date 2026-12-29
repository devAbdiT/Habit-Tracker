import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { Resend } from "resend"
import { getReminderEmailTemplate } from "@/lib/email-template"
import { Status } from "@prisma/client"
import { formatDateKeyInTimeZone, getTimeInTimeZone } from "@/lib/date"

// Note: Email works reliably across all devices/browsers with no permission prompt needed,
// making it a good default for users who skip or deny push permission.

export async function GET(request: Request) {
  // Lazily initialise Resend inside the handler so the module can be imported
  // during `next build` even when RESEND_API_KEY is not set at build time.
  const resend = new Resend(process.env.RESEND_API_KEY)
  const APP_URL = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"

  try {
    // Reject the request if CRON_SECRET is missing or does not match
    const authHeader = request.headers.get("authorization")
    const cronSecret = process.env.CRON_SECRET
    if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const now = new Date()

    // Find all pending occurrences that haven't had a reminder sent yet
    const pendingOccurrences = await prisma.occurrence.findMany({
      where: {
        status: Status.PENDING,
        lastReminderSentAt: null,
      },
      include: {
        task: {
          include: {
            user: true,
          },
        },
      },
    })

    const emailsToSend = []
    const occurrencesToUpdate: string[] = []

    for (const occurrence of pendingOccurrences) {
      const task = occurrence.task
      const user = task.user

      if (
        !user.email ||
        !user.emailRemindersEnabled ||
        !task.emailReminderEnabled ||
        !task.scheduledTime
      ) {
        continue
      }

      // Evaluate "today" and current time in the user's own timezone
      const userTimeZone = user.timezone || "UTC"
      const userToday = formatDateKeyInTimeZone(now, userTimeZone)
      if (occurrence.date !== userToday) {
        continue
      }

      // Parse the scheduled time (e.g. "07:00 AM")
      const [time, modifier] = task.scheduledTime.split(" ")
      if (!time || !modifier) continue

      const [rawHours, minutes] = time.split(":").map(Number)
      let scheduledHours = rawHours
      if (scheduledHours === 12) scheduledHours = 0
      if (modifier.toUpperCase() === "PM") scheduledHours += 12

      const { hour: nowHour, minute: nowMinute } = getTimeInTimeZone(now, userTimeZone)
      const nowTotalMinutes = nowHour * 60 + nowMinute
      const scheduledTotalMinutes = scheduledHours * 60 + minutes

      // Only send if the user's local clock has reached the scheduled time
      if (nowTotalMinutes >= scheduledTotalMinutes) {
        emailsToSend.push({
          from: "Habit Tracker <reminders@resend.dev>", // Replace with your verified domain
          to: user.email,
          subject: `Reminder: ${task.title}`,
          html: getReminderEmailTemplate(task.title, task.scheduledTime, APP_URL),
        })

        occurrencesToUpdate.push(occurrence.id)
      }
    }

    if (emailsToSend.length > 0) {
      await resend.batch.send(emailsToSend)

      await prisma.occurrence.updateMany({
        where: { id: { in: occurrencesToUpdate } },
        data: { lastReminderSentAt: now },
      })
    }

    return NextResponse.json({
      success: true,
      processed: emailsToSend.length,
      message: `Sent ${emailsToSend.length} email reminders.`,
    })
  } catch (error) {
    console.error("Error in check-reminders cron:", error)
    return NextResponse.json({ error: "Failed to process reminders" }, { status: 500 })
  }
}
