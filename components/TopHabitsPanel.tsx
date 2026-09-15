"use client"

import React from "react"
import { Trophy } from "lucide-react"
import { TaskWithOccurrences } from "@/components/HabitMatrixTable"
import { Status } from "@prisma/client"

interface TopHabitsPanelProps {
  tasks: TaskWithOccurrences[]
}

export function TopHabitsPanel({ tasks }: TopHabitsPanelProps) {
  const ranked = [...tasks]
    .map((t) => ({
      title: t.title,
      done: t.occurrences.filter((o) => o.status === Status.DONE).length,
    }))
    .sort((a, b) => b.done - a.done)
    .slice(0, 10)

  return (
    <div className="flex flex-col gap-3 bg-[var(--card)] border border-[var(--border)] rounded-xl p-4 h-full">
      <div className="flex items-center gap-2">
        <Trophy className="w-4 h-4 text-amber-500" />
        <h3 className="text-xs font-bold tracking-widest uppercase text-[var(--muted-foreground)]">
          Top 10 Daily Habits
        </h3>
      </div>
      <ol className="flex flex-col gap-1.5">
        {ranked.length === 0 && (
          <li className="text-xs text-[var(--muted-foreground)] italic">No habits yet.</li>
        )}
        {ranked.map((h, i) => (
          <li key={i} className="flex items-center gap-2 text-xs">
            <span
              className={`w-5 h-5 shrink-0 rounded-full flex items-center justify-center font-bold text-[10px] ${
                i === 0
                  ? "bg-amber-400 text-white"
                  : i === 1
                  ? "bg-slate-400 text-white"
                  : i === 2
                  ? "bg-orange-400 text-white"
                  : "bg-[var(--muted)] text-[var(--muted-foreground)]"
              }`}
            >
              {i + 1}
            </span>
            <span className="truncate text-[var(--foreground)] flex-1">{h.title}</span>
            <span className="text-[var(--muted-foreground)] shrink-0">{h.done}d</span>
          </li>
        ))}
      </ol>
    </div>
  )
}