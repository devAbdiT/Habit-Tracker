import { NextRequest, NextResponse } from "next/server"
import crypto from "crypto"
import { Resend } from "resend"
import { prisma } from "@/lib/prisma"
import { getPasswordResetEmailTemplate } from "@/lib/email-template"

const GENERIC_MESSAGE =
  "If an account exists for that email, we sent a password reset link."

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const email =
      typeof body?.email === "string" ? body.email.trim().toLowerCase() : ""

    if (!email) {
      return NextResponse.json({ error: "Email is required" }, { status: 400 })
    }

    const user = await prisma.user.findUnique({
      where: { email },
      select: { id: true, email: true, hashedPassword: true },
    })

    // Return the same message whether or not the account exists (prevents email enumeration)
    if (!user || !user.email || !user.hashedPassword) {
      return NextResponse.json({ message: GENERIC_MESSAGE })
    }

    // Generate a random one-time token and store only its SHA-256 hash in the DB
    const rawToken = crypto.randomBytes(32).toString("hex")
    const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex")
    const expires = new Date(Date.now() + 60 * 60 * 1000) // 1 hour

    // Remove any previous reset tokens for this email
    await prisma.verificationToken.deleteMany({
      where: { identifier: user.email },
    })

    await prisma.verificationToken.create({
      data: {
        identifier: user.email,
        token: tokenHash,
        expires,
      },
    })

    const appUrl =
      process.env.NEXT_PUBLIC_APP_URL ||
      process.env.NEXTAUTH_URL ||
      "http://localhost:3000"
    const resetUrl = `${appUrl}/reset-password?token=${encodeURIComponent(
      rawToken
    )}&email=${encodeURIComponent(user.email)}`

    if (process.env.RESEND_API_KEY) {
      const resend = new Resend(process.env.RESEND_API_KEY)
      await resend.emails.send({
        from: "Serene Habit <reminders@resend.dev>",
        to: user.email,
        subject: "Reset your Serene Habit password",
        html: getPasswordResetEmailTemplate(resetUrl),
      })
    } else if (process.env.NODE_ENV === "development") {
      console.info("[dev] Password reset link (RESEND_API_KEY not set):", resetUrl)
    }

    return NextResponse.json({ message: GENERIC_MESSAGE })
  } catch (error) {
    console.error("POST /api/auth/forgot-password error:", error)
    return NextResponse.json(
      { error: "Failed to process password reset request" },
      { status: 500 }
    )
  }
}
