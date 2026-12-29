"use client"

import React, { useEffect, useState } from "react"
import { Sparkles, RefreshCw } from "lucide-react"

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
        // Use warn instead of error so temporary 503s don't trigger a noisy dev overlay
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
      <div className="bg-[var(--primary)]/5 dark:bg-[var(--primary)]/10 border border-[var(--primary)]/20 p-4 rounded-xl flex items-center justify-between m-4 text-xs text-[var(--muted-foreground)]">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-[var(--primary)]" />
          <span>{errorMessage}</span>
        </div>
        <button
          onClick={() => fetchSummary(true)}
          disabled={loading}
          className="flex items-center gap-1 text-[var(--primary)] hover:underline font-medium cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} /> Retry
        </button>
      </div>
    )
  }

  if (!summary && !loading) {
    return null
  }

  return (
    <div className="bg-[var(--primary)]/5 dark:bg-[var(--primary)]/10 border border-[var(--primary)]/20 p-4 rounded-xl flex flex-col gap-2 m-4 shadow-xs relative overflow-hidden animate-in fade-in duration-300">
      {/* Decorative background element */}
      <div className="absolute top-0 right-0 -mr-8 -mt-8 w-24 h-24 bg-[var(--primary)]/10 rounded-full blur-2xl" />
      
      <div className="flex items-center justify-between z-10">
        <h3 className="text-xs font-bold tracking-widest uppercase text-[var(--primary)] flex items-center gap-1.5">
          <Sparkles className="w-4 h-4" /> AI Weekly Insights
        </h3>
        <button
          onClick={() => fetchSummary(true)}
          disabled={loading}
          className="p-1.5 rounded-md text-[var(--primary)] hover:bg-[var(--primary)]/10 transition-colors disabled:opacity-50"
          title="Regenerate Summary"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
        </button>
      </div>

      <div className="z-10 relative">
        {loading && !summary ? (
          <div className="animate-pulse flex flex-col gap-2 mt-1">
            <div className="h-4 bg-[var(--primary)]/20 rounded w-full"></div>
            <div className="h-4 bg-[var(--primary)]/20 rounded w-5/6"></div>
            <div className="h-4 bg-[var(--primary)]/20 rounded w-4/6"></div>
          </div>
        ) : (
          <p className="text-sm text-[var(--foreground)] leading-relaxed">
            {summary}
          </p>
        )}
      </div>
    </div>
  )
}
