import { redirect } from "next/navigation"
import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"
import { SettingsForm } from "@/components/SettingsForm"
import { HeaderNav } from "@/components/HeaderNav"
import { AppShell } from "@/components/AppShell"
import Link from "next/link"
import { ArrowLeft } from "lucide-react"

export default async function SettingsPage() {
  const session = await auth()

  if (!session?.user?.id) {
    redirect("/signin?callbackUrl=/settings")
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      emailRemindersEnabled: true,
      pushNotificationsEnabled: true,
    },
  })

  if (!user) {
    redirect("/signin?callbackUrl=/settings")
  }

  return (
    <AppShell>
      <div className="min-h-screen bg-[var(--background)]">
        <HeaderNav />
        <main className="max-w-3xl mx-auto px-4 py-8">
          <div className="mb-6">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2 text-sm text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Dashboard
            </Link>
          </div>

          <h1 className="text-3xl font-bold tracking-tight mb-8">Settings</h1>

          <div className="bg-[var(--card)] border border-[var(--border)] rounded-xl p-6 shadow-xs">
            <h2 className="text-xl font-semibold mb-6">Notifications</h2>
            <SettingsForm initialData={user} />
          </div>
        </main>
      </div>
    </AppShell>
  )
}
