import { AppShell } from "@/components/AppShell"
import { DashboardSkeleton } from "@/components/DashboardSkeleton"

export default function GoalsLoading() {
  return (
    <AppShell>
      <DashboardSkeleton />
    </AppShell>
  )
}
