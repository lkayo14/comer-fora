import { AppError } from "@/shared/errors";
import type { InteractionsRepository } from "@/modules/interactions/domain/interactions-repository";
import type { IntentInterpreter } from "../domain/intent-interpreter";
import type {
  AiErrorCode,
  FallbackReason,
  InterpretIntentResult,
  NoticeCode,
} from "../domain/interpretation";
import type { InterpretationLogRepository } from "../domain/interpretation-log";
import {
  buildInterpretationCacheKey,
  createInterpretRequestSchema,
  redactPii,
} from "../domain/query-sanitizer";
import { AiCircuitBreaker } from "../infrastructure/gemini/circuit-breaker";
import { classifyGeminiError } from "../infrastructure/gemini/error-classifier";
import { KeywordIntentInterpreter } from "../infrastructure/keyword-intent-interpreter";
import { MemoryInterpretationCache } from "../infrastructure/memory-interpretation-cache";
import {
  defaultClock,
  runResilientCall,
  type ResilientCallClock,
} from "./resilient-call";

export interface InterpretIntentLimits {
  maxInputChars: number;
  ratePerMinute: number;
  ratePerDay: number;
  timeoutMs: number;
  maxRetries: number;
}

export interface InterpretIntentDeps {
  interpreter: IntentInterpreter | null;
  keywordFallback: KeywordIntentInterpreter;
  logRepository: InterpretationLogRepository;
  interactionsRepository: InteractionsRepository;
  cache: MemoryInterpretationCache;
  circuitBreaker: AiCircuitBreaker;
  limits: InterpretIntentLimits;
  clock?: ResilientCallClock;
  structuredLog?: (entry: Record<string, unknown>) => void;
}

export class InterpretIntentUseCase {
  private readonly clock: ResilientCallClock;
  private readonly structuredLog: (entry: Record<string, unknown>) => void;

  constructor(private readonly deps: InterpretIntentDeps) {
    this.clock = deps.clock ?? defaultClock;
    this.structuredLog =
      deps.structuredLog ??
      ((entry) => {
        console.info(JSON.stringify(entry));
      });
  }

  async execute(input: {
    userId: string;
    rawBody: unknown;
  }): Promise<InterpretIntentResult> {
    const startMs = this.clock.now();

    // 1. Validação estrita da entrada (frontend não controla limites)
    const schema = createInterpretRequestSchema(this.deps.limits.maxInputChars);
    const parsed = schema.safeParse(input.rawBody);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      throw AppError.validation(
        firstIssue?.message ?? "Entrada inválida para interpretação.",
        parsed.error.issues.map((issue) => ({
          path: issue.path.join("."),
          message: issue.message,
        }))
      );
    }

    const cleanQuery = parsed.data.query;
    const sanitizedForAi = redactPii(cleanQuery);
    const inputChars = cleanQuery.length;

    const modelName = this.deps.interpreter?.modelName ?? "unconfigured";
    const promptVersion = this.deps.interpreter?.promptVersion ?? "interpret-v1";

    // 2. Rate limiter persistente por usuário (8/min e 60/dia por padrão)
    const nowDate = new Date(this.clock.now());
    const quota = await this.deps.logRepository.getQuotaUsage(input.userId, nowDate);

    if (quota.lastMinuteCount >= this.deps.limits.ratePerMinute) {
      throw AppError.rateLimited(
        "Você fez muitas buscas seguidas. Tente novamente em instantes ou explore pelos Moods.",
        60
      );
    }
    if (quota.lastDayCount >= this.deps.limits.ratePerDay) {
      throw AppError.rateLimited(
        "Você atingiu o limite diário de buscas inteligentes. Continue explorando pelos Moods e filtros.",
        3600
      );
    }

    const cacheKey = buildInterpretationCacheKey({
      promptVersion,
      model: modelName,
      sanitizedQuery: sanitizedForAi,
    });

    // 3. Cache temporário por hash da entrada normalizada
    const cached = this.deps.cache.get(cacheKey);
    if (cached) {
      const latencyMs = Math.max(0, this.clock.now() - startMs);
      await this.persistTelemetryAndEvents({
        userId: input.userId,
        model: modelName,
        promptVersion,
        result: cached,
        geminiCalled: false,
        cacheHit: true,
        attempts: 0,
        errorCode: null,
        fallbackReason: null,
        inputTokens: null,
        outputTokens: null,
        thinkingTokens: null,
        totalTokens: null,
        latencyMs,
        inputChars,
      });
      return cached;
    }

