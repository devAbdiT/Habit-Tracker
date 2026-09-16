import { GoogleGenerativeAI } from "@google/generative-ai";

const apiKey = process.env.GEMINI_API_KEY || "";
const genAI = new GoogleGenerativeAI(apiKey);

export const geminiModel = genAI.getGenerativeModel({
  model: "gemini-3.8-flash",
});

export async function generateContentWithFallback(params: Parameters<typeof geminiModel.generateContent>[0]) {
  try {
    return await geminiModel.generateContent(params);
  } catch (err) {
    console.warn("Primary model (gemini-3.8-flash) failed, attempting fallback to gemini-flash-latest:", err);
    const fallbackModel = genAI.getGenerativeModel({ model: "gemini-flash-latest" });
    return await fallbackModel.generateContent(params);
  }
}

export const checkApiKey = () => {
  if (!apiKey) throw new Error("Missing GEMINI_API_KEY");
};
