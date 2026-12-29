import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { generateContentWithFallback } from "@/lib/gemini";
import { Category, Recurrence } from "@/lib/types";

// In-memory rate limiting map
// Format: Map<userId, { count: number, resetAt: number }>
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();
const RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000; // 1 hour
const MAX_REQUESTS_PER_WINDOW = 20;

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const userId = session.user.id;

    // Rate Limiting Logic
    const now = Date.now();
    const userRateLimit = rateLimitMap.get(userId);

    if (userRateLimit) {
      if (now > userRateLimit.resetAt) {
        // Reset window
        rateLimitMap.set(userId, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
      } else {
        if (userRateLimit.count >= MAX_REQUESTS_PER_WINDOW) {
          return NextResponse.json({ error: "Rate limit exceeded (20 reqs/hour). Please try again later." }, { status: 429 });
        }
        userRateLimit.count += 1;
      }
    } else {
      rateLimitMap.set(userId, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    }

    // Parse request body
    const { text } = await req.json();
    if (!text || typeof text !== "string") {
      return NextResponse.json({ error: "Invalid text input" }, { status: 400 });
    }

    const prompt = `
You are a task parsing assistant for a habit tracker app.
Parse the following natural language task description into a JSON object.
Use the following schema exactly (no markdown formatting, no backticks, just raw JSON).

Schema:
{
  "title": "A short, concise title for the habit (string)",
  "recurrence": "Must be one of: 'DAILY', 'WEEKLY', 'MONTHLY', 'YEARLY'",
  "scheduledTime": "Time of day formatted exactly like '04:00 PM' or '08:30 AM', or empty string if not specified",
  "category": "Must be one of: 'HEALTH', 'WORK', 'LEARNING', 'PERSONAL'"
}

User input:
"${text}"
`;

    // Force structured JSON output
    const result = await generateContentWithFallback({
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: {
        responseMimeType: "application/json",
      },
    });

    const responseText = result.response.text();
    const parsed = JSON.parse(responseText);

    // Validate the parsed structure against our Prisma enums
    if (!parsed.title || !parsed.recurrence) {
      throw new Error("Invalid schema returned by AI");
    }

    const validCategories = Object.values(Category) as string[];
    const validRecurrences = Object.values(Recurrence) as string[];

    return NextResponse.json({
      title: String(parsed.title).trim(),
      recurrence: validRecurrences.includes(parsed.recurrence)
        ? parsed.recurrence
        : Recurrence.DAILY,
      scheduledTime: typeof parsed.scheduledTime === "string" ? parsed.scheduledTime : "",
      category: validCategories.includes(parsed.category)
        ? parsed.category
        : Category.PERSONAL,
    });
  } catch (error) {
    console.error("AI Parse Error:", error);
    return NextResponse.json({ error: "Couldn't parse that — try the form below" }, { status: 500 });
  }
}
