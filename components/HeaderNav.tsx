"use client"

import React from "react"
import { Plus, Sparkles } from "lucide-react"
import { useSession } from "next-auth/react"
import Link from "next/link"
import { ThemeToggle } from "@/components/ThemeToggle"
import { Button } from "@/components/ui/button"

interface HeaderNavProps {
  onAddHabitClick?: () => void
  activeView?: string
  onViewChange?: (view: string) => void
}

export function HeaderNav({
  onAddHabitClick,
  activeView,
  onViewChange,
}: HeaderNavProps) {
  const { data: session } = useSession()
  const views = ["Today", "Week", "Month", "Year"]

  const userInitial = session?.user?.name
    ? session.user.name.charAt(0).toUpperCase()
    : session?.user?.email?.charAt(0).toUpperCase() ?? "?"

  return (
    <header className="w-full border-b border-[var(--border)] bg-[var(--card)] px-4 sm:px-6 py-3 flex items-center justify-between sticky top-0 z-30 shadow-2xs">
      {/* Brand / Logo (hidden on desktop when AppShell sidebar shows it) */}
      <Link
        href={session?.user ? "/dashboard" : "/"}
        className="flex md:hidden items-center gap-2 hover:opacity-90 transition-opacity"
      >
        <div className="w-8 h-8 rounded-lg bg-[var(--primary)] text-[var(--primary-foreground)] flex items-center justify-center shadow-xs">
          <Sparkles className="w-4 h-4" />
        </div>
        <span className="font-bold text-base tracking-tight text-[var(--foreground)]">
          Serene Habit
        </span>
      </Link>

      {/* Desktop spacer / view filter links */}
      <div className="hidden md:flex items-center gap-6">
        {activeView && onViewChange && (
          <nav className="flex items-center gap-6">
            {views.map((v) => {
              const isActive = activeView.toLowerCase() === v.toLowerCase()
              return (
                <button
                  key={v}
                  onClick={() => onViewChange(v)}
                  className={`text-sm font-medium transition-colors cursor-pointer ${
                    isActive
                      ? "text-[var(--foreground)] font-semibold border-b-2 border-[var(--primary)] pb-0.5"
                      : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                  }`}
                >
                  {v}
                </button>
              )
            })}
          </nav>
        )}
      </div>

      {/* Actions */}
      <div className="flex items-center gap-2.5 ml-auto">
        <ThemeToggle />

        {onAddHabitClick && (
          <Button size="sm" onClick={onAddHabitClick}>
            <Plus className="w-4 h-4" />
            <span className="hidden sm:inline">Add Habit</span>
          </Button>
        )}

        {session?.user && (
          <div
            title={session.user.name ?? session.user.email ?? ""}
            className="w-8 h-8 rounded-full bg-[var(--primary)] flex items-center justify-center text-[var(--primary-foreground)] text-xs font-bold cursor-default select-none"
          >
            {userInitial}
          </div>
        )}
      </div>
    </header>
  )
}
