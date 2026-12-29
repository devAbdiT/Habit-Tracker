import { AppShell } from "@/components/AppShell"
import { DashboardSkeleton } from "@/components/DashboardSkeleton"

export default function HabitsLoading() {
  return (
    <AppShell>
      <DashboardSkeleton />
    </AppShell>
  )
}
