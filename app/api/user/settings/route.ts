import { NextResponse } from "next/server"
import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"
import { isValidTimeZone } from "@/lib/date"

export async function POST(request: Request) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const data = await request.json()
    const { emailRemindersEnabled, pushNotificationsEnabled, timezone } = data

    if (timezone !== undefined && (typeof timezone !== "string" || !isValidTimeZone(timezone))) {
      return NextResponse.json(
        { error: "Invalid timezone. Use an IANA timezone like UTC or Asia/Riyadh." },
        { status: 400 }
      )
    }

    const user = await prisma.user.update({
      where: { id: session.user.id },
      data: {
        ...(emailRemindersEnabled !== undefined && {
          emailRemindersEnabled: Boolean(emailRemindersEnabled),
        }),
        ...(pushNotificationsEnabled !== undefined && {
          pushNotificationsEnabled: Boolean(pushNotificationsEnabled),
        }),
        ...(timezone !== undefined && { timezone }),
      },
      select: {
        emailRemindersEnabled: true,
        pushNotificationsEnabled: true,
        timezone: true,
      },
    })

    return NextResponse.json({
      success: true,
      user,
    })
  } catch (error) {
    console.error("Error updating user settings:", error)
    return NextResponse.json({ error: "Failed to update settings" }, { status: 500 })
  }
}
