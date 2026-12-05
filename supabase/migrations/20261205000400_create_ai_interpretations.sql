-- Migration 004: Telemetria técnica da IA + rate limiter persistente por usuário (8/min e 60/dia)
-- Nunca armazena o texto digitado pelo usuário, chaves ou PII.

create table if not exists public.ai_interpretations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  model text not null,
  prompt_version text not null,
  source text not null,
  status text not null,
  gemini_called boolean not null default false,
  cache_hit boolean not null default false,
  attempts smallint not null default 0,
  error_code text,
  fallback_reason text,
  input_tokens integer,
  output_tokens integer,
  thinking_tokens integer,
  total_tokens integer,
  latency_ms integer not null,
  input_chars smallint not null,
  created_at timestamptz not null default now(),

  constraint ai_interpretations_source_check check (
    source in ('ai', 'fallback', 'manual')
  ),
  constraint ai_interpretations_status_check check (
    status in ('supported', 'unsupported', 'needs_clarification', 'manual_selection')
  ),
  constraint ai_interpretations_error_code_check check (
    error_code is null or error_code in (
      'timeout', 'network', 'rate_limited', 'quota_exhausted', 'server_error',
      'auth', 'model_not_found', 'billing', 'blocked', 'invalid_json',
      'schema_invalid', 'circuit_open', 'unknown'
    )
  ),
  constraint ai_interpretations_fallback_reason_check check (
    fallback_reason is null or fallback_reason in (
      'timeout', 'network', 'rate_limited', 'quota_exhausted', 'server_error',
      'auth', 'model_not_found', 'billing', 'blocked', 'invalid_json',
      'schema_invalid', 'circuit_open', 'insufficient_keyword_signal', 'unknown'
    )
  ),
  constraint ai_interpretations_attempts_range check (attempts between 0 and 5),
  constraint ai_interpretations_latency_non_negative check (latency_ms >= 0),
  constraint ai_interpretations_input_chars_range check (input_chars between 1 and 300),
  constraint ai_interpretations_tokens_non_negative check (
    (input_tokens is null or input_tokens >= 0)
    and (output_tokens is null or output_tokens >= 0)
    and (thinking_tokens is null or thinking_tokens >= 0)
    and (total_tokens is null or total_tokens >= 0)
  )
);

create index if not exists idx_ai_interpretations_user_created
  on public.ai_interpretations (user_id, created_at desc);
create index if not exists idx_ai_interpretations_created
  on public.ai_interpretations (created_at desc);
create index if not exists idx_ai_interpretations_source_status
  on public.ai_interpretations (source, status, created_at desc);
