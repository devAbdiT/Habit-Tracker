"use client"

import React, { useState, useEffect } from "react"
import { Bell, CheckCircle2 } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"

type PermissionState = "default" | "granted" | "denied" | "unsupported"

/**
 * Lets the user grant browser Notification permission and send a test alert.
 */
export function BrowserNotificationsCard() {
  const [permission, setPermission] = useState<PermissionState>("default")

  useEffect(() => {
    if (typeof window === "undefined" || !("Notification" in window)) {
      setPermission("unsupported")
      return
    }
    setPermission(Notification.permission)
  }, [])

  const requestPermission = async () => {
    if (typeof window === "undefined" || !("Notification" in window)) {
      toast.error("Your browser does not support notifications.")
      return
    }

    const result = await Notification.requestPermission()
    setPermission(result)

    if (result === "granted") {
      toast.success("Browser notifications enabled!")
      new Notification("Serene Habit", {
        body: "Notifications are enabled. We'll nudge you when a habit is due!",
      })
    } else if (result === "denied") {
      toast.error("Notifications were blocked. Enable them in your browser settings.")
    }
  }

  const sendTestNotification = () => {
    if (permission !== "granted") return
    new Notification("Serene Habit — Test Reminder", {
      body: "This is how your habit reminders will appear.",
    })
  }

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div className="flex items-start gap-3">
        <div className="p-2 bg-[var(--muted)] rounded-md shrink-0">
          <Bell className="w-5 h-5 text-[var(--foreground)]" />
        </div>
        <div>
          <h3 className="font-medium text-sm">Browser Notifications</h3>
          <p className="text-xs text-[var(--muted-foreground)] mt-0.5">
            {permission === "unsupported"
              ? "Notifications are not supported in this browser."
              : permission === "granted"
              ? "Enabled — you'll get alerts for due habits while Serene Habit is open."
              : permission === "denied"
              ? "Blocked in browser settings. Allow notifications for this site to turn them on."
              : "Allow browser alerts so you get notified right when a habit is scheduled."}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {permission === "granted" ? (
          <>
            <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--primary)]">
              <CheckCircle2 className="w-3.5 h-3.5" /> Enabled
            </span>
            <Button type="button" variant="outline" size="sm" onClick={sendTestNotification}>
              Test
            </Button>
          </>
        ) : permission === "default" ? (
          <Button type="button" variant="outline" size="sm" onClick={requestPermission}>
            Enable
          </Button>
        ) : null}
      </div>
    </div>
  )
}
