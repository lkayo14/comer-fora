import type { SearchFilters } from "./search-filters";

export const INTERPRETATION_STATUSES = [
  "supported",
  "unsupported",
  "needs_clarification",
  "manual_selection",
] as const;

export type InterpretationStatus = (typeof INTERPRETATION_STATUSES)[number];

/**
 * Origens persistidas na tabela `ai_interpretations` (CHECK constraint no banco).
 * Buscas resolvidas deterministicamente (`catalog`, `deterministic`) NUNCA gravam em `ai_interpretations`.
 */
export const AI_LOG_SOURCES = ["ai", "fallback", "manual"] as const;
export type AiLogSource = (typeof AI_LOG_SOURCES)[number];

export const INTERPRETATION_SOURCES = [
  "ai",
  "fallback",
  "manual",
  "catalog",
  "deterministic",
  "hybrid",
] as const;
export type InterpretationSource = (typeof INTERPRETATION_SOURCES)[number];

export const CLARIFY_HINTS = [
  "occasion",
  "company",
  "ambience",
  "general",
] as const;

export type ClarifyHint = (typeof CLARIFY_HINTS)[number];

export const AI_ERROR_CODES = [
  "timeout",
  "network",
  "rate_limited",
  "quota_exhausted",
  "server_error",
  "auth",
  "model_not_found",
  "billing",
  "blocked",
  "invalid_json",
  "schema_invalid",
  "circuit_open",
  "unknown",
] as const;

export type AiErrorCode = (typeof AI_ERROR_CODES)[number];

export type FallbackReason = AiErrorCode | "insufficient_keyword_signal";

export type NoticeCode =
  | "none"
  | "unsupported_scope"
  | "needs_clarification"
  | "ai_fallback_simplified"
  | "ai_unavailable_manual";

export interface AiUsageMetadata {
  inputTokens: number | null;
  outputTokens: number | null;
  thinkingTokens: number | null;
  totalTokens: number | null;
}

export interface InterpretIntentResult {
  status: InterpretationStatus;
  source: InterpretationSource;
  filters: SearchFilters | null;
  clarifyHint: ClarifyHint | null;
  notice: NoticeCode;
}

export interface ProviderInterpretationOutput {
  status: "supported" | "unsupported" | "needs_clarification";
  filters: SearchFilters | null;
  clarifyHint: ClarifyHint | null;
  usage: AiUsageMetadata;
}

export const STATIC_NOTICE_MESSAGES: Record<
  Exclude<NoticeCode, "none">,
  string
> = {
  unsupported_scope:
    "Posso ajudar você a encontrar restaurantes e experiências gastronômicas. Conte qual é o rolê que está procurando!",
  needs_clarification:
    "Conta um pouco mais sobre o rolê: com quem você vai, que clima procura ou o que quer comer? Se preferir, escolha um Mood abaixo.",
  ai_fallback_simplified:
    "Nossa IA está indisponível no momento. Fizemos uma interpretação simplificada — confira e ajuste os filtros abaixo.",
  ai_unavailable_manual:
    "Não conseguimos interpretar sua busca agora. Escolha um Mood ou ajuste os filtros manualmente para explorar.",
};

export const CLARIFY_HINT_MESSAGES: Record<ClarifyHint, string> = {
  occasion:
    "Qual é a ocasião? Diga se é um date, saída com amigos, programa em família, café ou comemoração — ou escolha um Mood abaixo.",
  company:
    "Com quem você pretende ir (a dois, com amigos, em família)? Esse detalhe ajuda a filtrar melhor ou você pode escolher um Mood.",
  ambience:
    "Que clima você procura (tranquilo, animado, romântico, ao ar livre)? Conte mais um pouco ou escolha um Mood abaixo.",
  general: STATIC_NOTICE_MESSAGES.needs_clarification,
};
