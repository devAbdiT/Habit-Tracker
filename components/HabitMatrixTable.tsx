"use client"

import React, { useMemo } from "react"
import { Task, Occurrence, Category, Recurrence, Status } from "@prisma/client"
import { CheckCircle2, XCircle, Circle, MinusCircle, Sun, Brain, BookOpen, Heart, Edit2, Trash2, Flame } from "lucide-react"
import { calculateStreaks } from "@/lib/streaks"
import { EmptyState } from "@/components/EmptyState"

export interface TaskWithOccurrences extends Task {
  category: Category | null
  recurrence: Recurrence
  occurrences: (Occurrence & { status: Status })[]
}

export interface ColumnDay {
  key: string // YYYY-MM-DD or YYYY-MM
  dayLabel: string // "Mon", "Jan", "W1"
  dateLabel: string // "12th", "2026"
  isToday?: boolean
}

interface HabitMatrixTableProps {
  tasks: TaskWithOccurrences[]
  columns: ColumnDay[]
  daysInPeriod?: number
  onToggleStatus: (occurrenceId: string, currentStatus: Status, taskId: string, dateStr: string) => void
  onSelectTask?: (task: TaskWithOccurrences) => void
  onEditTask: (task: TaskWithOccurrences) => void
  onDeleteTask: (taskId: string) => void
  onAddTask: () => void
}

