"use client"

import React, { useState, useRef, useEffect } from "react"
import Link from "next/link"
import { signOut, useSession } from "next-auth/react"
import { UserPen, Settings, LogOut, X } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"

/**
 * Circular account avatar button in the top-right header.
 * Opens a dropdown menu with Edit Profile, Settings, and Sign out.
 */
export function AccountMenu() {
  const { data: session, update } = useSession()
  const [menuOpen, setMenuOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [nameInput, setNameInput] = useState("")
  const [isSaving, setIsSaving] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const menuRef = useRef<HTMLDivElement>(null)

  const userName = session?.user?.name ?? ""
  const userEmail = session?.user?.email ?? ""
  const userInitial = userName
    ? userName.charAt(0).toUpperCase()
    : userEmail?.charAt(0).toUpperCase() || "?"

  // Close dropdown when clicking outside or pressing Escape
  useEffect(() => {
    if (!menuOpen) return

    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false)
      }
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false)
    }

    document.addEventListener("mousedown", handleClickOutside)
    document.addEventListener("keydown", handleKeyDown)
    return () => {
      document.removeEventListener("mousedown", handleClickOutside)
      document.removeEventListener("keydown", handleKeyDown)
    }
  }, [menuOpen])

  const openEditProfile = () => {
    setMenuOpen(false)
    setNameInput(userName)
    setFormError(null)
    setProfileOpen(true)
  }

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = nameInput.trim()

    if (!trimmed) {
      setFormError("Please enter your name.")
      return
    }

    setIsSaving(true)
    setFormError(null)

    try {
      const res = await fetch("/api/user/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: trimmed }),
      })

      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setFormError(data.error || "Failed to update profile.")
        return
      }

      // Refresh the client session so the new name/initial appears immediately
      await update({ name: trimmed })
      toast.success("Profile updated!")
      setProfileOpen(false)
    } catch {
      setFormError("Something went wrong. Please try again.")
    } finally {
      setIsSaving(false)
    }
  }

  if (!session?.user) return null

  return (
    <div ref={menuRef} className="relative">
      {/* Avatar Trigger */}
      <button
        type="button"
        onClick={() => setMenuOpen((prev) => !prev)}
        aria-haspopup="menu"
        aria-expanded={menuOpen}
        aria-label="Account menu"
        title={userName || userEmail}
        className="w-8 h-8 rounded-full bg-[var(--primary)] text-[var(--primary-foreground)] flex items-center justify-center text-xs font-bold cursor-pointer select-none ring-offset-2 ring-offset-[var(--card)] hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] transition-opacity"
      >
        {userInitial}
      </button>

      {/* Dropdown Menu */}
      {menuOpen && (
        <div
          role="menu"
          className="absolute right-0 mt-2 w-60 rounded-xl border border-[var(--border)] bg-[var(--card)] text-[var(--card-foreground)] shadow-lg overflow-hidden z-50"
        >
          {/* User info header */}
          <div className="px-4 py-3 border-b border-[var(--border)] bg-[var(--muted)]/40">
            <p className="text-sm font-semibold truncate">
              {userName || "Account"}
            </p>
            {userEmail && (
              <p className="text-xs text-[var(--muted-foreground)] truncate mt-0.5">
                {userEmail}
              </p>
            )}
          </div>

          {/* Menu actions */}
          <div className="p-1.5 space-y-0.5">
            <button
              type="button"
              role="menuitem"
              onClick={openEditProfile}
              className="flex items-center gap-2.5 w-full px-3 py-2 rounded-lg text-sm text-[var(--foreground)] hover:bg-[var(--muted)] transition-colors cursor-pointer text-left"
            >
              <UserPen className="w-4 h-4 text-[var(--muted-foreground)]" />
              <span>Edit profile</span>
            </button>

            <Link
              href="/settings"
              role="menuitem"
              onClick={() => setMenuOpen(false)}
              className="flex items-center gap-2.5 w-full px-3 py-2 rounded-lg text-sm text-[var(--foreground)] hover:bg-[var(--muted)] transition-colors"
            >
              <Settings className="w-4 h-4 text-[var(--muted-foreground)]" />
              <span>Settings</span>
            </Link>

            <div className="my-1 border-t border-[var(--border)]" />

            <button
              type="button"
              role="menuitem"
              onClick={() => signOut({ callbackUrl: "/" })}
              className="flex items-center gap-2.5 w-full px-3 py-2 rounded-lg text-sm text-[var(--foreground)] hover:bg-[var(--muted)] transition-colors cursor-pointer text-left"
            >
              <LogOut className="w-4 h-4 text-[var(--muted-foreground)]" />
              <span>Sign out</span>
            </button>
          </div>
        </div>
      )}

      {/* Edit Profile Modal */}
      {profileOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setProfileOpen(false)
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="edit-profile-title"
            className="bg-[var(--card)] text-[var(--card-foreground)] rounded-xl border border-[var(--border)] shadow-xl w-full max-w-md p-6 space-y-5"
          >
            <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
              <h2 id="edit-profile-title" className="text-lg font-semibold tracking-tight">
                Edit Profile
              </h2>
              <button
                type="button"
                onClick={() => setProfileOpen(false)}
                aria-label="Close"
                className="p-1 rounded-md text-[var(--muted-foreground)] hover:bg-[var(--muted)] transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-4">
              {formError && (
                <div className="rounded-lg border border-[var(--border)] bg-[var(--muted)] px-3 py-2 text-xs text-[var(--foreground)]">
                  {formError}
                </div>
              )}

              <div>
                <label
                  htmlFor="profile-name"
                  className="block text-xs font-medium text-[var(--muted-foreground)] mb-1.5"
                >
                  Display name
                </label>
                <input
                  id="profile-name"
                  type="text"
                  required
                  maxLength={60}
                  autoFocus
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  placeholder="Your name"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--ring)]"
                />
              </div>

              <div>
                <label
                  htmlFor="profile-email"
                  className="block text-xs font-medium text-[var(--muted-foreground)] mb-1.5"
                >
                  Email
                </label>
                <input
                  id="profile-email"
                  type="email"
                  disabled
                  value={userEmail}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-[var(--border)] bg-[var(--muted)] text-[var(--muted-foreground)] cursor-not-allowed"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--border)]">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setProfileOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" size="sm" disabled={isSaving}>
                  {isSaving ? "Saving..." : "Save changes"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
