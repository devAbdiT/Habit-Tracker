"use client"

import React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  LayoutDashboard,
  Grid3X3,
  ListChecks,
  Target,
  BarChart3,
  Settings,
  Sparkles,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { ReminderChecker } from "@/components/ReminderChecker"

interface NavItem {
  href: string
  label: string
  icon: React.ComponentType<{ className?: string }>
}

const DESKTOP_NAV_ITEMS: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/tracker", label: "Tracker", icon: Grid3X3 },
  { href: "/habits", label: "Habits", icon: ListChecks },
  { href: "/goals", label: "Goals", icon: Target },
  { href: "/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/settings", label: "Settings", icon: Settings },
]

// Mobile bottom nav keeps the 5 primary screens; Settings & Sign out live in AccountMenu
const MOBILE_NAV_ITEMS = DESKTOP_NAV_ITEMS.slice(0, 5)

interface AppShellProps {
  children: React.ReactNode
}

/**
 * Shared layout shell for authenticated pages.
 * - One 240px sidebar on desktop (logo + primary navigation, no duplicate sign-out).
 * - Fixed 64px bottom navigation bar on mobile.
 */
export function AppShell({ children }: AppShellProps) {
  const pathname = usePathname()

  return (
    <div className="min-h-dvh bg-[var(--background)] text-[var(--foreground)]">
      {/* Desktop Sidebar — fixed full viewport height so it never shrinks or jumps when scrolling */}
      <aside className="hidden md:flex flex-col fixed inset-y-0 left-0 z-30 w-[240px] border-r border-[var(--border)] bg-[var(--card)]">
        {/* Single Brand Logo */}
        <Link
          href="/dashboard"
          className="h-16 shrink-0 flex items-center gap-3 px-6 border-b border-[var(--border)] hover:opacity-90 transition-opacity"
        >
          <div className="w-8 h-8 rounded-xl bg-[var(--primary)] text-[var(--primary-foreground)] flex items-center justify-center shrink-0">
            <Sparkles className="w-4 h-4" />
          </div>
          <span className="font-semibold text-base tracking-tight text-[var(--foreground)]">
            Serene Habit
          </span>
        </Link>

        {/* Primary Links */}
        <nav aria-label="Main navigation" className="flex-1 overflow-y-auto px-3 py-5 space-y-1">
          {DESKTOP_NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const isActive = pathname === href || pathname.startsWith(`${href}/`)
            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  "flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors",
                  isActive
                    ? "bg-[var(--accent)] text-[var(--primary)] font-semibold"
                    : "text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--muted)]"
                )}
              >
                <Icon className="w-[18px] h-[18px] shrink-0" />
                <span>{label}</span>
              </Link>
            )
          })}
        </nav>

        <div className="shrink-0 px-6 py-4 border-t border-[var(--border)]">
          <p className="text-xs text-[var(--muted-foreground)]">
            Calm, consistent growth.
          </p>
        </div>
      </aside>

      {/* Main Content Area (offset for fixed sidebar on desktop, bottom bar on mobile) */}
      <div className="min-h-dvh flex flex-col min-w-0 md:pl-[240px] pb-16 md:pb-0">
        <ReminderChecker />
        {children}
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 h-16 border-t border-[var(--border)] bg-[var(--card)]/95 backdrop-blur-sm flex items-center justify-around px-1"
      >
        {MOBILE_NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const isActive = pathname === href || pathname.startsWith(`${href}/`)
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex flex-col items-center justify-center gap-1 px-2 py-1.5 rounded-xl text-xs font-medium transition-colors flex-1 min-w-0",
                isActive
                  ? "text-[var(--primary)] font-semibold"
                  : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
              )}
            >
              <Icon className="w-5 h-5 shrink-0" />
              <span className="truncate">{label}</span>
            </Link>
          )
        })}
      </nav>
    </div>
  )
}
