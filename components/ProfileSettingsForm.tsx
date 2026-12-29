"use client"

import React, { useState } from "react"
import { useSession } from "next-auth/react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"

interface ProfileSettingsFormProps {
  initialName: string
  email: string
}

export function ProfileSettingsForm({
  initialName,
  email,
}: ProfileSettingsFormProps) {
  const { update } = useSession()
  const [name, setName] = useState(initialName)
  const [isSaving, setIsSaving] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) {
      toast.error("Please enter your name.")
      return
    }

    setIsSaving(true)
    try {
      const res = await fetch("/api/user/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: trimmed }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        toast.error(data.error || "Failed to update profile.")
        return
      }
      await update({ name: trimmed })
      toast.success("Profile updated!")
    } catch {
      toast.error("Something went wrong. Please try again.")
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label
          htmlFor="settings-name"
          className="block text-xs font-medium text-[var(--muted-foreground)] mb-1.5"
        >
          Display name
        </label>
        <input
          id="settings-name"
          type="text"
          required
          maxLength={60}
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full px-3 py-2 text-sm rounded-lg border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--ring)]"
        />
      </div>

      <div>
        <label
          htmlFor="settings-email"
          className="block text-xs font-medium text-[var(--muted-foreground)] mb-1.5"
        >
          Email
        </label>
        <input
          id="settings-email"
          type="email"
          disabled
          value={email}
          className="w-full px-3 py-2 text-sm rounded-lg border border-[var(--border)] bg-[var(--muted)] text-[var(--muted-foreground)] cursor-not-allowed"
        />
      </div>

      <Button type="submit" size="sm" disabled={isSaving}>
        {isSaving ? "Saving..." : "Save profile"}
      </Button>
    </form>
  )
}
