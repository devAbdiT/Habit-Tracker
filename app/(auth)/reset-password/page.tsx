"use client"

import React, { useState, Suspense } from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { Button } from "@/components/ui/button"

function ResetPasswordForm() {
  const searchParams = useSearchParams()
  const email = searchParams.get("email") ?? ""
  const token = searchParams.get("token") ?? ""

  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setMessage(null)

    if (!email || !token) {
      setError("Invalid password reset link.")
      return
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters.")
      return
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.")
      return
    }

    setIsLoading(true)
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, token, password }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setError(data.error || "Could not reset password.")
        return
      }
      setMessage(data.message || "Password updated! You can now sign in.")
      setPassword("")
      setConfirmPassword("")
    } catch {
      setError("Something went wrong. Please try again.")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-8 max-w-md w-full shadow-sm space-y-6">
      <div className="text-center">
        <h1 className="text-2xl font-bold text-[var(--foreground)]">
          Set a new password
        </h1>
        <p className="text-sm text-[var(--muted-foreground)] mt-2">
          Choose a strong password for your account.
        </p>
      </div>

      {error && (
        <div className="p-3 rounded-lg text-sm border border-[var(--border)] bg-[var(--muted)] text-[var(--foreground)]">
          {error}
        </div>
      )}

      {message && (
        <div className="p-3 rounded-lg text-sm border border-[var(--primary)]/30 bg-[var(--accent)] text-[var(--foreground)] space-y-2">
          <p>{message}</p>
          <Link href="/signin" className="text-[var(--primary)] font-semibold hover:underline inline-block">
            Sign in now →
          </Link>
        </div>
      )}

      {!message && (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="reset-password"
              className="block text-sm font-medium text-[var(--foreground)] mb-1"
            >
              New password
            </label>
            <input
              id="reset-password"
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 8 characters"
              className="w-full px-4 py-2 bg-transparent border border-[var(--border)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--ring)] text-[var(--foreground)]"
            />
          </div>

          <div>
            <label
              htmlFor="reset-confirm"
              className="block text-sm font-medium text-[var(--foreground)] mb-1"
            >
              Confirm password
            </label>
            <input
              id="reset-confirm"
              type="password"
              required
              minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full px-4 py-2 bg-transparent border border-[var(--border)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--ring)] text-[var(--foreground)]"
            />
          </div>

          <Button type="submit" disabled={isLoading} className="w-full">
            {isLoading ? "Updating..." : "Reset password"}
          </Button>
        </form>
      )}

      <p className="text-center text-sm text-[var(--muted-foreground)]">
        <Link href="/signin" className="text-[var(--primary)] hover:underline font-medium">
          Back to sign in
        </Link>
      </p>
    </div>
  )
}

export default function ResetPasswordPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--background)] px-4">
      <Suspense fallback={<div className="text-sm text-[var(--muted-foreground)]">Loading...</div>}>
        <ResetPasswordForm />
      </Suspense>
    </div>
  )
}
