import { redirect } from "next/navigation"
import Link from "next/link"
import { ArrowLeft } from "lucide-react"
import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"
import { SettingsForm } from "@/components/SettingsForm"
import { ProfileSettingsForm } from "@/components/ProfileSettingsForm"
import { PasswordSettingsForm } from "@/components/PasswordSettingsForm"
import { ThemeToggle } from "@/components/ThemeToggle"
import { HeaderNav } from "@/components/HeaderNav"
import { AppShell } from "@/components/AppShell"

export default async function SettingsPage() {
  const session = await auth()

  if (!session?.user?.id) {
    redirect("/signin?callbackUrl=/settings")
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      name: true,
      email: true,
      hashedPassword: true,
      emailRemindersEnabled: true,
      pushNotificationsEnabled: true,
      timezone: true,
    },
  })

  if (!user) {
    redirect("/signin?callbackUrl=/settings")
  }

  return (
    <AppShell>
      <div className="min-h-screen bg-[var(--background)]">
        <HeaderNav />
        <main className="max-w-3xl mx-auto px-4 sm:px-6 py-8 space-y-6">
          <div>
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2 text-sm text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Dashboard
            </Link>
            <h1 className="text-3xl font-bold tracking-tight mt-4">Settings</h1>
          </div>

          {/* Profile */}
          <section className="bg-[var(--card)] border border-[var(--border)] rounded-xl p-6 shadow-xs">
            <h2 className="text-lg font-semibold mb-4">Profile</h2>
            <ProfileSettingsForm
              initialName={user.name ?? ""}
              email={user.email ?? ""}
            />
          </section>

          {/* Password */}
          <section className="bg-[var(--card)] border border-[var(--border)] rounded-xl p-6 shadow-xs">
            <h2 className="text-lg font-semibold mb-4">Password</h2>
            <PasswordSettingsForm hasPassword={Boolean(user.hashedPassword)} />
          </section>

          {/* Theme */}
          <section className="bg-[var(--card)] border border-[var(--border)] rounded-xl p-6 shadow-xs flex items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold">Theme</h2>
              <p className="text-sm text-[var(--muted-foreground)] mt-0.5">
                Switch between light and dark appearance.
              </p>
            </div>
            <ThemeToggle />
          </section>

          {/* Reminders & Notifications */}
          <section className="bg-[var(--card)] border border-[var(--border)] rounded-xl p-6 shadow-xs">
            <h2 className="text-lg font-semibold mb-4">Reminders</h2>
            <SettingsForm
              initialData={{
                emailRemindersEnabled: user.emailRemindersEnabled,
                pushNotificationsEnabled: user.pushNotificationsEnabled,
                timezone: user.timezone,
              }}
            />
          </section>
        </main>
      </div>
    </AppShell>
  )
}
