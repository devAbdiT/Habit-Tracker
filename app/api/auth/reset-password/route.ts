import { NextRequest, NextResponse } from "next/server"
import crypto from "crypto"
import bcrypt from "bcryptjs"
import { prisma } from "@/lib/prisma"

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const email =
      typeof body?.email === "string" ? body.email.trim().toLowerCase() : ""
    const rawToken = typeof body?.token === "string" ? body.token : ""
    const password = typeof body?.password === "string" ? body.password : ""

    if (!email || !rawToken || !password) {
      return NextResponse.json(
        { error: "Email, reset token, and new password are required" },
        { status: 400 }
      )
    }

    if (password.length < 8) {
      return NextResponse.json(
        { error: "Password must be at least 8 characters" },
        { status: 400 }
      )
    }

    const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex")

    const record = await prisma.verificationToken.findFirst({
      where: {
        identifier: email,
        token: tokenHash,
      },
    })

    if (!record || record.expires < new Date()) {
      return NextResponse.json(
        { error: "This reset link is invalid or has expired." },
        { status: 400 }
      )
    }

    const hashedPassword = await bcrypt.hash(password, 10)

    await prisma.$transaction([
      prisma.user.update({
        where: { email },
        data: { hashedPassword },
      }),
      prisma.verificationToken.deleteMany({
        where: { identifier: email },
      }),
    ])

    return NextResponse.json({
      success: true,
      message: "Password updated! You can now sign in.",
    })
  } catch (error) {
    console.error("POST /api/auth/reset-password error:", error)
    return NextResponse.json(
      { error: "Failed to reset password" },
      { status: 500 }
    )
  }
}