    // 4. Single-flight por usuário + hash contra submissões duplicadas simultâneas
    const flightKey = `${input.userId}::${cacheKey}`;
    return this.deps.cache.runSingleFlight(flightKey, async () => {
      // Nível 1: Gemini (se configurada e circuit breaker fechado)
      if (!this.deps.interpreter) {
        return this.runFallbackPath({
          userId: input.userId,
          sanitizedQuery: sanitizedForAi,
          model: modelName,
          promptVersion,
          attempts: 0,
          geminiCalled: false,
          errorCode: "auth",
          startMs,
          inputChars,
        });
      }

      if (this.deps.circuitBreaker.isOpen()) {
        const reason = this.deps.circuitBreaker.getReason() ?? "circuit_open";
        return this.runFallbackPath({
          userId: input.userId,
          sanitizedQuery: sanitizedForAi,
          model: modelName,
          promptVersion,
          attempts: 0,
          geminiCalled: false,
          errorCode: reason,
          startMs,
          inputChars,
        });
      }

      const interpreter = this.deps.interpreter;
      const outcome = await runResilientCall(
        (signal) => interpreter.interpret(sanitizedForAi, signal),
        {
          timeoutMs: this.deps.limits.timeoutMs,
          maxRetries: this.deps.limits.maxRetries,
          classifyError: classifyGeminiError,
          clock: this.clock,
        }
      );

      if (outcome.ok) {
        const providerResult = outcome.value;
        let notice: NoticeCode = "none";
        if (providerResult.status === "unsupported") {
          notice = "unsupported_scope";
        } else if (providerResult.status === "needs_clarification") {
          notice = "needs_clarification";
        }

        const result: InterpretIntentResult = {
          status: providerResult.status,
          source: "ai",
          filters: providerResult.filters,
          clarifyHint: providerResult.clarifyHint,
          notice,
        };

        this.deps.cache.set(cacheKey, result);

        const latencyMs = Math.max(0, this.clock.now() - startMs);
        await this.persistTelemetryAndEvents({
          userId: input.userId,
          model: modelName,
          promptVersion,
          result,
          geminiCalled: true,
          cacheHit: false,
          attempts: outcome.attempts,
          errorCode: null,
          fallbackReason: null,
          inputTokens: providerResult.usage.inputTokens,
          outputTokens: providerResult.usage.outputTokens,
          thinkingTokens: providerResult.usage.thinkingTokens,
          totalTokens: providerResult.usage.totalTokens,
          latencyMs,
          inputChars,
        });

        return result;
      }

      // Falha na Gemini: abrir circuit breaker se aplicável
      if (outcome.error.shouldTripCircuit && outcome.error.circuitCooldownMs) {
        const shouldWarn = this.deps.circuitBreaker.trip(
          outcome.error.code,
          outcome.error.circuitCooldownMs
        );
        if (shouldWarn) {
          this.structuredLog({
            event: "ai_circuit_breaker_opened",
            model: modelName,
            error_code: outcome.error.code,
            cooldown_ms: outcome.error.circuitCooldownMs,
          });
        }
      }

      return this.runFallbackPath({
        userId: input.userId,
        sanitizedQuery: sanitizedForAi,
        model: modelName,
        promptVersion,
        attempts: outcome.attempts,
        geminiCalled: true,
        errorCode: outcome.error.code,
        startMs,
        inputChars,
      });
    });
  }

  private async runFallbackPath(params: {
    userId: string;
    sanitizedQuery: string;
    model: string;
    promptVersion: string;
    attempts: number;
    geminiCalled: boolean;
    errorCode: AiErrorCode;
    startMs: number;
    inputChars: number;
  }): Promise<InterpretIntentResult> {
    // Nível 2 (Keyword) → Nível 3 (Manual)
    const fallbackResult = this.deps.keywordFallback.interpret(params.sanitizedQuery);
    const fallbackReason: FallbackReason =
      fallbackResult.source === "manual"
        ? "insufficient_keyword_signal"
        : params.errorCode;

    const latencyMs = Math.max(0, this.clock.now() - params.startMs);

    await this.persistTelemetryAndEvents({
      userId: params.userId,
      model: params.model,
      promptVersion: params.promptVersion,
      result: fallbackResult,
      geminiCalled: params.geminiCalled,
      cacheHit: false,
      attempts: params.attempts,
      errorCode: params.errorCode,
      fallbackReason,
      inputTokens: null,
      outputTokens: null,
      thinkingTokens: null,
      totalTokens: null,
      latencyMs,
      inputChars: params.inputChars,
    });

    return fallbackResult;
  }

  private async persistTelemetryAndEvents(params: {
    userId: string;
    model: string;
    promptVersion: string;
    result: InterpretIntentResult;
    geminiCalled: boolean;
    cacheHit: boolean;
    attempts: number;
    errorCode: AiErrorCode | null;
    fallbackReason: FallbackReason | null;
    inputTokens: number | null;
    outputTokens: number | null;
    thinkingTokens: number | null;
    totalTokens: number | null;
    latencyMs: number;
    inputChars: number;
  }): Promise<void> {
    // Log estruturado de uma linha sem texto original, sem user_id e sem segredos
    this.structuredLog({
      event: "ai_interpretation",
      model: params.model,
      prompt_version: params.promptVersion,
      source: params.result.source,
      status: params.result.status,
      gemini_called: params.geminiCalled,
      cache_hit: params.cacheHit,
      attempts: params.attempts,
      error_code: params.errorCode,
      fallback_reason: params.fallbackReason,
      input_tokens: params.inputTokens,
      output_tokens: params.outputTokens,
      thinking_tokens: params.thinkingTokens,
      total_tokens: params.totalTokens,
      latency_ms: params.latencyMs,
      input_chars: params.inputChars,
    });

    try {
      await this.deps.logRepository.recordInterpretation({
        userId: params.userId,
        model: params.model,
        promptVersion: params.promptVersion,
        source: params.result.source,
        status: params.result.status,
        geminiCalled: params.geminiCalled,
        cacheHit: params.cacheHit,
        attempts: params.attempts,
        errorCode: params.errorCode,
        fallbackReason: params.fallbackReason,
        inputTokens: params.inputTokens,
        outputTokens: params.outputTokens,
        thinkingTokens: params.thinkingTokens,
        totalTokens: params.totalTokens,
        latencyMs: params.latencyMs,
        inputChars: params.inputChars,
      });
    } catch {
      // Falha na gravação de telemetria não deve quebrar a experiência do usuário
    }

    if (params.result.status === "supported" && params.result.filters) {
      try {
        await this.deps.interactionsRepository.recordEvent({
          userId: params.userId,
          eventType: "search_submitted",
          normalizedFilters: params.result.filters,
          metadata: {
            source: params.result.source,
            cache_hit: params.cacheHit,
          },
        });
      } catch {
        // Evento analítico não bloqueia a descoberta
      }
    }
  }
}
