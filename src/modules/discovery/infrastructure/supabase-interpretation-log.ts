import type { AppSupabaseClient } from "@/infrastructure/supabase/server-client";
import type {
  AiInterpretationLogRecord,
  AiQuotaSnapshot,
  InterpretationLogRepository,
} from "../domain/interpretation-log";

export class SupabaseInterpretationLogRepository
  implements InterpretationLogRepository
{
  constructor(private readonly supabase: AppSupabaseClient) {}

  async getQuotaUsage(userId: string, now: Date): Promise<AiQuotaSnapshot> {
    const oneMinuteAgo = new Date(now.getTime() - 60 * 1000).toISOString();
    const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString();

    const [minuteRes, dayRes] = await Promise.all([
      this.supabase
        .from("ai_interpretations")
        .select("id", { count: "exact", head: true })
        .eq("user_id", userId)
        .gte("created_at", oneMinuteAgo),
      this.supabase
        .from("ai_interpretations")
        .select("id", { count: "exact", head: true })
        .eq("user_id", userId)
        .gte("created_at", oneDayAgo),
    ]);

    if (minuteRes.error || dayRes.error) {
      throw new Error("Falha ao consultar cota de interpretações.");
    }

    return {
      lastMinuteCount: minuteRes.count ?? 0,
      lastDayCount: dayRes.count ?? 0,
    };
  }

  async recordInterpretation(record: AiInterpretationLogRecord): Promise<void> {
    const { error } = await this.supabase.from("ai_interpretations").insert({
      user_id: record.userId,
      model: record.model,
      prompt_version: record.promptVersion,
      source: record.source,
      status: record.status,
      gemini_called: record.geminiCalled,
      cache_hit: record.cacheHit,
      attempts: record.attempts,
      error_code: record.errorCode,
      fallback_reason: record.fallbackReason,
      input_tokens: record.inputTokens,
      output_tokens: record.outputTokens,
      thinking_tokens: record.thinkingTokens,
      total_tokens: record.totalTokens,
      latency_ms: record.latencyMs,
      input_chars: record.inputChars,
    });

    if (error) {
      throw new Error(`Falha ao gravar telemetria da IA: ${error.message}`);
    }
  }
}