export function HabitMatrixTable({
  tasks,
  columns,
  daysInPeriod,
  onToggleStatus,
  onSelectTask,
  onEditTask,
  onDeleteTask,
  onAddTask,
}: HabitMatrixTableProps) {
  const goal = daysInPeriod ?? columns.length

  // Group columns for overlapping headers
  const columnGroups = useMemo(() => {
    const groups: { label: string; cols: ColumnDay[] }[] = []
    if (columns.length === 0) return groups

    const isYearView = columns[0].key.length === 7 // YYYY-MM
    const isMonthView = columns.length > 7 && !isYearView

    if (isYearView) {
      // Group by Quarters
      let currentGroup: ColumnDay[] = []
      let qNum = 1
      columns.forEach((col, i) => {
        currentGroup.push(col)
        if (currentGroup.length === 3 || i === columns.length - 1) {
          groups.push({ label: `Q${qNum++}`, cols: currentGroup })
          currentGroup = []
        }
      })
    } else if (isMonthView) {
      // Group by Weeks (Monday to Sunday)
      let currentGroup: ColumnDay[] = []
      let wNum = 1
      columns.forEach((col, i) => {
        // Start a new group if it's Monday AND we already have elements in the current group
        if (col.dayLabel === "Mon" && currentGroup.length > 0) {
          groups.push({ label: `Week ${wNum++}`, cols: currentGroup })
          currentGroup = []
        }
        currentGroup.push(col)
        
        // Final group
        if (i === columns.length - 1) {
          groups.push({ label: `Week ${wNum++}`, cols: currentGroup })
        }
      })
    } else {
      // Day / Week views
      groups.push({ label: "Current View", cols: columns })
    }

    return groups
  }, [columns])

  const groupBoundaries = useMemo(() => {
    const boundaries = new Set<string>()
    columnGroups.forEach((g, i) => {
      if (i < columnGroups.length - 1) {
        boundaries.add(g.cols[g.cols.length - 1].key)
      }
    })
    return boundaries
  }, [columnGroups])

  // Get pastel background color by category
  const getCategoryColor = (category: Category | null) => {
    switch (category) {
      case Category.HEALTH:
        return "var(--cat-health)"
      case Category.WORK:
        return "var(--cat-work)"
      case Category.LEARNING:
        return "var(--cat-learning)"
      case Category.PERSONAL:
      default:
        return "var(--cat-personal)"
    }
  }

  // Get Category icon
  const getCategoryIcon = (category: Category | null) => {
    switch (category) {
      case Category.HEALTH:
        return <Heart className="w-4 h-4 text-white" />
      case Category.WORK:
        return <Brain className="w-4 h-4 text-white" />
      case Category.LEARNING:
        return <BookOpen className="w-4 h-4 text-white" />
      case Category.PERSONAL:
      default:
        return <Sun className="w-4 h-4 text-white" />
    }
  }

  // Calculate completion percentage threshold badge & color
  const getCompletionBadge = (occurrences: (Occurrence & { status: Status })[]) => {
    const doneCount = occurrences.filter((o) => o.status === Status.DONE).length
    const missedCount = occurrences.filter((o) => o.status === Status.MISSED).length
    const total = doneCount + missedCount

    if (total === 0) {
      return { rate: null, color: "var(--muted-foreground)" }
    }

    const rate = Math.round((doneCount / total) * 100)

    let color = "var(--threshold-high)" // ≥80%
    if (rate < 50) color = "var(--threshold-low)"
    else if (rate < 80) color = "var(--threshold-mid)"

    return { rate, color }
  }

  // Render clickable status icon per cell
  const renderStatusCell = (task: TaskWithOccurrences, columnKey: string) => {
    const occ = task.occurrences.find(
      (o) => o.date === columnKey || o.date.startsWith(columnKey)
    )

    if (!occ) {
      return (
        <span className="text-[var(--muted-foreground)] opacity-40 font-mono text-xs">—</span>
      )
    }

    switch (occ.status) {
      case Status.DONE:
        return (
          <button
            onClick={() => onToggleStatus(occ.id, occ.status, task.id, occ.date)}
            className="p-0.5 rounded-full hover:opacity-75 transition-opacity cursor-pointer"
            title="Completed (Click to change)"
          >
            <CheckCircle2 className="w-4 h-4 text-[var(--status-done)] fill-[var(--status-done)]/10" />
          </button>
        )
      case Status.MISSED:
        return (
          <button
            onClick={() => onToggleStatus(occ.id, occ.status, task.id, occ.date)}
            className="p-0.5 rounded-full hover:opacity-75 transition-opacity cursor-pointer"
            title="Missed (Click to change)"
          >
            <XCircle className="w-4 h-4 text-[var(--status-missed)] fill-[var(--status-missed)]/10" />
          </button>
        )
      case Status.SKIPPED:
        return (
          <button
            onClick={() => onToggleStatus(occ.id, occ.status, task.id, occ.date)}
            className="p-0.5 rounded-full hover:opacity-75 transition-opacity cursor-pointer"
            title="Skipped (Click to change)"
          >
            <MinusCircle className="w-4 h-4 text-[var(--status-skipped)] fill-[var(--status-skipped)]/10" />
          </button>
        )
      case Status.PENDING:
      default:
        return (
          <button
            onClick={() => onToggleStatus(occ.id, occ.status, task.id, occ.date)}
            className="p-0.5 rounded-full hover:opacity-75 transition-opacity cursor-pointer"
            title="Pending (Click to mark done)"
          >
            <Circle className="w-4 h-4 text-[var(--status-pending)] stroke-[1.5]" />
          </button>
        )
    }
  }

  return (
    <div className="w-full overflow-x-auto rounded-xl border border-[var(--border)] bg-[var(--card)] shadow-xs relative">
      <table className="w-full text-left border-collapse min-w-[680px] sm:min-w-[760px]">
        <thead>
          {/* Tier 1 Header: Groupings (Weeks/Quarters) */}
          <tr className="border-b border-[var(--border)] bg-[var(--muted)]/60 text-[11px] font-semibold text-[var(--muted-foreground)]">
            <th 
              rowSpan={2} 
              className="py-2 px-3 w-[220px] sm:w-[240px] sticky left-0 z-20 bg-[var(--card)] border-r border-[var(--border)] shadow-[2px_0_5px_-2px_rgba(0,0,0,0.06)] align-bottom pb-2"
            >
              Habit / Scheduled
            </th>
            {columnGroups.map((group, i) => (
              <th
                key={i}
                colSpan={group.cols.length}
                className={`py-1.5 px-2 text-center border-b border-[var(--border)] ${
                  i < columnGroups.length - 1 ? "border-r-2 border-[var(--border)]" : ""
                }`}
              >
                {group.label}
              </th>
            ))}
            <th rowSpan={2} className="py-2 px-3 text-center w-[100px] align-bottom pb-2 border-l-2 border-[var(--border)]">Analytics</th>
          </tr>
          {/* Tier 2 Header: Individual Days */}
          <tr className="border-b border-[var(--border)] bg-[var(--muted)]/20 text-[10px] font-semibold text-[var(--muted-foreground)]">
            {columns.map((col) => {
              const isBoundary = groupBoundaries.has(col.key)
              return (
                <th
                  key={col.key}
                  className={`py-1 px-1.5 text-center min-w-[40px] ${
                    isBoundary ? "border-r-2 border-[var(--border)]" : ""
                  } ${col.isToday ? "bg-[var(--accent)]/50 text-[var(--foreground)]" : ""}`}
                >
                  <div className="flex flex-col items-center leading-tight">
                    <span>{col.dayLabel}</span>
                    <span className="text-[9px] font-normal opacity-80">{col.dateLabel}</span>
                    {col.isToday && (
                      <span className="text-[9px] font-bold text-[var(--primary)] mt-0.5">
                        (Today)
                      </span>
                    )}
                  </div>
                </th>
              )
            })}
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--border)] text-sm">
          {tasks.length === 0 ? (
            <tr>
              <td colSpan={columns.length + 2}>
                <EmptyState onAddTask={onAddTask} />
              </td>
            </tr>
          ) : (
            tasks.map((task) => {
              const { rate, color } = getCompletionBadge(task.occurrences)
              const catBg = getCategoryColor(task.category)
              const { currentStreak } = calculateStreaks(task.occurrences, task as any)
              const isHotStreak = currentStreak >= 7

              return (
                <tr
                  key={task.id}
                  className={`group hover:bg-[var(--muted)]/20 transition-colors ${
                    isHotStreak ? "bg-orange-50/50 dark:bg-orange-950/20" : ""
                  }`}
                >
                  <td className="py-2 px-3 font-medium text-[var(--foreground)] sticky left-0 z-10 bg-[var(--card)] border-r border-[var(--border)] shadow-[2px_0_5px_-2px_rgba(0,0,0,0.06)] group-hover:bg-[var(--card)]">
                    <div className="flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() => onSelectTask?.(task)}
                        className="flex items-center gap-2 sm:gap-2.5 text-left min-w-0 flex-1 rounded-md focus:outline-none focus:ring-2 focus:ring-[var(--primary)] cursor-pointer group/title"
                        title="View habit details & activity history"
                      >
                        <div
                          className="w-6 h-6 sm:w-7 sm:h-7 rounded-full flex items-center justify-center shadow-xs shrink-0"
                          style={{ backgroundColor: catBg }}
                        >
                          {getCategoryIcon(task.category)}
                        </div>
                        <div className="min-w-0">
                          <div className="font-semibold text-[11px] sm:text-xs leading-tight text-[var(--foreground)] flex items-center gap-1 flex-wrap">
                            <span className="truncate max-w-[110px] sm:max-w-[150px] group-hover/title:underline">{task.title}</span>
                            {currentStreak > 0 && (
                              <div
                                className={`flex items-center gap-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                                  isHotStreak
                                    ? "bg-orange-100 text-orange-600 dark:bg-orange-900/40 dark:text-orange-400 ring-1 ring-orange-500/50 shadow-[0_0_8px_rgba(249,115,22,0.4)]"
                                    : "bg-orange-50 text-orange-500 dark:bg-orange-900/20 dark:text-orange-500"
                                }`}
                                title={`${currentStreak} streak`}
                              >
                                <Flame className="w-3 h-3" />
                                {currentStreak}
                              </div>
                            )}
                          </div>
                          {task.scheduledTime && (
                            <div className="text-[10px] sm:text-[11px] text-[var(--muted-foreground)] font-normal mt-0.5 truncate">
                              🕒 {task.scheduledTime}
                            </div>
                          )}
                        </div>
                      </button>

                      <div className="opacity-0 group-hover:opacity-100 flex items-center gap-0.5 sm:gap-1 transition-opacity">
                        <button
                          onClick={() => onEditTask(task)}
                          className="p-1 rounded-md text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--muted)]"
                          title="Edit Habit"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => onDeleteTask(task.id)}
                          className="p-1 rounded-md text-[var(--muted-foreground)] hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30"
                          title="Delete Habit"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </td>

                  {columns.map((col) => {
                    const isBoundary = groupBoundaries.has(col.key)
                    return (
                      <td
                        key={col.key}
                        className={`py-2 px-1 text-center align-middle ${
                          isBoundary ? "border-r-2 border-[var(--border)]" : ""
                        } ${col.isToday ? "bg-[var(--accent)]/20" : ""}`}
                      >
                        <div className="flex items-center justify-center">
                          {renderStatusCell(task, col.key)}
                        </div>
                      </td>
                    )
                  })}

                  <td className="py-2 px-3 text-center align-middle border-l-2 border-[var(--border)]">
                    <div className="flex items-center justify-center gap-2 text-[10px]">
                      <div className="flex flex-col items-center">
                        <span className="text-[10px] text-[var(--muted-foreground)]">Goal</span>
                        <span className="font-bold text-[var(--foreground)]">{goal}</span>
                      </div>
                      <div className="w-px h-8 bg-[var(--border)]" />
                      <div className="flex flex-col items-center">
                        <span className="text-[10px] text-[var(--muted-foreground)]">Done</span>
                        <span
                          className="font-bold"
                          style={{ color }}
                        >
                          {task.occurrences.filter((o) => o.status === Status.DONE).length}
                        </span>
                      </div>
                    </div>
                  </td>
                </tr>
              )
            })
          )}
        </tbody>
      </table>
    </div>
  )
}
