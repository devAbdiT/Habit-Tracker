import { Status } from "@/lib/types"
import { isTaskScheduledOnDate, SchedulableTask } from "@/lib/recurrence"
import { formatDateKey, formatDateKeyInTimeZone, parseDateKey } from "@/lib/date"

interface OccurrenceData {
  date: string // YYYY-MM-DD
  status: Status
}

export interface StreakResult {
  currentStreak: number
  bestStreak: number
}

/**
 * Calculates current and best streaks for a task.
 * - Uses `timeZone` (when provided) to determine "today".
 * - SKIPPED days do NOT break a streak (and do not add to the count).
 * - Today's PENDING day does NOT break an active streak.
 */
export function calculateStreaks(
  occurrences: OccurrenceData[],
  task: SchedulableTask,
  timeZone?: string
): StreakResult {
  const todayKey = formatDateKeyInTimeZone(new Date(), timeZone)
  const today = parseDateKey(todayKey)

  const startDate = new Date(task.startDate)
  startDate.setHours(0, 0, 0, 0)

  let endLimit = today
  if (task.endDate) {
    const endDate = new Date(task.endDate)
    endDate.setHours(0, 0, 0, 0)
    if (endDate < endLimit) {
      endLimit = endDate
    }
  }

  // O(1) lookup map from YYYY-MM-DD -> Status
  const occurrenceMap = new Map<string, Status>()
  for (const occ of occurrences) {
    occurrenceMap.set(occ.date, occ.status)
  }

  let currentStreak = 0
  let bestStreak = 0
  let currentRun = 0

  const current = new Date(startDate)
  while (current <= endLimit) {
    if (isTaskScheduledOnDate(task, current)) {
      const dateKey = formatDateKey(current)
      const status = occurrenceMap.get(dateKey)

      if (status === Status.DONE) {
        currentRun++
        if (currentRun > bestStreak) {
          bestStreak = currentRun
        }
      } else if (status === Status.SKIPPED) {
        // Skipped days preserve the current streak without adding to it
      } else if (dateKey === todayKey && status === Status.PENDING) {
        // Today's PENDING doesn't break an active streak
      } else {
        // MISSED, past PENDING, or missing record breaks the streak
        currentRun = 0
      }
    }
    current.setDate(current.getDate() + 1)
  }

  currentStreak = currentRun

  return { currentStreak, bestStreak }
}
