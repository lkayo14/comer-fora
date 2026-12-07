import type { ClassifiedAiError } from "../../application/resilient-call";
import type { AiErrorCode } from "../../domain/interpretation";

export class GeminiProviderError extends Error {
  readonly code: AiErrorCode;
  readonly httpStatus?: number;
  readonly retryAfterMs?: number;

  constructor(
    code: AiErrorCode,
    message: string,
    options?: { httpStatus?: number; retryAfterMs?: number }
  ) {
    super(message);
    this.name = "GeminiProviderError";
    this.code = code;
    this.httpStatus = options?.httpStatus;
    this.retryAfterMs = options?.retryAfterMs;
  }
}

const FIFTEEN_MINUTES_MS = 15 * 60 * 1000;
const FIVE_MINUTES_MS = 5 * 60 * 1000;

function extractNumber(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

function parseRetryAfterMs(err: unknown): number | undefined {
  if (!err || typeof err !== "object") return undefined;
  const record = err as Record<string, unknown>;

  if (typeof record.retryAfterMs === "number") {
    return record.retryAfterMs;
  }

  const headers = record.headers as Record<string, unknown> | Headers | undefined;
  let headerVal: string | null = null;

  if (headers instanceof Headers) {
    headerVal = headers.get("retry-after");
  } else if (headers && typeof headers === "object") {
    const raw = headers["retry-after"] ?? headers["Retry-After"];
    if (typeof raw === "string") headerVal = raw;
  }

  if (headerVal) {
    const seconds = Number(headerVal);
    if (Number.isFinite(seconds) && seconds > 0) {
      return seconds * 1000;
    }
    const parsedDate = Date.parse(headerVal);
    if (Number.isFinite(parsedDate)) {
      const diff = parsedDate - Date.now();
      if (diff > 0) return diff;
    }
  }

  return undefined;
}

export function classifyGeminiError(err: unknown): ClassifiedAiError {
  if (err instanceof GeminiProviderError) {
    return buildClassification(err.code, err.httpStatus, err.retryAfterMs);
  }

  if (!err || typeof err !== "object") {
    return buildClassification("unknown");
  }

  const record = err as Record<string, unknown>;
  const name = typeof record.name === "string" ? record.name : "";
  const message = typeof record.message === "string" ? record.message : "";
  const lower = message.toLowerCase();
  const status =
    extractNumber(record.status) ??
    extractNumber(record.statusCode) ??
    extractNumber((record.error as Record<string, unknown> | undefined)?.code);
  const retryAfterMs = parseRetryAfterMs(err);

  if (name === "AbortError" || lower.includes("timeout") || lower.includes("aborted")) {
    return buildClassification("timeout", status);
  }

  // Falhas de autenticação / chave inválida / permissão / billing
  if (
    lower.includes("api_key_invalid") ||
    lower.includes("api key not valid") ||
    lower.includes("invalid api key") ||
    status === 401
  ) {
    return buildClassification("auth", status);
  }

  if (lower.includes("billing") || lower.includes("payment required")) {
    return buildClassification("billing", status);
  }

  if (status === 403) {
    if (lower.includes("billing")) {
      return buildClassification("billing", status);
    }
    return buildClassification("auth", status);
  }

  if (
    status === 404 ||
    lower.includes("model not found") ||
    lower.includes("not found for api version")
  ) {
    return buildClassification("model_not_found", status);
  }

  // HTTP 429: diferenciar cota diária esgotada de rate limit transitório por minuto
  if (status === 429 || lower.includes("resource_exhausted") || lower.includes("429")) {
    const isDailyQuota =
      lower.includes("perday") ||
      lower.includes("per_day") ||
      lower.includes("daily") ||
      lower.includes("quotafailure") ||
      lower.includes("quota exceeded for quota metric") ||
      lower.includes("generate_requests_per_model_per_day");

    if (isDailyQuota) {
      return buildClassification("quota_exhausted", 429, retryAfterMs);
    }
    return buildClassification("rate_limited", 429, retryAfterMs);
  }

  // Erros transitórios 5xx / alta demanda (UNAVAILABLE)
  if (
    (status !== undefined && status >= 500 && status <= 504) ||
    lower.includes("unavailable") ||
    lower.includes("high demand") ||
    lower.includes("overloaded")
  ) {
    return buildClassification("server_error", status ?? 503, retryAfterMs);
  }

  // Erros de rede / DNS / conexão
  if (
    name === "TypeError" ||
    lower.includes("fetch failed") ||
    lower.includes("econnreset") ||
    lower.includes("econnrefused") ||
    lower.includes("enotfound") ||
    lower.includes("etimedout") ||
    lower.includes("network")
  ) {
    return buildClassification("network", status);
  }

  return buildClassification("unknown", status);
}

function buildClassification(
  code: AiErrorCode,
  httpStatus?: number,
  retryAfterMs?: number
): ClassifiedAiError {
  switch (code) {
    case "network":
    case "server_error":
      return {
        code,
        retryable: true,
        shouldTripCircuit: false,
        httpStatus,
        retryAfterMs,
      };
    case "rate_limited":
      return {
        code,
        retryable: true,
        shouldTripCircuit: false,
        httpStatus: httpStatus ?? 429,
        retryAfterMs,
      };
    case "quota_exhausted":
      return {
        code,
        retryable: false,
        shouldTripCircuit: true,
        circuitCooldownMs: retryAfterMs ?? FIFTEEN_MINUTES_MS,
        httpStatus: httpStatus ?? 429,
        retryAfterMs,
      };
    case "auth":
    case "model_not_found":
    case "billing":
      return {
        code,
        retryable: false,
        shouldTripCircuit: true,
        circuitCooldownMs: FIVE_MINUTES_MS,
        httpStatus,
      };
    case "timeout":
    case "blocked":
    case "invalid_json":
    case "schema_invalid":
    case "circuit_open":
    case "unknown":
    default:
      return {
        code,
        retryable: false,
        shouldTripCircuit: false,
        httpStatus,
      };
  }
}
