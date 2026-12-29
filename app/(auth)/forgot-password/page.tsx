"use client"

import React, { useState } from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("")
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError(null)
    setMessage(null)

    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setError(data.error || "Could not send reset email.")
        return
      }
      setMessage(
        data.message ||
          "If an account exists for that email, we sent a password reset link."
      )
    } catch {
      setError("Something went wrong. Please try again.")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--background)] px-4">
      <div className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-8 max-w-md w-full shadow-sm space-y-6">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-[var(--foreground)]">
            Forgot your password?
          </h1>
          <p className="text-sm text-[var(--muted-foreground)] mt-2">
            Enter your email and we&apos;ll send you a link to reset it.
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-lg text-sm border border-[var(--border)] bg-[var(--muted)] text-[var(--foreground)]">
            {error}
          </div>
        )}

        {message && (
          <div className="p-3 rounded-lg text-sm border border-[var(--primary)]/30 bg-[var(--accent)] text-[var(--foreground)]">
            {message}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="forgot-email"
              className="block text-sm font-medium text-[var(--foreground)] mb-1"
            >
              Email
            </label>
            <input
              id="forgot-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full px-4 py-2 bg-transparent border border-[var(--border)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--ring)] text-[var(--foreground)]"
            />
          </div>

          <Button type="submit" disabled={isLoading} className="w-full">
            {isLoading ? "Sending..." : "Send reset link"}
          </Button>
        </form>

        <p className="text-center text-sm text-[var(--muted-foreground)]">
          Remembered it?{" "}
          <Link href="/signin" className="text-[var(--primary)] hover:underline font-medium">
            Back to sign in
          </Link>
        </p>
      </div>
    </div>
  )
}
