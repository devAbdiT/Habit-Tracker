import { AppShell } from "@/components/AppShell"
import { DashboardSkeleton } from "@/components/DashboardSkeleton"

export default function HabitDetailLoading() {
  return (
    <AppShell>
      <DashboardSkeleton />
    </AppShell>
  )
}
