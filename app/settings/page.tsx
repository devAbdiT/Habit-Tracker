import { redirect } from "next/navigation"
import { Download } from "lucide-react"
import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"
import { SettingsForm } from "@/components/SettingsForm"
import { ProfileSettingsForm } from "@/components/ProfileSettingsForm"
import { PasswordSettingsForm } from "@/components/PasswordSettingsForm"
import { BrowserNotificationsCard } from "@/components/BrowserNotificationsCard"
import { ThemeToggle } from "@/components/ThemeToggle"
import { HeaderNav } from "@/components/HeaderNav"
import { AppShell } from "@/components/AppShell"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"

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
        <HeaderNav pageTitle="Settings" />
        <main className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight">Preferences</h2>
            <p className="text-sm text-[var(--muted-foreground)] mt-1">
              Manage your profile, security, appearance, reminders, and data export.
            </p>
          </div>

          <Card className="p-6">
            <h3 className="text-base font-semibold mb-4">Profile</h3>
            <ProfileSettingsForm
              initialName={user.name ?? ""}
              email={user.email ?? ""}
            />
          </Card>

          <Card className="p-6">
            <h3 className="text-base font-semibold mb-4">Password</h3>
            <PasswordSettingsForm hasPassword={Boolean(user.hashedPassword)} />
          </Card>

          <Card className="p-6 flex items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-semibold">Theme</h3>
              <p className="text-sm text-[var(--muted-foreground)] mt-0.5">
                Switch between light and dark appearance.
              </p>
            </div>
            <ThemeToggle />
          </Card>

          <Card className="p-6 space-y-6">
            <h3 className="text-base font-semibold">Reminders &amp; notifications</h3>
            <BrowserNotificationsCard />
            <div className="border-t border-[var(--border)] pt-6">
              <SettingsForm
                initialData={{
                  emailRemindersEnabled: user.emailRemindersEnabled,
                  pushNotificationsEnabled: user.pushNotificationsEnabled,
                  timezone: user.timezone,
                }}
              />
            </div>
          </Card>

          <Card className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-semibold">Export data</h3>
              <p className="text-sm text-[var(--muted-foreground)] mt-0.5">
                Download all your habits, history, and daily notes as a CSV file.
              </p>
            </div>
            <a href="/api/export" download>
              <Button variant="outline" size="sm">
                <Download className="w-4 h-4" />
                Export CSV
              </Button>
            </a>
          </Card>
        </main>
      </div>
    </AppShell>
  )
}
