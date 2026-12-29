"use client"

import React, { useMemo } from "react"
import { Task, Occurrence, Category, Recurrence, Status } from "@prisma/client"
import {
  CheckCircle2,
  XCircle,
  Circle,
  MinusCircle,
  Sun,
  Brain,
  BookOpen,
  Heart,
  Edit2,
  Trash2,
  Flame,
} from "lucide-react"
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
  dateLabel: string // "12", "2026"
  isToday?: boolean
}

interface HabitMatrixTableProps {
  tasks: TaskWithOccurrences[]
  columns: ColumnDay[]
  daysInPeriod?: number
  onToggleStatus: (
    occurrenceId: string,
    currentStatus: Status,
    taskId: string,
    dateStr: string
  ) => void
  onSelectTask?: (task: TaskWithOccurrences) => void
  onEditTask: (task: TaskWithOccurrences) => void
  onDeleteTask: (taskId: string) => void
  onAddTask: () => void
}

const STATUS_LABEL: Record<Status, string> = {
  DONE: "Done",
  MISSED: "Missed",
  SKIPPED: "Skipped",
  PENDING: "Pending",
}

/**
 * Roomy habit matrix table with:
 * - Sticky habit column and sticky date header
 * - Highlighted Today column
 * - Large 40x40 clickable status cells (icon + status color only)
 */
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

  const columnGroups = useMemo(() => {
    const groups: { label: string; cols: ColumnDay[] }[] = []
    if (columns.length === 0) return groups

    const isMonthView = columns.length > 7 && columns[0].key.length === 10
    if (!isMonthView) return groups

    let currentGroup: ColumnDay[] = []
    let wNum = 1
    columns.forEach((col, i) => {
      if (col.dayLabel === "Mon" && currentGroup.length > 0) {
        groups.push({ label: `Week ${wNum++}`, cols: currentGroup })
        currentGroup = []
      }
      currentGroup.push(col)
      if (i === columns.length - 1) {
        groups.push({ label: `Week ${wNum++}`, cols: currentGroup })
      }
    })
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

  const getCategoryIcon = (category: Category | null) => {
    switch (category) {
      case Category.HEALTH:
        return <Heart className="w-3.5 h-3.5 text-white" />
      case Category.WORK:
        return <Brain className="w-3.5 h-3.5 text-white" />
      case Category.LEARNING:
        return <BookOpen className="w-3.5 h-3.5 text-white" />
      case Category.PERSONAL:
      default:
        return <Sun className="w-3.5 h-3.5 text-white" />
    }
  }

  const renderStatusCell = (task: TaskWithOccurrences, columnKey: string) => {
    const occ = task.occurrences.find(
      (o) => o.date === columnKey || o.date.startsWith(columnKey)
    )

    if (!occ) {
      return (
        <span
          className="inline-flex w-10 h-10 items-center justify-center text-sm text-[var(--muted-foreground)] opacity-40"
          aria-label="Not scheduled"
        >
          —
        </span>
      )
    }

    const icon = (() => {
      switch (occ.status) {
        case Status.DONE:
          return <CheckCircle2 className="w-5 h-5 text-[var(--status-done)] fill-[var(--status-done)]/10" />
        case Status.MISSED:
          return <XCircle className="w-5 h-5 text-[var(--status-missed)] fill-[var(--status-missed)]/10" />
        case Status.SKIPPED:
          return <MinusCircle className="w-5 h-5 text-[var(--status-skipped)] fill-[var(--status-skipped)]/10" />
        case Status.PENDING:
        default:
          return <Circle className="w-5 h-5 text-[var(--status-pending)] stroke-[1.75]" />
      }
    })()

    return (
      <button
        type="button"
        onClick={() => onToggleStatus(occ.id, occ.status, task.id, occ.date)}
        aria-label={`${task.title} on ${occ.date}: ${STATUS_LABEL[occ.status]}. Click to change.`}
        title={`${STATUS_LABEL[occ.status]} (click to change)`}
        className="w-10 h-10 inline-flex items-center justify-center rounded-xl hover:bg-[var(--muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] transition-colors cursor-pointer"
      >
        {icon}
      </button>
    )
  }

  return (
    <div className="w-full overflow-x-auto max-h-[70vh] rounded-2xl border border-[var(--border)] bg-[var(--card)] shadow-[var(--shadow-soft)] relative">
      <table className="w-full text-left border-collapse">
        <thead className="sticky top-0 z-20 bg-[var(--card)]">
          {/* Optional Week Grouping Row (Month View) */}
          {columnGroups.length > 0 && (
            <tr className="border-b border-[var(--border)] text-xs font-medium text-[var(--muted-foreground)]">
              <th
                rowSpan={2}
                className="py-3 px-3 sm:px-4 w-[136px] min-w-[136px] max-w-[136px] sm:w-[190px] sm:min-w-[190px] sm:max-w-[190px] sticky left-0 z-30 bg-[var(--card)] border-r border-[var(--border)] align-bottom"
              >
                Habit
              </th>
              {columnGroups.map((group, i) => (
                <th
                  key={group.label}
                  colSpan={group.cols.length}
                  className={`py-2 px-2 text-center bg-[var(--muted)]/50 ${
                    i < columnGroups.length - 1 ? "border-r border-[var(--border)]" : ""
                  }`}
                >
                  {group.label}
                </th>
              ))}
              <th
                rowSpan={2}
                className="py-3 px-4 text-center min-w-[104px] align-bottom border-l border-[var(--border)] bg-[var(--card)]"
              >
                Summary
              </th>
            </tr>
          )}

          {/* Individual Day Columns Row */}
          <tr className="border-b border-[var(--border)] text-xs font-medium text-[var(--muted-foreground)]">
            {columnGroups.length === 0 && (
              <th className="py-3 px-3 sm:px-4 w-[136px] min-w-[136px] max-w-[136px] sm:w-[190px] sm:min-w-[190px] sm:max-w-[190px] sticky left-0 z-30 bg-[var(--card)] border-r border-[var(--border)]">
                Habit
              </th>
            )}
            {columns.map((col) => {
              const isBoundary = groupBoundaries.has(col.key)
              return (
                <th
                  key={col.key}
                  className={`py-2.5 px-2 text-center min-w-[54px] whitespace-nowrap ${
                    isBoundary ? "border-r border-[var(--border)]" : ""
                  } ${
                    col.isToday
                      ? "bg-[var(--accent)] text-[var(--primary)] font-semibold"
                      : "bg-[var(--card)]"
                  }`}
                >
                  <div className="flex flex-col items-center leading-snug">
                    <span>{col.dayLabel}</span>
                    <span className="tabular-nums text-[var(--foreground)] font-medium">
                      {col.dateLabel}
                    </span>
                    {col.isToday && (
                      <span className="text-[11px] font-semibold text-[var(--primary)]">
                        Today
                      </span>
                    )}
                  </div>
                </th>
              )
            })}
            {columnGroups.length === 0 && (
              <th className="py-3 px-4 text-center min-w-[104px] border-l border-[var(--border)] bg-[var(--card)]">
                Summary
              </th>
            )}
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
              const catBg = getCategoryColor(task.category)
              const { currentStreak } = calculateStreaks(task.occurrences, task)
              const doneCount = task.occurrences.filter((o) => o.status === Status.DONE).length
              const missedCount = task.occurrences.filter((o) => o.status === Status.MISSED).length
              const evaluated = doneCount + missedCount
              const rate = evaluated > 0 ? Math.round((doneCount / evaluated) * 100) : null
              const rateColor =
                rate === null
                  ? "var(--muted-foreground)"
                  : rate >= 80
                  ? "var(--threshold-high)"
                  : rate >= 50
                  ? "var(--threshold-mid)"
                  : "var(--threshold-low)"

              return (
                <tr
                  key={task.id}
                  className="group hover:bg-[var(--muted)]/25 transition-colors"
                >
                  {/* Sticky Habit Name Cell */}
                  <td className="py-3 px-3 sm:px-4 w-[136px] min-w-[136px] max-w-[136px] sm:w-[190px] sm:min-w-[190px] sm:max-w-[190px] sticky left-0 z-10 bg-[var(--card)] border-r border-[var(--border)]">
                    <div className="relative flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onSelectTask?.(task)}
                        className="flex items-center gap-2.5 text-left min-w-0 flex-1 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] cursor-pointer group/title"
                        title="View habit details"
                      >
                        <div
                          className="w-7 h-7 rounded-full flex items-center justify-center shrink-0"
                          style={{ backgroundColor: catBg }}
                        >
                          {getCategoryIcon(task.category)}
                        </div>
                        <div className="min-w-0 flex-1">
                          <span className="text-sm font-medium text-[var(--foreground)] truncate block group-hover/title:underline">
                            {task.title}
                          </span>
                          <div className="flex items-center gap-1.5 text-xs text-[var(--muted-foreground)] tabular-nums mt-0.5">
                            {task.scheduledTime && (
                              <span className="truncate">{task.scheduledTime}</span>
                            )}
                            {currentStreak > 0 && (
                              <span
                                className="hidden sm:inline-flex items-center gap-0.5 text-[var(--primary)] font-medium shrink-0"
                                title={`${currentStreak}-day streak`}
                              >
                                · <Flame className="w-3 h-3" />
                                {currentStreak}
                              </span>
                            )}
                          </div>
                        </div>
                      </button>

                      {/* Row actions float over the right edge on hover so they don't reserve extra column width */}
                      <div className="hidden sm:group-hover:flex items-center gap-0.5 absolute right-0 top-1/2 -translate-y-1/2 bg-[var(--card)] pl-1.5 rounded-lg">
                        <button
                          type="button"
                          onClick={() => onEditTask(task)}
                          aria-label={`Edit ${task.title}`}
                          className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--muted)] cursor-pointer"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteTask(task.id)}
                          aria-label={`Delete ${task.title}`}
                          className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--muted)] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </td>

                  {/* Status Cells */}
                  {columns.map((col) => {
                    const isBoundary = groupBoundaries.has(col.key)
                    return (
                      <td
                        key={col.key}
                        className={`py-2 px-1 text-center align-middle ${
                          isBoundary ? "border-r border-[var(--border)]" : ""
                        } ${col.isToday ? "bg-[var(--accent)]/40" : ""}`}
                      >
                        {renderStatusCell(task, col.key)}
                      </td>
                    )
                  })}

                  {/* Summary Cell */}
                  <td className="py-3 px-4 text-center align-middle border-l border-[var(--border)] tabular-nums">
                    <p className="text-sm font-semibold" style={{ color: rateColor }}>
                      {doneCount}/{goal}
                    </p>
                    <p className="text-xs text-[var(--muted-foreground)]">
                      {rate !== null ? `${rate}%` : "No data"}
                    </p>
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
