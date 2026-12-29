"use client"

import React from "react"
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from "recharts"
import { Category } from "@/lib/types"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

interface CategoryDistributionChartProps {
  data: { name: string; value: number }[]
}

const CATEGORY_COLORS: Record<string, string> = {
  [Category.HEALTH]: "#5DCAA5",
  [Category.WORK]: "#378ADD",
  [Category.LEARNING]: "#7F77DD",
  [Category.PERSONAL]: "#D85A30",
}

const CATEGORY_LABELS: Record<string, string> = {
  [Category.HEALTH]: "Health",
  [Category.WORK]: "Work",
  [Category.LEARNING]: "Learning",
  [Category.PERSONAL]: "Personal",
}

export function CategoryDistributionChart({ data }: CategoryDistributionChartProps) {
  const formatted = data.map((entry) => ({
    ...entry,
    label: CATEGORY_LABELS[entry.name] || entry.name,
  }))

  return (
    <Card className="h-full flex flex-col">
      <CardHeader className="pb-2">
        <CardTitle>Habits by category</CardTitle>
      </CardHeader>
      <CardContent className="flex-1 flex items-center justify-center min-h-[240px]">
        {!formatted.length ? (
          <p className="text-sm text-[var(--muted-foreground)]">
            No category data yet.
          </p>
        ) : (
          <div className="w-full h-[220px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={formatted}
                  nameKey="label"
                  cx="50%"
                  cy="50%"
                  innerRadius={56}
                  outerRadius={78}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {formatted.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={CATEGORY_COLORS[entry.name] || "#9CA3AF"}
                      stroke="transparent"
                    />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: "var(--card)",
                    borderColor: "var(--border)",
                    borderRadius: "12px",
                    color: "var(--foreground)",
                    boxShadow: "var(--shadow-soft)",
                    fontSize: "13px",
                  }}
                  itemStyle={{ color: "var(--foreground)" }}
                />
                <Legend
                  verticalAlign="bottom"
                  height={36}
                  iconType="circle"
                  wrapperStyle={{ fontSize: "12px", color: "var(--foreground)" }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
