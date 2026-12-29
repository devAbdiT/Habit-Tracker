"use client"

import React from "react"
import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

interface OverallStatsPanelProps {
  goal: number
  completed: number
  title?: string
  showTrackerLink?: boolean
}

/**
 * Displays a calm sage-green progress ring alongside clear done/remaining counts.
 * Uses only the brand accent color (no status colors for decorative strokes).
 */
export function OverallStatsPanel({
  goal,
  completed,
  title = "Today's progress",
  showTrackerLink = false,
}: OverallStatsPanelProps) {
  const left = Math.max(0, goal - completed)
  const pct = goal > 0 ? Math.round((completed / goal) * 100) : 0

  const radius = 44
  const circumference = 2 * Math.PI * radius
  const strokeDashoffset = circumference - (pct / 100) * circumference

  return (
    <Card className="h-full flex flex-col justify-between">
      <CardHeader className="pb-4">
        <CardTitle>{title}</CardTitle>
      </CardHeader>

      <CardContent className="flex flex-col sm:flex-row items-center gap-6">
        {/* Progress Ring */}
        <div className="relative shrink-0">
          <svg
            width="112"
            height="112"
            viewBox="0 0 112 112"
            role="img"
            aria-label={`${pct}% completed`}
          >
            <circle
              cx="56"
              cy="56"
              r={radius}
              fill="none"
              stroke="var(--muted)"
              strokeWidth="10"
            />
            <circle
              cx="56"
              cy="56"
              r={radius}
              fill="none"
              stroke="var(--primary)"
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              transform="rotate(-90 56 56)"
              style={{ transition: "stroke-dashoffset 0.5s ease" }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-2xl font-semibold tabular-nums text-[var(--foreground)]">
              {pct}%
            </span>
            <span className="text-xs text-[var(--muted-foreground)]">done</span>
          </div>
        </div>

        {/* Summary Counts */}
        <div className="flex-1 w-full space-y-3">
          <div className="grid grid-cols-3 sm:grid-cols-2 gap-3 text-center sm:text-left">
            <div>
              <p className="text-xs text-[var(--muted-foreground)]">Completed</p>
              <p className="text-xl font-semibold tabular-nums text-[var(--foreground)] mt-0.5">
                {completed}
              </p>
            </div>
            <div>
              <p className="text-xs text-[var(--muted-foreground)]">Remaining</p>
              <p className="text-xl font-semibold tabular-nums text-[var(--foreground)] mt-0.5">
                {left}
              </p>
            </div>
            <div className="sm:hidden">
              <p className="text-xs text-[var(--muted-foreground)]">Scheduled</p>
              <p className="text-xl font-semibold tabular-nums text-[var(--foreground)] mt-0.5">
                {goal}
              </p>
            </div>
          </div>

          {showTrackerLink && (
            <Link
              href="/tracker"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--primary)] hover:underline pt-1"
            >
              Open tracker
              <ArrowRight className="w-4 h-4" />
            </Link>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
