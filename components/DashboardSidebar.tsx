"use client"

import React from "react"
import { CalendarDays } from "lucide-react"

const MONTH_NAMES = [
  "January","February","March","April","May","June",
  "July","August","September","October","November","December"
]

interface DashboardSidebarProps {
  selectedYear: number
  selectedMonth: number
  onYearChange: (y: number) => void
  onMonthChange: (m: number) => void
}

/**
 * Compact filter panel for picking the active year and month on the dashboard.
 * Navigation links (Dashboard, Settings, Sign out) live in the shared AppShell.
 */
export function DashboardSidebar({
  selectedYear,
  selectedMonth,
  onYearChange,
  onMonthChange,
}: DashboardSidebarProps) {
  const years = [2024, 2025, 2026, 2027]

  return (
    <aside className="flex flex-col bg-[var(--card)] border-b lg:border-b-0 lg:border-r border-[var(--border)] p-4 gap-4 w-full lg:w-[176px] shrink-0">
      <div className="flex items-center gap-2">
        <CalendarDays className="w-4 h-4 text-[var(--primary)] shrink-0" />
        <p className="text-[10px] font-bold tracking-widest uppercase text-[var(--muted-foreground)]">
          Calendar
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-1 gap-3">
        <div className="flex flex-col gap-1">
          <label className="text-[10px] text-[var(--muted-foreground)] font-medium">Year</label>
          <select
            value={selectedYear}
            onChange={(e) => onYearChange(Number(e.target.value))}
            className="w-full px-2 py-1.5 text-xs rounded-lg border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] focus:outline-none focus:ring-1 focus:ring-[var(--primary)]"
          >
            {years.map((y) => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-[10px] text-[var(--muted-foreground)] font-medium">Month</label>
          <select
            value={selectedMonth}
            onChange={(e) => onMonthChange(Number(e.target.value))}
            className="w-full px-2 py-1.5 text-xs rounded-lg border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] focus:outline-none focus:ring-1 focus:ring-[var(--primary)]"
          >
            {MONTH_NAMES.map((name, i) => (
              <option key={i} value={i}>{name}</option>
            ))}
          </select>
        </div>
      </div>

      <p className="hidden lg:block text-xs font-semibold text-[var(--muted-foreground)] pt-2 border-t border-[var(--border)]">
        {MONTH_NAMES[selectedMonth]} {selectedYear}
      </p>
    </aside>
  )
}