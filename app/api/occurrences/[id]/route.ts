import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { Status } from "@/lib/types"
import { auth } from "@/auth"

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { id } = await params
    const body = await request.json()
    const { status, notes } = body

    // Require at least one field to update
    if (status === undefined && notes === undefined) {
      return NextResponse.json(
        { error: "Provide status or notes to update" },
        { status: 400 }
      )
    }

    if (status !== undefined && !Object.values(Status).includes(status)) {
      return NextResponse.json(
        { error: `Invalid status. Must be one of: ${Object.values(Status).join(", ")}` },
        { status: 400 }
      )
    }

    if (notes !== undefined && notes !== null && typeof notes !== "string") {
      return NextResponse.json(
        { error: "Notes must be a string" },
        { status: 400 }
      )
    }

    // Scope check: ensure the occurrence belongs to this user's task
    const existingOccurrence = await prisma.occurrence.findFirst({
      where: {
        id,
        task: { userId: session.user.id },
      },
    })

    if (!existingOccurrence) {
      return NextResponse.json({ error: "Occurrence not found" }, { status: 404 })
    }

    const trimmedNotes =
      notes === undefined ? undefined : notes === null ? null : notes.trim() || null

    const updatedOccurrence = await prisma.occurrence.update({
      where: { id },
      data: {
        ...(status !== undefined && {
          status: status as Status,
          completedAt: status === Status.DONE ? new Date() : null,
        }),
        ...(trimmedNotes !== undefined && { notes: trimmedNotes }),
      },
    })

    return NextResponse.json(updatedOccurrence)
  } catch (error) {
    console.error("PATCH /api/occurrences/[id] error:", error)
    return NextResponse.json({ error: "Failed to update occurrence" }, { status: 500 })
  }
}
