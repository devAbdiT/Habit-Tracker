import { AppShell } from "@/components/AppShell"
import { DashboardSkeleton } from "@/components/DashboardSkeleton"

export default function TrackerLoading() {
  return (
    <AppShell>
      <DashboardSkeleton />
    </AppShell>
  )
}
