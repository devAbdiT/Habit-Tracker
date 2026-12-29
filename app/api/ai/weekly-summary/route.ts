import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { generateContentWithFallback, isTransientGeminiError } from "@/lib/gemini";
import { Status } from "@prisma/client";
import { formatDateKey } from "@/lib/date";

// Global cache for weekly summaries
// Structure: Map<userId, { summary: string, expiresAt: number }>
const globalCache = (globalThis as any).weeklySummaryCache || new Map<string, { summary: string, expiresAt: number }>();
if (!(globalThis as any).weeklySummaryCache) {
  (globalThis as any).weeklySummaryCache = globalCache;
}

const CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const userId = session.user.id;
    const { searchParams } = new URL(req.url);
    const force = searchParams.get("force") === "true";

    const now = Date.now();
    const cached = globalCache.get(userId);

    // Return cached if valid and not forced
    if (!force && cached && now < cached.expiresAt) {
      return NextResponse.json({ summary: cached.summary });
    }

    // Calculate past 7 days
    const today = new Date();
    const past7Days = Array.from({ length: 7 }).map((_, i) => {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      return formatDateKey(d);
    });

    // Fetch occurrences for the last 7 days
    const tasks = await prisma.task.findMany({
      where: { userId },
      include: {
        occurrences: {
          where: {
            date: { in: past7Days }
          }
        }
      }
    });

    if (tasks.length === 0) {
      return NextResponse.json({ summary: "You haven't tracked any habits yet. Start tracking to get your weekly summary!" });
    }

    // Prepare data for the prompt
    let promptData = "Weekly Habit Data:\n";
    tasks.forEach(task => {
      let done = 0;
      let missed = 0;
      let skipped = 0;
      task.occurrences.forEach(occ => {
        if (occ.status === Status.DONE) done++;
        else if (occ.status === Status.MISSED) missed++;
        else if (occ.status === Status.SKIPPED) skipped++;
      });
      promptData += `- Habit: "${task.title}" (Category: ${task.category}). Done: ${done}, Missed: ${missed}, Skipped: ${skipped}\n`;
    });

    const prompt = `
You are an encouraging AI assistant for a habit tracker app.
Analyze the following data for the user's past 7 days.
Provide a short, 3-4 sentence natural-language summary.
Highlight their overall consistency, best-performing task, weakest task, and one encouraging observation.
Keep the tone supportive and friendly, not clinical. Do not use markdown bullet points, just write a short paragraph.
Return the result as a raw JSON object with a single field "summary".

Data:
${promptData}
`;

    const result = await generateContentWithFallback({
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: {
        responseMimeType: "application/json",
      },
    });

    const responseText = result.response.text();
    const parsed = JSON.parse(responseText);

    if (!parsed.summary) {
      throw new Error("Invalid schema returned by AI");
    }

    const summary = parsed.summary;

    // Save to cache
    globalCache.set(userId, { summary, expiresAt: now + CACHE_TTL_MS });

    return NextResponse.json({ summary });
  } catch (error) {
    const isBusy = isTransientGeminiError(error);
    if (isBusy) {
      console.warn("Weekly summary temporarily unavailable: Gemini is experiencing high demand.");
      return NextResponse.json(
        { error: "AI insights are temporarily busy. Please try again in a moment." },
        { status: 503 }
      );
    }

    console.error("Weekly Summary API Error:", error);
    return NextResponse.json(
      { error: "Failed to generate summary" },
      { status: 500 }
    );
  }
}
