import { GoogleGenerativeAI } from "@google/generative-ai";

const apiKey = process.env.GEMINI_API_KEY || "";
const genAI = new GoogleGenerativeAI(apiKey);

// Ordered list of Gemini models to try.
// If the primary model is overloaded (503) or rate-limited (429), we fall back to the next one.
const FALLBACK_MODELS = [
  "gemini-3.8-flash",
  "gemini-flash-latest",
  "gemini-2.5-flash-lite",
] as const;

export const geminiModel = genAI.getGenerativeModel({
  model: FALLBACK_MODELS[0],
});

/**
 * Helper to check if an error from Gemini is a temporary overload or rate limit.
 */
export function isTransientGeminiError(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const status = (err as { status?: number }).status;
  return status === 503 || status === 429;
}

/**
 * Calls Gemini using the model fallback chain so temporary 503/429 spikes
 * on one model automatically try the next available model.
 */
export async function generateContentWithFallback(
  params: Parameters<typeof geminiModel.generateContent>[0]
) {
  let lastError: unknown;

  for (const modelName of FALLBACK_MODELS) {
    try {
      const model = genAI.getGenerativeModel({ model: modelName });
      return await model.generateContent(params);
    } catch (err) {
      lastError = err;
      const status = (err as { status?: number })?.status;
      console.warn(
        `Gemini model "${modelName}" failed (${status ?? "unknown"}), trying next fallback...`
      );
    }
  }

  throw lastError;
}

export const checkApiKey = () => {
  if (!apiKey) throw new Error("Missing GEMINI_API_KEY");
};
