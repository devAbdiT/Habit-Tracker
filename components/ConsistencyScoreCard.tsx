"use client"

import React from "react"
import { TrendingUp, TrendingDown, ArrowUpRight, Award } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"

interface ConsistencyScoreCardProps {
  score: number | null
  scoreChange?: string | null
  onViewInsights?: () => void
}

/**
 * Displays the user's overall consistency score and real week-over-week change.
 * Uses only brand accent + neutral styling (status colors reserved for status indicators).
 */
export function ConsistencyScoreCard({
  score,
  scoreChange,
  onViewInsights,
}: ConsistencyScoreCardProps) {
  const hasScore = score !== null && score !== undefined
  const changeText = scoreChange || "No data yet"
  const isUp = changeText.startsWith("+")
  const isDown = changeText.startsWith("-")

  return (
    <Card className="h-full flex flex-col justify-between">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle>Consistency score</CardTitle>
          <div className="w-9 h-9 rounded-xl bg-[var(--accent)] text-[var(--primary)] flex items-center justify-center shrink-0">
            <Award className="w-5 h-5" />
          </div>
        </div>
        <p className="text-sm text-[var(--muted-foreground)] leading-relaxed pt-1">
          {hasScore
            ? "Share of scheduled habits completed across your active routines."
            : "Log a few habits to unlock your consistency score."}
        </p>
      </CardHeader>

      <CardContent className="space-y-6 pt-4">
        <div className="flex items-baseline gap-3">
          <span className="text-5xl font-semibold tracking-tight tabular-nums text-[var(--foreground)]">
            {hasScore ? `${score}%` : "—"}
          </span>
          <span className="inline-flex items-center gap-1 text-sm font-medium text-[var(--muted-foreground)]">
            {isUp && <TrendingUp className="w-4 h-4 text-[var(--status-done)]" />}
            {isDown && <TrendingDown className="w-4 h-4 text-[var(--status-missed)]" />}
            {changeText}
          </span>
        </div>

        {onViewInsights && (
          <Button
            variant="outline"
            size="sm"
            onClick={onViewInsights}
            className="w-full"
          >
            Open tracker
            <ArrowUpRight className="w-4 h-4 text-[var(--muted-foreground)]" />
          </Button>
        )}
      </CardContent>
    </Card>
  )
}
