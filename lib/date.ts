/**
 * Date formatting helpers that stay in local time (avoiding UTC shifts from toISOString()).
 * Safe to import in both Client Components and Server Components / API routes.
 */

/**
 * Format a Date object as "YYYY-MM-DD" using the local calendar date.
 */
export function formatDateKey(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}

/**
 * Format a Date object as "YYYY-MM-DD" for a specific IANA timezone (e.g. "Asia/Riyadh").
 * Falls back to local time if no timezone is given or if the timezone is invalid.
 */
export function formatDateKeyInTimeZone(date: Date, timeZone?: string): string {
  if (!timeZone) {
    return formatDateKey(date)
  }

  try {
    // "en-CA" formats dates as YYYY-MM-DD
    return new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(date)
  } catch {
    return formatDateKey(date)
  }
}

/**
 * Parse a "YYYY-MM-DD" string into a Date object at midnight local time.
 */
export function parseDateKey(dateStr: string): Date {
  const [year, month, day] = dateStr.split("-").map(Number)
  return new Date(year, month - 1, day)
}

/**
 * Returns true if the given string is a valid IANA timezone name (e.g. "Asia/Riyadh").
 */
export function isValidTimeZone(timeZone: string): boolean {
  try {
    Intl.DateTimeFormat(undefined, { timeZone })
    return true
  } catch {
    return false
  }
}

/**
 * Returns the current hour (0-23) and minute (0-59) in the given IANA timezone.
 */
export function getTimeInTimeZone(date: Date, timeZone?: string): { hour: number; minute: number } {
  try {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: timeZone || "UTC",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).formatToParts(date)

    const rawHour = Number(parts.find((p) => p.type === "hour")?.value ?? 0)
    const minute = Number(parts.find((p) => p.type === "minute")?.value ?? 0)
    // Some runtimes return 24 for midnight with hour12: false
    const hour = rawHour === 24 ? 0 : rawHour
    return { hour, minute }
  } catch {
    return { hour: date.getHours(), minute: date.getMinutes() }
  }
}
