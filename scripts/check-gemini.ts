import { existsSync } from "node:fs";
import path from "node:path";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";
import { GeminiIntentInterpreter } from "../src/modules/discovery/infrastructure/gemini/gemini-intent-interpreter";
import { classifyGeminiError } from "../src/modules/discovery/infrastructure/gemini/error-classifier";

const envLocalPath = path.resolve(process.cwd(), ".env.local");
if (existsSync(envLocalPath)) {
  dotenv.config({ path: envLocalPath, quiet: true });
}

async function main() {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const model = process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";
  const maxOutputTokens = Number(process.env.AI_MAX_OUTPUT_TOKENS || 256);

  console.log("=== Verificação Gemini API (a chave nunca é exibida) ===");
  console.log(`Modelo configurado: ${model}`);

  if (!apiKey) {
    console.error("Status: AUSENTE — adicione GEMINI_API_KEY manualmente em .env.local.");
    process.exit(2);
  }

  const client = new GoogleGenAI({ apiKey });
  const interpreter = new GeminiIntentInterpreter(client, {
    model,
    maxOutputTokens,
  });

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  const start = Date.now();

  try {
    const result = await interpreter.interpret(
      "Quero um jantar romântico hoje com desconto",
      controller.signal
    );
    clearTimeout(timer);
    const latencyMs = Date.now() - start;

    console.log("Status: OK");
    console.log(`Latência: ${latencyMs} ms`);
    console.log(`Status interpretado: ${result.status}`);
    console.log(`Ocasião detectada: ${result.filters?.occasion ?? "null"}`);
    console.log(
      `Tokens: input=${result.usage.inputTokens ?? "n/d"}, output=${result.usage.outputTokens ?? "n/d"}, thinking=${result.usage.thinkingTokens ?? "n/d"}, total=${result.usage.totalTokens ?? "n/d"}`
    );
  } catch (err) {
    clearTimeout(timer);
    const classified = classifyGeminiError(err);
    console.error(`Status: FALHA (${classified.code})`);
    if (classified.code === "model_not_found") {
      console.error(
        `O modelo "${model}" não está disponível para esta conta/API. Ajuste GEMINI_MODEL em .env.local.`
      );
    } else if (classified.code === "auth" || classified.code === "billing") {
      console.error("Verifique a validade/permissões da GEMINI_API_KEY no Google AI Studio.");
    } else if (classified.code === "quota_exhausted" || classified.code === "rate_limited") {
      console.error("Cota ou limite por minuto atingido no projeto Google AI Studio.");
    }
    process.exit(1);
  }
}

void main();
