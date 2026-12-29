"use client"

import { useEffect } from "react"
import { useSession } from "next-auth/react"
import { formatDateKey } from "@/lib/date"
import { Status } from "@/lib/types"

interface TaskSummary {
  id: string
  title: string
  scheduledTime: string | null
  occurrences: { date: string; status: Status }[]
}

/**
 * Checks once per minute (while the user has the app open and permission granted)
 * whether any pending habit matches the current local minute, and shows a browser Notification.
 */
export function ReminderChecker() {
  const { status } = useSession()

  useEffect(() => {
    if (status !== "authenticated") return
    if (typeof window === "undefined" || !("Notification" in window)) return

    const checkDueHabits = async () => {
      if (Notification.permission !== "granted") return

      const now = new Date()
      const todayKey = formatDateKey(now)
      const nowMinutes = now.getHours() * 60 + now.getMinutes()

      try {
        const res = await fetch(`/api/tasks?start=${todayKey}&end=${todayKey}`)
        if (!res.ok) return
        const tasks: TaskSummary[] = await res.json()

        for (const task of tasks) {
          if (!task.scheduledTime) continue
          const todayOcc = task.occurrences.find((o) => o.date === todayKey)
          if (!todayOcc || todayOcc.status !== Status.PENDING) continue

          const [time, modifier] = task.scheduledTime.split(" ")
          if (!time || !modifier) continue
          const [rawHours, mins] = time.split(":").map(Number)
          let hours = rawHours
          if (hours === 12) hours = 0
          if (modifier.toUpperCase() === "PM") hours += 12

          const scheduledMinutes = hours * 60 + mins
          if (scheduledMinutes !== nowMinutes) continue

          // Prevent duplicate notifications for the same habit on the same day
          const storageKey = `notified-${task.id}-${todayKey}`
          if (sessionStorage.getItem(storageKey)) continue
          sessionStorage.setItem(storageKey, "1")

          new Notification(`Habit reminder: ${task.title}`, {
            body: `Scheduled for ${task.scheduledTime}`,
          })
        }
      } catch {
        // Ignore transient network errors in the background checker
      }
    }

    const interval = setInterval(checkDueHabits, 60_000)
    return () => clearInterval(interval)
  }, [status])

  return null
}
