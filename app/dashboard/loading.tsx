import { AppShell } from "@/components/AppShell"
import { DashboardSkeleton } from "@/components/DashboardSkeleton"

export default function DashboardLoading() {
  return (
    <AppShell>
      <DashboardSkeleton />
    </AppShell>
  )
}
