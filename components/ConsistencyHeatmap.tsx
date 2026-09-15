"use client"

import React, { useState } from "react"
import { TaskWithOccurrences } from "@/components/HabitMatrixTable"
import { Status } from "@prisma/client"

interface ConsistencyHeatmapProps {
  tasks: TaskWithOccurrences[]
  columns: { key: string; dateLabel: string; dayLabel: string; isToday?: boolean }[]
  selectedYear: number
  selectedMonth: number
}

const MONTH_NAMES = [
  "January","February","March","April","May","June",
  "July","August","September","October","November","December"
]
const DOW = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]

function getColor(pct: number | null): string {
  if (pct === null) return "var(--muted)"
  if (pct === 0)    return "#ef4444"
  if (pct < 0.4)   return "#f97316"
  if (pct < 0.7)   return "#84cc16"
  if (pct < 1.0)   return "#22c55e"
  return "#15803d"
}

function getOpacity(pct: number | null): number {
  if (pct === null) return 0.15
  if (pct === 0)    return 0.5
  return 0.35 + pct * 0.65
}

export function ConsistencyHeatmap({ tasks, columns, selectedYear, selectedMonth }: ConsistencyHeatmapProps) {
  const [tooltip, setTooltip] = useState<{
    text: string; done: number; total: number; x: number; y: number
  } | null>(null)

  // Build a map: date string -> { done, total, pct }
  const dayMap: Record<string, { done: number; total: number; pct: number | null }> = {}
  
  // Get today's date as YYYY-MM-DD in local time
  const today = new Date()
  const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`

  columns.forEach((col) => {
    let done = 0; let total = 0
    tasks.forEach((t) => {
      const occ = t.occurrences.find((o) => o.date === col.key)
      if (occ) {
        total++
        if (occ.status === Status.DONE) done++
      }
    })
    
    let pct: number | null = null
    // Only calculate a percentage (and potentially show red) if the day is not in the future
    if (col.key <= todayStr && total > 0) {
      pct = done / total
    }
    
    dayMap[col.key] = { done, total, pct }
  })

  // Build a 7-row (Mon-Sun) x N-col (weeks) grid for the selected month
  // Find the Monday of the week containing the 1st of the month
  const firstDay = new Date(selectedYear, selectedMonth, 1)
  // Offset so week starts on Monday (1=Mon ... 0=Sun treated as 6)
  const startOffset = (firstDay.getDay() + 6) % 7  // 0=Mon, 6=Sun
  const daysInMonth = new Date(selectedYear, selectedMonth + 1, 0).getDate()

  // Build week columns: each column is an array of 7 day entries (Mon-Sun)
  const totalCells = startOffset + daysInMonth
  const numWeeks = Math.ceil(totalCells / 7)

  const weeks: Array<Array<{ date: string; day: number } | null>> = []
  for (let w = 0; w < numWeeks; w++) {
    const week: Array<{ date: string; day: number } | null> = []
    for (let d = 0; d < 7; d++) {
      const dayOfMonth = w * 7 + d - startOffset + 1
      if (dayOfMonth < 1 || dayOfMonth > daysInMonth) {
        week.push(null)
      } else {
        const mm = String(selectedMonth + 1).padStart(2, "0")
        const dd = String(dayOfMonth).padStart(2, "0")
        week.push({ date: `${selectedYear}-${mm}-${dd}`, day: dayOfMonth })
      }
    }
    weeks.push(week)
  }

  const CELL = 28  // px, size of each square

  return (
    <div className="flex flex-col gap-4 w-full h-full">
      {/* Header */}
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-bold tracking-widest uppercase text-[var(--muted-foreground)]">
          {MONTH_NAMES[selectedMonth]} {selectedYear} — Consistency Heatmap
        </span>
        {/* Legend */}
        <div className="flex items-center gap-1.5 text-[10px] text-[var(--muted-foreground)]">
          <span>Less</span>
          {[null, 0, 0.35, 0.7, 1].map((p, i) => (
            <div
              key={i}
              className="rounded-sm"
              style={{
                width: 12, height: 12,
                backgroundColor: getColor(p),
                opacity: getOpacity(p),
              }}
            />
          ))}
          <span>More</span>
        </div>
      </div>

      {/* Grid */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {/* Day-of-week labels */}
        <div className="flex flex-col gap-1 shrink-0" style={{ paddingTop: 0 }}>
          {DOW.map((d) => (
            <div
              key={d}
              className="flex items-center justify-end pr-1 text-[9px] text-[var(--muted-foreground)] font-medium"
              style={{ height: CELL }}
            >
              {d}
            </div>
          ))}
        </div>

        {/* Week columns */}
        <div className="flex gap-1">
          {weeks.map((week, wi) => (
            <div key={wi} className="flex flex-col gap-1">
              {week.map((cell, di) => {
                if (!cell) {
                  return (
                    <div
                      key={di}
                      style={{ width: CELL, height: CELL }}
                    />
                  )
                }
                const stats = dayMap[cell.date]
                const pct = stats ? (stats.total > 0 ? stats.pct : null) : null
                const isToday = columns.find((c) => c.key === cell.date)?.isToday

                return (
                  <div
                    key={cell.date}
                    className="rounded-md cursor-pointer transition-transform hover:scale-110 flex items-center justify-center relative"
                    style={{
                      width: CELL,
                      height: CELL,
                      backgroundColor: getColor(pct),
                      opacity: getOpacity(pct),
                      outline: isToday ? "2px solid var(--primary)" : undefined,
                      outlineOffset: 2,
                    }}
                    onMouseEnter={(e) => {
                      const rect = e.currentTarget.getBoundingClientRect()
                      setTooltip({
                        text: `${DOW[di]} ${cell.day} ${MONTH_NAMES[selectedMonth]}`,
                        done: stats?.done ?? 0,
                        total: stats?.total ?? 0,
                        x: rect.left,
                        y: rect.top,
                      })
                    }}
                    onMouseLeave={() => setTooltip(null)}
                  >
                    <span
                      className="text-[9px] font-bold select-none"
                      style={{ color: pct !== null && pct > 0.3 ? "white" : "var(--foreground)" }}
                    >
                      {cell.day}
                    </span>
                  </div>
                )
              })}
            </div>
          ))}
        </div>
      </div>

      {/* Tooltip */}
      {tooltip && (
        <div
          className="fixed z-50 pointer-events-none bg-[var(--card)] border border-[var(--border)] rounded-lg px-3 py-2 text-xs shadow-xl"
          style={{ left: tooltip.x + 14, top: tooltip.y - 56 }}
        >
          <p className="font-semibold text-[var(--foreground)]">{tooltip.text}</p>
          <p className="text-[var(--muted-foreground)] mt-0.5">
            {tooltip.done} / {tooltip.total} habits completed
            {tooltip.total > 0 && (
              <span className="ml-1 font-bold" style={{ color: getColor(tooltip.done / tooltip.total) }}>
                ({Math.round((tooltip.done / tooltip.total) * 100)}%)
              </span>
            )}
          </p>
        </div>
      )}
    </div>
  )
}