import { describe, it, expect, vi, beforeAll, afterAll } from "vitest"
import { calculateStreaks } from "./streaks"
import { Recurrence, Status } from "./types"

// Mock Date to control "today" in tests (2024-01-15 22:30 UTC = 2024-01-16 01:30 in Asia/Riyadh UTC+3)
const MOCK_TODAY = new Date("2024-01-15T12:00:00Z")

describe("calculateStreaks", () => {
  beforeAll(() => {
    vi.useFakeTimers()
    vi.setSystemTime(MOCK_TODAY)
  })

  afterAll(() => {
    vi.useRealTimers()
  })

  const baseTask = {
    startDate: new Date("2024-01-10T00:00:00Z"),
    endDate: null,
    recurrence: Recurrence.DAILY,
    repeatDays: [] as number[],
  }

  it("calculates an unbroken streak", () => {
    const occurrences = [
      { date: "2024-01-10", status: Status.DONE },
      { date: "2024-01-11", status: Status.DONE },
      { date: "2024-01-12", status: Status.DONE },
      { date: "2024-01-13", status: Status.DONE },
      { date: "2024-01-14", status: Status.DONE },
      { date: "2024-01-15", status: Status.DONE }, // Today
    ]

    const result = calculateStreaks(occurrences, baseTask)
    expect(result.currentStreak).toBe(6)
    expect(result.bestStreak).toBe(6)
  })

  it("breaks streak on MISSED day", () => {
    const occurrences = [
      { date: "2024-01-10", status: Status.DONE },
      { date: "2024-01-11", status: Status.DONE },
      { date: "2024-01-12", status: Status.MISSED }, // Breaks streak
      { date: "2024-01-13", status: Status.DONE },
      { date: "2024-01-14", status: Status.DONE },
      { date: "2024-01-15", status: Status.DONE }, // Today
    ]

    const result = calculateStreaks(occurrences, baseTask)
    expect(result.currentStreak).toBe(3)
    expect(result.bestStreak).toBe(3)
  })

  it("does NOT break streak on SKIPPED day (and does not increment it)", () => {
    const occurrences = [
      { date: "2024-01-10", status: Status.DONE },
      { date: "2024-01-11", status: Status.DONE },
      { date: "2024-01-12", status: Status.SKIPPED }, // Preserves streak
      { date: "2024-01-13", status: Status.DONE },
      { date: "2024-01-14", status: Status.DONE },
      { date: "2024-01-15", status: Status.DONE },
    ]

    const result = calculateStreaks(occurrences, baseTask)
    expect(result.currentStreak).toBe(5)
    expect(result.bestStreak).toBe(5)
  })

  it("breaks streak on past PENDING day", () => {
    const occurrences = [
      { date: "2024-01-10", status: Status.DONE },
      { date: "2024-01-11", status: Status.DONE },
      { date: "2024-01-12", status: Status.DONE },
      { date: "2024-01-13", status: Status.PENDING }, // Breaks streak
      { date: "2024-01-14", status: Status.DONE },
      { date: "2024-01-15", status: Status.DONE },
    ]

    const result = calculateStreaks(occurrences, baseTask)
    expect(result.currentStreak).toBe(2)
    expect(result.bestStreak).toBe(3)
  })

  it("does not break streak for today's PENDING day", () => {
    const occurrences = [
      { date: "2024-01-10", status: Status.DONE },
      { date: "2024-01-11", status: Status.DONE },
      { date: "2024-01-12", status: Status.DONE },
      { date: "2024-01-13", status: Status.DONE },
      { date: "2024-01-14", status: Status.DONE },
      { date: "2024-01-15", status: Status.PENDING }, // Today
    ]

    const result = calculateStreaks(occurrences, baseTask)
    expect(result.currentStreak).toBe(5)
    expect(result.bestStreak).toBe(5)
  })

  it("breaks streak for missing record on expected date", () => {
    const occurrences = [
      { date: "2024-01-10", status: Status.DONE },
      { date: "2024-01-11", status: Status.DONE },
      // 2024-01-12 is missing
      { date: "2024-01-13", status: Status.DONE },
      { date: "2024-01-14", status: Status.DONE },
      { date: "2024-01-15", status: Status.DONE },
    ]

    const result = calculateStreaks(occurrences, baseTask)
    expect(result.currentStreak).toBe(3)
    expect(result.bestStreak).toBe(3)
  })

  it("respects chosen repeatDays and ignores unscheduled weekdays", () => {
    // 2024-01-10 is Wed(3), 11 Thu(4), 12 Fri(5), 13 Sat(6), 14 Sun(0), 15 Mon(1)
    const monWedFriTask = {
      ...baseTask,
      repeatDays: [1, 3, 5],
    }

    const occurrences = [
      { date: "2024-01-10", status: Status.DONE }, // Wed
      { date: "2024-01-12", status: Status.DONE }, // Fri
      { date: "2024-01-15", status: Status.DONE }, // Mon
    ]

    const result = calculateStreaks(occurrences, monWedFriTask)
    expect(result.currentStreak).toBe(3)
    expect(result.bestStreak).toBe(3)
  })

  it("uses the provided timezone when evaluating today", () => {
    // Temporarily jump to 2024-01-15 22:30 UTC (already Jan 16 in Asia/Riyadh UTC+3)
    vi.setSystemTime(new Date("2024-01-15T22:30:00Z"))

    const occurrences = [
      { date: "2024-01-10", status: Status.DONE },
      { date: "2024-01-11", status: Status.DONE },
      { date: "2024-01-12", status: Status.DONE },
      { date: "2024-01-13", status: Status.DONE },
      { date: "2024-01-14", status: Status.DONE },
      { date: "2024-01-15", status: Status.PENDING }, // Still today in UTC, yesterday in Riyadh!
    ]

    expect(calculateStreaks(occurrences, baseTask, "UTC").currentStreak).toBe(5)
    expect(calculateStreaks(occurrences, baseTask, "Asia/Riyadh").currentStreak).toBe(0)

    // Restore mock time
    vi.setSystemTime(MOCK_TODAY)
  })
})
