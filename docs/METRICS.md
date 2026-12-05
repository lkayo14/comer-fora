# Métricas do Protótipo — Produto e IA

> **Importante:** Todas as métricas refletem interações neste protótipo demonstrativo. Não confundir intenção de reserva com reserva real, interesse em benefício com resgate ou visualização com conversão comercial.

As consultas abaixo foram escritas para execução direta no **SQL Editor do Supabase Cloud** (sem necessidade de expor `SUPABASE_SERVICE_ROLE_KEY` na aplicação).

---

## 1. Métrica principal: Taxa de descoberta para ação qualificada

**Definição:** percentual de sessões (delimitadas por 30 minutos de inatividade por `user_id`) com busca bem-sucedida (`search_results_shown` com `results_count > 0`) que geraram ao menos um `benefit_interest_saved` ou `reservation_intent_created`.

```sql
with ordered_events as (
  select
    user_id,
    event_type,
    results_count,
    created_at,
    case
      when lag(created_at) over (partition by user_id order by created_at) is null then 1
      when extract(epoch from (created_at - lag(created_at) over (partition by user_id order by created_at))) > 1800 then 1
      else 0
    end as is_new_session
  from public.user_events
),
sessionized as (
  select
    user_id,
    sum(is_new_session) over (partition by user_id order by created_at) as session_seq,
    event_type,
    results_count
  from ordered_events
),
session_flags as (
  select
    user_id,
    session_seq,
    bool_or(event_type = 'search_results_shown' and coalesce(results_count, 0) > 0) as had_successful_search,
    bool_or(event_type in ('benefit_interest_saved', 'reservation_intent_created')) as had_qualified_action
  from sessionized
  group by user_id, session_seq
)
select
  count(*) filter (where had_successful_search) as sessions_with_successful_search,
  count(*) filter (where had_successful_search and had_qualified_action) as sessions_with_qualified_action,
  round(
    100.0 * count(*) filter (where had_successful_search and had_qualified_action)
    / nullif(count(*) filter (where had_successful_search), 0),
    2
  ) as discovery_to_qualified_action_pct
from session_flags;
```

---

## 2. Métricas secundárias do funil de descoberta

```sql
select
  count(*) filter (where event_type = 'search_submitted') as searches_submitted,
  count(*) filter (where event_type = 'search_results_shown' and coalesce(results_count, 0) = 0) as zero_result_searches,
  count(*) filter (where event_type = 'restaurant_viewed') as restaurant_views,
  count(*) filter (where event_type = 'favorite_added') as favorites_added,
  count(*) filter (where event_type = 'favorite_removed') as favorites_removed,
  count(*) filter (where event_type = 'benefit_interest_saved') as benefit_interests,
  count(*) filter (where event_type = 'reservation_intent_created') as reservation_intents
from public.user_events;
```

---

## 3. Observabilidade da IA: sucesso, fallback, escopo, tokens e latência (média e p95)

```sql
select
  count(*) as total_interpretations,
  count(*) filter (where gemini_called) as gemini_calls,
  count(*) filter (where cache_hit) as cache_hits,
  round(
    100.0 * count(*) filter (where gemini_called and source = 'ai')
    / nullif(count(*) filter (where gemini_called), 0),
    2
  ) as gemini_success_rate_pct,
  round(
    100.0 * count(*) filter (where source = 'fallback')
    / nullif(count(*), 0),
    2
  ) as fallback_rate_pct,
  round(
    100.0 * count(*) filter (where status = 'unsupported')
    / nullif(count(*), 0),
    2
  ) as out_of_scope_rate_pct,
  round(
    100.0 * count(*) filter (where source = 'manual')
    / nullif(count(*), 0),
    2
  ) as interpretation_failure_rate_pct,
  round(avg(input_tokens) filter (where gemini_called), 1) as avg_input_tokens,
  round(avg(output_tokens) filter (where gemini_called), 1) as avg_output_tokens,
  round(avg(thinking_tokens) filter (where gemini_called), 1) as avg_thinking_tokens,
  round(avg(total_tokens) filter (where gemini_called), 1) as avg_total_tokens,
  round(avg(latency_ms), 1) as avg_latency_ms,
  round(
    percentile_cont(0.95) within group (order by latency_ms)::numeric,
    1
  ) as p95_latency_ms
from public.ai_interpretations;
```

### Distribuição de erros da IA

```sql
select
  error_code,
  fallback_reason,
  count(*) as occurrences
from public.ai_interpretations
where error_code is not null
group by error_code, fallback_reason
order by occurrences desc;
```

---

## 4. Limpeza opcional de contas anônimas de teste

Após rodar testes de integração/E2E contra o Supabase Cloud, você pode remover usuários anônimos antigos sem atividade no SQL Editor (o `ON DELETE CASCADE` limpa automaticamente seus registros):

```sql
-- Exemplo: revisar antes de executar
select count(*)
from auth.users
where is_anonymous = true
  and created_at < now() - interval '7 days';
```
