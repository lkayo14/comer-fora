import type {
  AiErrorCode,
  FallbackReason,
  InterpretationSource,
  InterpretationStatus,
} from "./interpretation";

export interface AiQuotaSnapshot {
  lastMinuteCount: number;
  lastDayCount: number;
}

export interface AiInterpretationLogRecord {
  userId: string;
  model: string;
  promptVersion: string;
  source: InterpretationSource;
  status: InterpretationStatus;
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
}

export interface InterpretationLogRepository {
  getQuotaUsage(userId: string, now: Date): Promise<AiQuotaSnapshot>;
  recordInterpretation(record: AiInterpretationLogRecord): Promise<void>;
}
