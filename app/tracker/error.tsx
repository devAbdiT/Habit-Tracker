"use client"

import { useEffect } from "react"
import Link from "next/link"
import { AlertTriangle, RefreshCw } from "lucide-react"
import { AppShell } from "@/components/AppShell"
import { Button } from "@/components/ui/button"

export default function TrackerError({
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
        <div className="max-w-sm w-full space-y-5">
          <div className="flex justify-center">
            <div className="w-14 h-14 rounded-2xl bg-[var(--muted)] flex items-center justify-center">
              <AlertTriangle className="w-7 h-7 text-[var(--primary)]" />
            </div>
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight">Couldn&apos;t load tracker</h1>
            <p className="text-sm text-[var(--muted-foreground)] mt-1">
              Please try refreshing the page.
            </p>
          </div>
          <div className="flex flex-col gap-2">
            <Button onClick={reset} className="w-full">
              <RefreshCw className="w-4 h-4" />
              Try again
            </Button>
            <Link href="/dashboard" className="text-xs text-[var(--muted-foreground)] hover:underline">
              ← Back to dashboard
            </Link>
          </div>
        </div>
      </div>
    </AppShell>
  )
}
