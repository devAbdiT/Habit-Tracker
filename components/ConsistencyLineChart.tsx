"use client"

import React from "react"
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  ReferenceLine,
} from "recharts"
import { TaskWithOccurrences } from "@/components/HabitMatrixTable"
import { Status } from "@prisma/client"

interface ConsistencyLineChartProps {
  tasks: TaskWithOccurrences[]
  columns: { key: string; dateLabel: string; dayLabel: string; isToday?: boolean }[]
  selectedYear: number
  selectedMonth: number
}

const MONTH_NAMES = [
  "January","February","March","April","May","June",
  "July","August","September","October","November","December"
]

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    const val = payload[0].value
    return (
      <div className="bg-[var(--card)] border border-[var(--border)] rounded-lg px-3 py-2 text-xs shadow-lg">
        <p className="font-semibold text-[var(--foreground)] mb-0.5">Day {label}</p>
        <p style={{ color: val >= 80 ? "#16a34a" : val >= 50 ? "#eab308" : "#ef4444" }}>
          {val}% completed
        </p>
      </div>
    )
  }
  return null
}

export function ConsistencyLineChart({ tasks, columns, selectedYear, selectedMonth }: ConsistencyLineChartProps) {
  const data = columns.map((col) => {
    let done = 0
    let total = 0
    tasks.forEach((t) => {
      const occ = t.occurrences.find((o) => o.date === col.key)
      if (occ) {
        total++
        if (occ.status === Status.DONE) done++
      }
    })
    const pct = total > 0 ? Math.round((done / total) * 100) : 0
    return { day: col.dateLabel, pct, isToday: col.isToday }
  })

  // Only show up to today for past days
  const todayIdx = data.findIndex((d) => d.isToday)
  const chartData = todayIdx >= 0 ? data.slice(0, todayIdx + 1) : data

  const avgPct = chartData.length > 0
    ? Math.round(chartData.reduce((s, d) => s + d.pct, 0) / chartData.length)
    : 0

  return (
    <div className="flex flex-col gap-3 w-full h-full">
      <div className="flex items-center justify-between">
        <div>
          <span className="text-[10px] font-bold tracking-widest uppercase text-[var(--muted-foreground)]">
            Consistency — {MONTH_NAMES[selectedMonth]} {selectedYear}
          </span>
        </div>
        <div className="flex items-center gap-3 text-xs">
          <span className="text-[var(--muted-foreground)]">Monthly avg:</span>
          <span
            className="font-bold text-sm"
            style={{ color: avgPct >= 80 ? "#16a34a" : avgPct >= 50 ? "#eab308" : "#ef4444" }}
          >
            {avgPct}%
          </span>
        </div>
      </div>

      <div className="flex-1" style={{ minHeight: 0 }}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={chartData} margin={{ top: 8, right: 12, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="consistencyGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#22c55e" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" opacity={0.4} />
            <XAxis
              dataKey="day"
              tickLine={false}
              axisLine={false}
              tick={{ fontSize: 9, fill: "var(--muted-foreground)" }}
              interval={4}
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              tick={{ fontSize: 9, fill: "var(--muted-foreground)" }}
              domain={[0, 100]}
              tickFormatter={(v) => `${v}%`}
              width={32}
            />
            <Tooltip content={<CustomTooltip />} />
            <ReferenceLine
              y={80}
              stroke="#22c55e"
              strokeDasharray="4 4"
              strokeOpacity={0.5}
              label={{ value: "80%", position: "insideTopRight", fontSize: 9, fill: "#22c55e", dy: -4 }}
            />
            <Line
              type="monotone"
              dataKey="pct"
              stroke="var(--primary)"
              strokeWidth={2}
              dot={(props: any) => {
                const { cx, cy, payload } = props
                if (payload.isToday) {
                  return <circle key={`dot-today-${cx}`} cx={cx} cy={cy} r={5} fill="var(--primary)" stroke="white" strokeWidth={2} />
                }
                return <circle key={`dot-${cx}`} cx={cx} cy={cy} r={2} fill="var(--primary)" fillOpacity={0.6} />
              }}
              activeDot={{ r: 5, strokeWidth: 2, stroke: "white" }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}