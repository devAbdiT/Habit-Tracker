"use client"

import React, { useEffect, useState } from "react"
import { Sparkles, RefreshCw } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"

/**
 * Calm AI-generated weekly summary card.
 * Uses sentence-case headings and clean loading/retry states.
 */
export function WeeklySummaryCard() {
  const [summary, setSummary] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const fetchSummary = async (force = false) => {
    setLoading(true)
    setErrorMessage(null)
    try {
      const res = await fetch(`/api/ai/weekly-summary${force ? "?force=true" : ""}`)
      const data = await res.json().catch(() => ({}))

      if (!res.ok) {
        console.warn("Weekly summary unavailable:", res.status, data.error || "")
        setErrorMessage(
          res.status === 503
            ? data.error || "AI insights are temporarily busy. Please try again shortly."
            : "Couldn't generate weekly insights right now."
        )
        return
      }

      if (data.summary) {
        setSummary(data.summary)
      } else {
        setErrorMessage("Couldn't generate weekly insights right now.")
      }
    } catch (e) {
      console.warn("Weekly summary network error:", e)
      setErrorMessage("Couldn't generate weekly insights right now.")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchSummary()
  }, [])

  if (errorMessage && !summary) {
    return (
      <Card className="p-5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-[var(--accent)] text-[var(--primary)] flex items-center justify-center shrink-0">
            <Sparkles className="w-4 h-4" />
          </div>
          <p className="text-sm text-[var(--muted-foreground)]">{errorMessage}</p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => fetchSummary(true)}
          disabled={loading}
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          Retry
        </Button>
      </Card>
    )
  }

  if (!summary && !loading) {
    return null
  }

  return (
    <Card>
      <CardHeader className="pb-3 flex flex-row items-center justify-between space-y-0">
        <CardTitle className="flex items-center gap-2 text-base">
          <Sparkles className="w-4 h-4 text-[var(--primary)]" />
          Weekly insight
        </CardTitle>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => fetchSummary(true)}
          disabled={loading}
          aria-label="Refresh weekly insight"
          title="Refresh weekly insight"
        >
          <RefreshCw className={`w-4 h-4 text-[var(--muted-foreground)] ${loading ? "animate-spin" : ""}`} />
        </Button>
      </CardHeader>

      <CardContent>
        {loading && !summary ? (
          <div className="animate-pulse space-y-2.5">
            <div className="h-4 bg-[var(--muted)] rounded-lg w-full" />
            <div className="h-4 bg-[var(--muted)] rounded-lg w-5/6" />
          </div>
        ) : (
          <p className="text-sm text-[var(--foreground)] leading-relaxed">
            {summary}
          </p>
        )}
      </CardContent>
    </Card>
  )
}
