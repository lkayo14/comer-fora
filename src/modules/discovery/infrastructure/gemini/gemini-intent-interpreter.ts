import type { GoogleGenAI } from "@google/genai";
import type { IntentInterpreter } from "../../domain/intent-interpreter";
import type {
  AiUsageMetadata,
  ProviderInterpretationOutput,
} from "../../domain/interpretation";
import { GeminiProviderError } from "./error-classifier";
import {
  buildUserPromptContent,
  GEMINI_RESPONSE_JSON_SCHEMA,
  geminiOutputSchema,
  INTERPRET_SYSTEM_INSTRUCTION,
  mapGeminiOutputToDomain,
  PROMPT_VERSION,
} from "./prompt";

export interface GeminiInterpreterConfig {
  model: string;
  maxOutputTokens: number;
  thinkingBudget?: number;
}

const BLOCKED_FINISH_REASONS = new Set([
  "SAFETY",
  "PROHIBITED_CONTENT",
  "BLOCKLIST",
  "SPII",
  "RECITATION",
]);

export class GeminiIntentInterpreter implements IntentInterpreter {
  readonly modelName: string;
  readonly promptVersion = PROMPT_VERSION;

  constructor(
    private readonly client: Pick<GoogleGenAI, "models">,
    private readonly config: GeminiInterpreterConfig
  ) {
    this.modelName = config.model;
  }

  async interpret(
    sanitizedQuery: string,
    signal: AbortSignal
  ): Promise<ProviderInterpretationOutput> {
    const response = await this.client.models.generateContent({
      model: this.config.model,
      contents: buildUserPromptContent(sanitizedQuery),
      config: {
        systemInstruction: INTERPRET_SYSTEM_INSTRUCTION,
        responseMimeType: "application/json",
        responseJsonSchema: GEMINI_RESPONSE_JSON_SCHEMA,
        temperature: 0,
        maxOutputTokens: this.config.maxOutputTokens,
        ...(this.config.thinkingBudget !== undefined
          ? { thinkingConfig: { thinkingBudget: this.config.thinkingBudget } }
          : {}),
        abortSignal: signal,
      },
    });

    const promptBlockReason = response.promptFeedback?.blockReason;
    if (promptBlockReason) {
      throw new GeminiProviderError(
        "blocked",
        `Resposta bloqueada por segurança (${promptBlockReason}).`
      );
    }

    const firstCandidate = response.candidates?.[0];
    const finishReason = firstCandidate?.finishReason;

    if (finishReason && BLOCKED_FINISH_REASONS.has(String(finishReason))) {
      throw new GeminiProviderError(
        "blocked",
        `Candidato bloqueado (${finishReason}).`
      );
    }

    if (finishReason === "MAX_TOKENS") {
      throw new GeminiProviderError(
        "invalid_json",
        "Saída da IA truncada por limite de tokens."
      );
    }

    const rawText = response.text;
    if (!rawText || rawText.trim().length === 0) {
      throw new GeminiProviderError("invalid_json", "Resposta vazia do modelo.");
    }

    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(rawText);
    } catch {
      throw new GeminiProviderError("invalid_json", "JSON malformado retornado pela IA.");
    }

    const validated = geminiOutputSchema.safeParse(parsedJson);
    if (!validated.success) {
      throw new GeminiProviderError(
        "schema_invalid",
        "Resposta da IA fora do schema estruturado esperado."
      );
    }

    const usage: AiUsageMetadata = {
      inputTokens: response.usageMetadata?.promptTokenCount ?? null,
      outputTokens: response.usageMetadata?.candidatesTokenCount ?? null,
      thinkingTokens: response.usageMetadata?.thoughtsTokenCount ?? null,
      totalTokens: response.usageMetadata?.totalTokenCount ?? null,
    };

    const mapped = mapGeminiOutputToDomain(validated.data);
    return {
      ...mapped,
      usage,
    };
  }
}
