"use client"

import React from "react"

interface OverallStatsPanelProps {
  goal: number
  completed: number
}

export function OverallStatsPanel({ goal, completed }: OverallStatsPanelProps) {
  const left = Math.max(0, goal - completed)
  const pct = goal > 0 ? Math.round((completed / goal) * 100) : 0

  const radius = 36
  const circumference = 2 * Math.PI * radius
  const strokeDashoffset = circumference - (pct / 100) * circumference

  return (
    <div className="flex flex-col gap-3 bg-[var(--card)] border border-[var(--border)] rounded-xl p-4 h-full">
      <h3 className="text-xs font-bold tracking-widest uppercase text-[var(--muted-foreground)]">Overall Status</h3>
      <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
        <span className="text-[var(--muted-foreground)]">Goal</span>
        <span className="font-bold text-[var(--foreground)] text-right">{goal}</span>
        <span className="text-[var(--muted-foreground)]">Completed</span>
        <span className="font-bold text-[var(--status-done)] text-right">{completed}</span>
        <span className="text-[var(--muted-foreground)]">Left</span>
        <span className="font-bold text-[var(--status-missed)] text-right">{left}</span>
      </div>

      <div className="flex flex-col items-center mt-auto pt-2">
        <svg width="90" height="90" viewBox="0 0 90 90">
          <circle
            cx="45" cy="45" r={radius}
            fill="none"
            stroke="var(--muted)"
            strokeWidth="10"
          />
          <circle
            cx="45" cy="45" r={radius}
            fill="none"
            stroke="var(--primary)"
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            transform="rotate(-90 45 45)"
            style={{ transition: "stroke-dashoffset 0.6s ease" }}
          />
          <text
            x="45" y="49"
            textAnchor="middle"
            fontSize="13"
            fontWeight="700"
            fill="var(--foreground)"
          >
            {pct}%
          </text>
        </svg>
      </div>
    </div>
  )
}