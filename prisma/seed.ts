import { PrismaClient, Category, Recurrence, Status } from "@prisma/client"
import bcrypt from "bcryptjs"
import { formatDateKey } from "../lib/date"

const prisma = new PrismaClient()

/**
 * Seeds a demo user with 4 sample habits and 14 days of occurrence history.
 * Safe to run multiple times because it uses upsert for every record.
 */
async function main() {
  const demoEmail = "demo@serenehabit.local"
  const hashedPassword = await bcrypt.hash("demo1234", 10)

  // 1. Create or reuse the demo user
  const user = await prisma.user.upsert({
    where: { email: demoEmail },
    update: {},
    create: {
      name: "Demo User",
      email: demoEmail,
      hashedPassword,
      emailRemindersEnabled: false,
      pushNotificationsEnabled: false,
    },
  })

  // 2. Define one sample habit per Category enum value
  const sampleHabits = [
    {
      id: "seed-habit-health",
      title: "Morning Walk (20 min)",
      category: Category.HEALTH,
      recurrence: Recurrence.DAILY,
      scheduledTime: "07:00 AM",
    },
    {
      id: "seed-habit-work",
      title: "Deep Focus Block",
      category: Category.WORK,
      recurrence: Recurrence.DAILY,
      scheduledTime: "09:30 AM",
    },
    {
      id: "seed-habit-learning",
      title: "Read 20 Pages",
      category: Category.LEARNING,
      recurrence: Recurrence.DAILY,
      scheduledTime: "08:30 PM",
    },
    {
      id: "seed-habit-personal",
      title: "Evening Journal",
      category: Category.PERSONAL,
      recurrence: Recurrence.DAILY,
      scheduledTime: "09:30 PM",
    },
  ]

  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const startDate = new Date(today)
  startDate.setDate(today.getDate() - 13)

  for (let hIndex = 0; hIndex < sampleHabits.length; hIndex++) {
    const habit = sampleHabits[hIndex]

    await prisma.task.upsert({
      where: { id: habit.id },
      update: {},
      create: {
        id: habit.id,
        userId: user.id,
        title: habit.title,
        category: habit.category,
        recurrence: habit.recurrence,
        scheduledTime: habit.scheduledTime,
        startDate,
        emailReminderEnabled: false,
      },
    })

    // 3. Seed 14 days of occurrences (leave today as PENDING so it's ready to check off)
    for (let dayOffset = 13; dayOffset >= 0; dayOffset--) {
      const date = new Date(today)
      date.setDate(today.getDate() - dayOffset)
      const dateKey = formatDateKey(date)

      let status: Status = Status.PENDING
      if (dayOffset > 0) {
        // Create a realistic mix of DONE, MISSED, and SKIPPED across past days
        const pattern = (dayOffset + hIndex) % 7
        if (pattern === 0) status = Status.MISSED
        else if (pattern === 4) status = Status.SKIPPED
        else status = Status.DONE
      }

      await prisma.occurrence.upsert({
        where: {
          taskId_date: {
            taskId: habit.id,
            date: dateKey,
          },
        },
        update: {},
        create: {
          taskId: habit.id,
          date: dateKey,
          status,
          completedAt: status === Status.DONE ? date : null,
        },
      })
    }
  }

  console.log(`Seeded demo user (${demoEmail}) with ${sampleHabits.length} habits.`)
}

main()
  .catch((error) => {
    console.error("Seed error:", error)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
