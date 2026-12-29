import { describe, it, expect } from "vitest"
import {
  formatDateKey,
  formatDateKeyInTimeZone,
  parseDateKey,
  isValidTimeZone,
  getTimeInTimeZone,
} from "./date"

describe("date helpers", () => {
  it("formats local calendar dates as YYYY-MM-DD with zero padding", () => {
    expect(formatDateKey(new Date(2026, 0, 5))).toBe("2026-01-05")
    expect(formatDateKey(new Date(2026, 11, 29))).toBe("2026-12-29")
  })

  it("parses YYYY-MM-DD into a local midnight Date", () => {
    const parsed = parseDateKey("2026-03-07")
    expect(parsed.getFullYear()).toBe(2026)
    expect(parsed.getMonth()).toBe(2) // March (0-indexed)
    expect(parsed.getDate()).toBe(7)
    expect(parsed.getHours()).toBe(0)
    expect(parsed.getMinutes()).toBe(0)
  })

  it("formats dates in a specific IANA timezone across midnight boundaries", () => {
    // 2026-12-29 22:30 UTC is already 2026-12-30 01:30 in Asia/Riyadh (UTC+3)
    const lateUtc = new Date("2026-12-29T22:30:00Z")
    expect(formatDateKeyInTimeZone(lateUtc, "UTC")).toBe("2026-12-29")
    expect(formatDateKeyInTimeZone(lateUtc, "Asia/Riyadh")).toBe("2026-12-30")
  })

  it("falls back to local date formatting when timezone is invalid", () => {
    const d = new Date(2026, 5, 15)
    expect(formatDateKeyInTimeZone(d, "Not/A_Timezone")).toBe("2026-06-15")
  })

  it("validates IANA timezone names", () => {
    expect(isValidTimeZone("UTC")).toBe(true)
    expect(isValidTimeZone("Asia/Riyadh")).toBe(true)
    expect(isValidTimeZone("America/New_York")).toBe(true)
    expect(isValidTimeZone("Invalid/Zone")).toBe(false)
  })

  it("returns hour and minute in the target timezone", () => {
    const instant = new Date("2026-12-29T10:15:00Z")
    expect(getTimeInTimeZone(instant, "UTC")).toEqual({ hour: 10, minute: 15 })
    expect(getTimeInTimeZone(instant, "Asia/Riyadh")).toEqual({ hour: 13, minute: 15 })
  })
})
