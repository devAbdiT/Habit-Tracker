import { describe, it, expect } from "vitest"
import { isTaskScheduledOnDate, SchedulableTask } from "./recurrence"
import { Recurrence } from "./types"

describe("isTaskScheduledOnDate", () => {
  it("schedules DAILY tasks on and after startDate, respecting endDate", () => {
    const task: SchedulableTask = {
      startDate: new Date(2026, 0, 10),
      endDate: new Date(2026, 0, 12),
      recurrence: Recurrence.DAILY,
      repeatDays: [],
    }

    expect(isTaskScheduledOnDate(task, new Date(2026, 0, 9))).toBe(false)
    expect(isTaskScheduledOnDate(task, new Date(2026, 0, 10))).toBe(true)
    expect(isTaskScheduledOnDate(task, new Date(2026, 0, 11))).toBe(true)
    expect(isTaskScheduledOnDate(task, new Date(2026, 0, 12))).toBe(true)
    expect(isTaskScheduledOnDate(task, new Date(2026, 0, 13))).toBe(false)
  })

  it("schedules WEEKLY tasks on the same day of week as startDate", () => {
    // 2026-01-05 is Monday (1)
    const task: SchedulableTask = {
      startDate: new Date(2026, 0, 5),
      endDate: null,
      recurrence: Recurrence.WEEKLY,
      repeatDays: [],
    }

    expect(isTaskScheduledOnDate(task, new Date(2026, 0, 5))).toBe(true)
    expect(isTaskScheduledOnDate(task, new Date(2026, 0, 6))).toBe(false)
    expect(isTaskScheduledOnDate(task, new Date(2026, 0, 12))).toBe(true)
  })

  it("schedules MONTHLY tasks on the same day of month as startDate", () => {
    const task: SchedulableTask = {
      startDate: new Date(2026, 0, 15),
      endDate: null,
      recurrence: Recurrence.MONTHLY,
      repeatDays: [],
    }

    expect(isTaskScheduledOnDate(task, new Date(2026, 0, 15))).toBe(true)
    expect(isTaskScheduledOnDate(task, new Date(2026, 1, 15))).toBe(true)
    expect(isTaskScheduledOnDate(task, new Date(2026, 1, 14))).toBe(false)
  })

  it("schedules YEARLY tasks on the same month and day as startDate", () => {
    const task: SchedulableTask = {
      startDate: new Date(2026, 4, 20), // May 20
      endDate: null,
      recurrence: Recurrence.YEARLY,
      repeatDays: [],
    }

    expect(isTaskScheduledOnDate(task, new Date(2026, 4, 20))).toBe(true)
    expect(isTaskScheduledOnDate(task, new Date(2027, 4, 20))).toBe(true)
    expect(isTaskScheduledOnDate(task, new Date(2027, 4, 21))).toBe(false)
  })

  it("uses chosen repeatDays instead of default recurrence when non-empty", () => {
    // 2026-01-05 Mon(1), 06 Tue(2), 07 Wed(3), 08 Thu(4), 09 Fri(5)
    const task: SchedulableTask = {
      startDate: new Date(2026, 0, 5),
      endDate: null,
      recurrence: Recurrence.DAILY,
      repeatDays: [1, 3, 5], // Mon, Wed, Fri
    }

    expect(isTaskScheduledOnDate(task, new Date(2026, 0, 5))).toBe(true) // Mon
    expect(isTaskScheduledOnDate(task, new Date(2026, 0, 6))).toBe(false) // Tue
    expect(isTaskScheduledOnDate(task, new Date(2026, 0, 7))).toBe(true) // Wed
    expect(isTaskScheduledOnDate(task, new Date(2026, 0, 8))).toBe(false) // Thu
    expect(isTaskScheduledOnDate(task, new Date(2026, 0, 9))).toBe(true) // Fri
  })
})
