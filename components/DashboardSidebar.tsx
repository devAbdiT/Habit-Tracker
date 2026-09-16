"use client"

import React from "react"
import { Sparkles, Settings } from "lucide-react"
import Link from "next/link"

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

export function DashboardSidebar({
  selectedYear,
  selectedMonth,
  onYearChange,
  onMonthChange,
}: DashboardSidebarProps) {
  const years = [2024, 2025, 2026, 2027]

  return (
    <aside className="flex flex-col md:flex-col bg-[var(--card)] border-b md:border-b-0 md:border-r border-[var(--border)] p-4 gap-6 w-full md:w-[180px] shrink-0">
      <div className="flex flex-col items-center gap-2 pt-2">
        <div className="w-10 h-10 rounded-xl bg-[var(--primary)] text-[var(--primary-foreground)] flex items-center justify-center shadow-md">
          <Sparkles className="w-5 h-5" />
        </div>
        <span className="font-bold text-sm tracking-tight text-[var(--foreground)] text-center leading-tight">
          HABIT TRACKER
        </span>
        <span className="text-xs font-semibold text-[var(--muted-foreground)]">
          - {MONTH_NAMES[selectedMonth]} -
        </span>
      </div>

      <div className="border-t border-[var(--border)]" />

      <div className="flex flex-col gap-3">
        <p className="text-[10px] font-bold tracking-widest uppercase text-[var(--muted-foreground)]">
          Calendar Settings
        </p>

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

      <div className="border-t border-[var(--border)]" />

      <div className="flex flex-col gap-2 mt-auto">
        <Link
          href="/settings"
          className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--muted)] transition-colors"
        >
          <Settings className="w-3.5 h-3.5" />
          Settings
        </Link>
      </div>
    </aside>
  )
}