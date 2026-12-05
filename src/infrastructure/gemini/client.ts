import "server-only";
import { GoogleGenAI } from "@google/genai";
import { getServerEnv } from "../env";

let cachedClient: GoogleGenAI | null = null;

export function getGeminiClient(): GoogleGenAI | null {
  const env = getServerEnv();
  if (!env.GEMINI_API_KEY) {
    return null;
  }
  if (!cachedClient) {
    cachedClient = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });
  }
  return cachedClient;
}
