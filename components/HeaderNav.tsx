"use client"

import React from "react"
import { Plus, Sparkles, Calendar } from "lucide-react"
import { usePathname } from "next/navigation"
import Link from "next/link"
import { ThemeToggle } from "@/components/ThemeToggle"
import { AccountMenu } from "@/components/AccountMenu"
import { Button } from "@/components/ui/button"

interface HeaderNavProps {
  pageTitle?: string
  dateLabel?: string
  onAddHabitClick?: () => void
  activeView?: string
  onViewChange?: (view: string) => void
}

// Default page titles derived cleanly from the current route
function getDefaultTitle(pathname: string): string {
  if (pathname.startsWith("/dashboard")) return "Dashboard"
  if (pathname.startsWith("/tracker")) return "Tracker"
  if (pathname.startsWith("/habits/")) return "Habit details"
  if (pathname.startsWith("/habits")) return "Habits"
  if (pathname.startsWith("/goals")) return "Goals"
  if (pathname.startsWith("/analytics")) return "Analytics"
  if (pathname.startsWith("/settings")) return "Settings"
  return "Serene Habit"
}

/**
 * Slim 64px top bar used inside authenticated pages.
 * Displays the page title, optional date pill, theme toggle, primary Add habit button,
 * and the AccountMenu dropdown (which holds Edit profile, Settings, and Sign out).
 */
export function HeaderNav({
  pageTitle,
  dateLabel,
  onAddHabitClick,
  activeView,
  onViewChange,
}: HeaderNavProps) {
  const pathname = usePathname()
  const title = pageTitle ?? getDefaultTitle(pathname)
  const views = ["Today", "Week", "Month", "Year"]

  const todayDisplay =
    dateLabel ??
    new Date().toLocaleDateString(undefined, {
      weekday: "short",
      month: "short",
      day: "numeric",
    })

  return (
    <header className="w-full h-16 border-b border-[var(--border)] bg-[var(--card)]/90 backdrop-blur-sm px-4 sm:px-6 flex items-center justify-between gap-3 sticky top-0 z-30">
      {/* Left: Mobile brand mark + page title */}
      <div className="flex items-center gap-3 min-w-0">
        <Link
          href="/dashboard"
          aria-label="Serene Habit Home"
          className="md:hidden w-8 h-8 rounded-xl bg-[var(--primary)] text-[var(--primary-foreground)] flex items-center justify-center shrink-0"
        >
          <Sparkles className="w-4 h-4" />
        </Link>
        <h1 className="text-base sm:text-lg font-semibold tracking-tight text-[var(--foreground)] truncate">
          {title}
        </h1>
      </div>

      {/* Optional View Tabs (used on /tracker) */}
      {activeView && onViewChange && (
        <nav
          aria-label="Tracker view"
          className="hidden lg:flex items-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--background)] p-1"
        >
          {views.map((v) => {
            const isActive = activeView.toLowerCase() === v.toLowerCase()
            return (
              <button
                key={v}
                type="button"
                onClick={() => onViewChange(v)}
                className={`px-3 py-1 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                  isActive
                    ? "bg-[var(--card)] text-[var(--foreground)] shadow-[var(--shadow-soft)]"
                    : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                }`}
              >
                {v}
              </button>
            )
          })}
        </nav>
      )}

      {/* Right: Date pill, theme toggle, Add habit, Account menu */}
      <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
        <div className="hidden sm:inline-flex items-center gap-2 h-9 px-3 rounded-xl border border-[var(--border)] bg-[var(--background)] text-xs font-medium text-[var(--muted-foreground)]">
          <Calendar className="w-3.5 h-3.5 shrink-0" />
          <span>{todayDisplay}</span>
        </div>

        <ThemeToggle />

        {onAddHabitClick && (
          <Button size="sm" onClick={onAddHabitClick} className="h-9">
            <Plus className="w-4 h-4" />
            <span className="hidden sm:inline">Add habit</span>
          </Button>
        )}

        <AccountMenu />
      </div>
    </header>
  )
}
