"use client"

import { useEffect } from "react"
import Link from "next/link"
import { AlertTriangle, RefreshCw } from "lucide-react"
import { AppShell } from "@/components/AppShell"
import { Button } from "@/components/ui/button"

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <AppShell>
      <div className="min-h-[80vh] flex flex-col items-center justify-center px-6 text-center">
        <div className="max-w-sm w-full space-y-6">
          <div className="flex justify-center">
            <div className="w-16 h-16 rounded-2xl bg-[var(--muted)] flex items-center justify-center">
              <AlertTriangle className="w-8 h-8 text-[var(--primary)]" />
            </div>
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight mb-2">
              Couldn&apos;t load dashboard
            </h1>
            <p className="text-sm text-[var(--muted-foreground)] leading-relaxed">
              Something went wrong while loading your habits. Please try again.
            </p>
          </div>
          <div className="flex flex-col gap-3">
            <Button onClick={reset} className="w-full">
              <RefreshCw className="w-4 h-4" />
              Try again
            </Button>
            <Link
              href="/"
              className="text-sm text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors"
            >
              ← Back to home
            </Link>
          </div>
        </div>
      </div>
    </AppShell>
  )
}
