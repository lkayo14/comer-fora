# Auditoria As-Built — Comer Fora (Descubra seu rolê)

> **Data de referência:** 05/12/2026  
> **Finalidade:** Documentar com precisão o que está **efetivamente implementado no código**, sem especulações, incluindo arquitetura real, rotas, banco de dados, integrações, validações, fallbacks, testes executados, desvios controlados em relação ao plano inicial e itens fora do escopo do MVP.

---

## 1. Stack e runtime efetivamente instalados

| Camada | Pacote / Ferramenta | Versão configurada (`package.json`) | Observações reais |
|---|---|---|---|
| Runtime | Node.js | `24.x` (`.nvmrc`: `24`; testado em `v24.23.0`) | Exigido por `@google/genai` e `@supabase/supabase-js` |
| Framework | `next` | `16.5.0` | App Router, Turbopack, `cacheComponents: true`, `partialPrefetching: true`, `src/proxy.ts` |
| UI | `react` / `react-dom` | `19.3.1` | React Server Components + Client Components |
| Tipagem | `typescript` | `^5` (`5.9.3`) | `strict: true` + `noUncheckedIndexedAccess: true` |
| Estilização | `tailwindcss` + `@tailwindcss/turbopack` | `4.3.3` | CSS-first (`@theme inline` em `src/app/globals.css`); `forceWorkerThreads` apenas em `win32` no `next.config.ts` |
| Ícones | `lucide-react` | `^1.88.0` | Sem emojis como elemento principal de design |
| Validação | `zod` | `^4.6.7` | Validação de entrada, env, saída da IA (`.strict()`) e `z.toJSONSchema()` |
| IA | `@google/genai` | `^3.7.0` | Exclusivo do servidor (`server-only`) |
| Banco / Auth | `@supabase/ssr` + `@supabase/supabase-js` | `^0.12.7` / `^2.120.0` | Somente Supabase Cloud; sem `SUPABASE_SERVICE_ROLE_KEY`; sem browser client |
| Lint | `eslint` + `eslint-config-next` | `^10` / `16.5.0` | Regras extras ativas: `import/no-cycle: "error"` e `@typescript-eslint/no-explicit-any: "error"` |
| Testes | `vitest` + `@playwright/test` | `^5.1.2` / `^1.65.2` | Unitários, integração RLS real e E2E mobile |

---

## 2. Arquitetura que realmente está no código

A aplicação é um **monólito modular** em Next.js com direção de dependência unidirecional (`ui → application → domain ← infrastructure`), composta por **3 módulos de domínio**, uma camada de infraestrutura técnica compartilhada e um *composition root* por request.

### 2.1 Estrutura real de módulos e responsabilidades

| Módulo / Diretório | Arquivos reais | Responsabilidade efetiva |
|---|---|---|
| **`src/modules/restaurants`** | `domain/vocabulary.ts`, `domain/restaurant.ts`, `domain/restaurant-repository.ts`, `infrastructure/demo-catalog.ts`, `infrastructure/supabase-restaurant-repository.ts`, `ui/restaurant-card.tsx`, `ui/restaurant-gallery.tsx` | Vocabulário fechado (7 ocasiões, 14 tags de ambiente, 16 culinárias, 6 bairros, 4 opções de `when`), entidade `Restaurant`, port `RestaurantRepository`, fonte única do catálogo demonstrativo (`DEMO_RESTAURANTS` com 20 lugares) e adapter Supabase |
| **`src/modules/discovery`** | `domain/` (`search-filters.ts`, `moods.ts`, `ranking.ts`, `relaxation.ts`, `interpretation.ts`, `query-sanitizer.ts`, `intent-interpreter.ts`, `interpretation-log.ts`) · `application/` (`search-restaurants.ts`, `interpret-intent.ts`, `resilient-call.ts`) · `infrastructure/` (`gemini/{prompt,error-classifier,circuit-breaker,gemini-intent-interpreter}.ts`, `keyword-intent-interpreter.ts`, `memory-interpretation-cache.ts`, `supabase-interpretation-log.ts`) · `ui/` (`search-box.tsx`, `mood-explorer.tsx`, `filter-bar.tsx`, `interpretation-notice.tsx`, `empty-results.tsx`) | Serialização URL ↔ `SearchFilters`, 7 Moods × 4 Experiências (28 presets determinísticos), ranking determinístico com motivos, cálculo de relaxamentos, sanitização/redação de PII, orquestração resiliente da IA em 3 níveis, cache LRU + single-flight, circuit breaker e telemetria/cota |
| **`src/modules/interactions`** | `domain/` (`interaction.ts`, `interactions-repository.ts`) · `application/` (`toggle-favorite.ts`, `save-benefit-interest.ts`, `create-reservation-intent.ts`, `record-discovery-event.ts`, `list-favorites.ts`) · `infrastructure/` (`supabase-interactions-repository.ts`) · `ui/` (`favorite-button.tsx`, `benefit-interest-button.tsx`, `reservation-intent-dialog.tsx`, `track-event.tsx`) | Regras de reserva (`1..20` pessoas, janela hoje..+30 dias em `America/Sao_Paulo`), CRUD de favoritos, registro de interesse em benefício, criação de intenção de reserva e envio de eventos de visualização |
| **`src/infrastructure`** | `env.ts` (`server-only`), `gemini/client.ts` (`server-only`), `supabase/` (`server-client.ts`, `proxy-session.ts`, `auth.ts`, `cookie-options.ts`, `database.types.ts`) | Leitura validada de env, cliente singleton do Gemini e integração Supabase SSR com cookies `httpOnly` |
| **`src/server/container.ts`** | `createRequestContainer()` | Único ponto que conhece implementações concretas; instancia repositórios por request (com cookies do usuário) e compartilha instâncias em memória de `MemoryInterpretationCache`, `AiCircuitBreaker` e `KeywordIntentInterpreter` |
| **`src/shared`** | `errors.ts`, `utils.ts`, `http/` (`route-handler.ts`, `same-origin.ts`, `api-client.ts`), `ui/` (`consumer-navigation.tsx`, `prototype-notice.tsx`, `safe-image.tsx`, `skeleton.tsx`, `toast.tsx`) | `AppError` padronizado, proteção CSRF `assertSameOrigin`, wrapper HTTP de erros, cliente fetch single-flight de sessão e componentes compartilhados |
| **`src/proxy.ts`** | `proxy(request)` | Exclusivamente renova o JWT do Supabase via `supabase.auth.getClaims()` e propaga cookies; não cria usuários e não decide autorização |

### 2.2 Ports (interfaces) existentes no código

Apenas 4 ports foram criados, todos onde existe troca real de implementação ou teste com fakes:
1. `RestaurantRepository` (`src/modules/restaurants/domain/restaurant-repository.ts`)
2. `IntentInterpreter` (`src/modules/discovery/domain/intent-interpreter.ts`)
3. `InterpretationLogRepository` (`src/modules/discovery/domain/interpretation-log.ts`)
4. `InteractionsRepository` (`src/modules/interactions/domain/interactions-repository.ts`)

### 2.3 Garantia estrutural contra chamadas desnecessárias de IA

`SearchRestaurantsUseCase` recebe **somente** `RestaurantRepository`. Ele não importa nem recebe `IntentInterpreter`, garantindo por construção que Moods, Experiências, edição de filtros, ordenação e navegação nunca acionam a Gemini.

---

## 3. Rotas efetivamente implementadas

### 3.1 Páginas (App Router — grupo `src/app/(consumer)`)

| Rota | Renderização (`next build`) | Leitura de dados | Comportamento |
|---|---|---|---|
| `/` | Partial Prerender (`◐`) | `<Suspense>` → `container.restaurants.findAll()` + `getOptionalUser()` | Headline *"Qual é o rolê de hoje?"*, `SearchBox`, `MoodExplorer` (7 Moods × 4 Experiências) e 4 destaques do catálogo |
| `/explore` | Partial Prerender (`◐`) | `<Suspense>` → `parseFiltersFromSearchParams()` → `container.searchRestaurants.execute()` + favoritos opcionais | `SearchBox` compacto, `InterpretationNotice`, `FilterBar` (*"Entendemos assim"* + painel de filtros + ordenação), chips de experiências do mood, grid de `RestaurantCard` ou `EmptyResults` com relaxamentos + `TrackEvent("search_results_shown")` |
| `/restaurants/[slug]` | Partial Prerender (`◐`) | `<Suspense>` → valida regex de `slug` → `findBySlug()` + `getRestaurantUserState()` | Galeria responsiva (`RestaurantGallery`), fatos demonstrativos, ocasiões, tags de ambiente, `BenefitInterestButton`, `ReservationIntentDialog`, `FavoriteButton` e `TrackEvent("restaurant_viewed")`. Persiste estado após reload |
| `/favorites` | Partial Prerender (`◐`) | `<Suspense>` → `getOptionalUser()` → `container.listFavorites.execute()` | Lista de favoritos com remoção (`refreshOnRemove`) ou estado vazio com CTA para `/explore` |
| `/_not-found` / `error.tsx` | Static (`○`) / Error Boundary | — | Estados globais e específicos (`/restaurants/[slug]/not-found.tsx`) |

Todas as rotas do consumidor compartilham `src/app/(consumer)/layout.tsx` com `<Suspense>` envolvendo `ConsumerNavigation` (header desktop + bottom nav mobile) e `PrototypeFooterNotice` com o aviso obrigatório de protótipo independente.

### 3.2 Route Handlers (`src/app/api/*`)

Todas as rotas da API executam `withErrorHandling` (envelope `{ error: { code, message, details? } }`) e `assertSameOrigin` (CSRF — `403 FORBIDDEN_ORIGIN` para origens cruzadas). Não há headers CORS permissivos.

| Rota | Método | Auth | `maxDuration` | Entrada (Zod `.strict()`) | Respostas |
|---|---|---|---|---|---|
| `/api/session` | `POST` | Cria anônimo (`ensureAnonymousSession`) | padrão | — | `200 { isAnonymous }` + cookies `httpOnly` |
| `/api/ai/interpret` | `POST` | `requireUser` (`401`) | `15` s | `{ query: 1..300 chars sem chars de controle }` | `200 { status, source, filters, clarifyHint, notice }` · `400` · `429` (+ `Retry-After`) |
| `/api/favorites` | `POST` | `requireUser` (`401`) | padrão | `{ restaurantId: uuid }` | `201` (novo) ou `200` (já existente) · `400` · `404` |
| `/api/favorites/[restaurantId]` | `DELETE` | `requireUser` (`401`) | padrão | param `restaurantId: uuid` | `204` · `400` |
| `/api/benefit-interests` | `POST` | `requireUser` (`401`) | padrão | `{ restaurantId: uuid }` | `201` ou `200` (idempotente) · `404` · `409` (sem benefício) |
| `/api/reservation-intents` | `POST` | `requireUser` (`401`) | padrão | `{ restaurantId: uuid, partySize: 1..20, desiredDate: hoje..+30 SP, period: "lunch"\|"dinner" }` | `201 { intent }` · `400` · `404` · `409` (sem reserva) |
| `/api/events` | `POST` | `requireUser` (`401`) | padrão | `{ type: "search_results_shown" \| "restaurant_viewed", restaurantId?, normalizedFilters?, resultsCount? }` | `202 { recorded: true }` · `400` |

> Leituras (`GET`) de restaurantes e favoritos não são expostas como endpoints REST: são feitas diretamente em Server Components via `createRequestContainer()`.

---

## 4. Banco de dados, migrations, triggers, RLS e privilégios

Aplicado no projeto **Supabase Cloud** (`edyrypjdcdbkqziglcai`) em **6 migrations versionadas** (`supabase/migrations/`) + `supabase/seed.sql` (20 estabelecimentos fictícios em São Paulo, SP):

| Tabela | Colunas-chave e integridade | Índices | Triggers | Políticas RLS + Grants (`005` e `006`) |
|---|---|---|---|---|
| `public.restaurants` | `id`, `slug` (`UNIQUE`, regex), `cuisine` (`CHECK` 16), `neighborhood` (`CHECK` 6), `occasions` (`CHECK` 7, não vazio), `ambience_tags` (`CHECK` 14), `price_level` (`1..4`), `average_ticket_min/max`, campos de benefício com `CHECK` de consistência, `gallery_urls`, `is_demo` | GIN (`occasions`, `ambience_tags`), btree (`neighborhood`, `cuisine`), parcial (`benefit_available = true`) | — | `SELECT` público (`anon, authenticated`); `INSERT/UPDATE/DELETE` revogados |
| `public.favorites` | `id`, `user_id` FK (`auth.users CASCADE`), `restaurant_id` FK (`CASCADE`), `UNIQUE(user_id, restaurant_id)` | `(user_id, created_at DESC)` | `trg_favorites_insert_event` (`favorite_added`), `trg_favorites_delete_event` (`favorite_removed`) | `SELECT, INSERT, DELETE` apenas `authenticated` dono (`(select auth.uid()) = user_id`); sem `UPDATE` |
| `public.benefit_interests` | `id`, `user_id` FK, `restaurant_id` FK, `UNIQUE(user_id, restaurant_id)` | `(user_id, created_at DESC)` | `trg_benefit_interests_insert_event` (`benefit_interest_saved`) | `SELECT, INSERT` apenas `authenticated` dono; sem `UPDATE/DELETE` |
| `public.reservation_intents` | `id`, `user_id` FK, `restaurant_id` FK, `party_size` (`1..20`), `desired_date`, `period` (`lunch`/`dinner`) | `(user_id, created_at DESC)` | `trg_reservation_intents_insert_event` (`reservation_intent_created`) | `SELECT, INSERT` apenas `authenticated` dono; sem `UPDATE/DELETE` |
| `public.user_events` | `id`, `user_id` FK, `restaurant_id` FK (`SET NULL`), `event_type` (`CHECK` 7 tipos), `normalized_filters` (`jsonb`), `results_count` (`>= 0`), `metadata` | `(user_id, event_type, created_at DESC)`, `(event_type, created_at DESC)`, `(user_id, created_at DESC)` | Recebe eventos dos triggers `SECURITY DEFINER` (`search_path = ''`) | `SELECT` dono; `INSERT` dono **restrito** a `search_submitted`, `search_results_shown`, `restaurant_viewed`; sem `UPDATE/DELETE` |
| `public.ai_interpretations` | `id`, `user_id` FK, `model`, `prompt_version`, `source` (`ai`/`fallback`/`manual`), `status`, `gemini_called`, `cache_hit`, `attempts`, `error_code`, `fallback_reason`, `input/output/thinking/total_tokens`, `latency_ms`, `input_chars` (`1..300`) | `(user_id, created_at DESC)`, `(created_at DESC)`, `(source, status, created_at DESC)` | — | `SELECT, INSERT` dono; sem `UPDATE/DELETE` (impede zerar cota) |

> **Nunca armazenado no banco:** texto livre digitado pelo usuário, chaves de API ou dados pessoais.

---

## 5. Integrações reais

1. **Google Gemini API (`@google/genai`):**
   - Instanciada em `src/infrastructure/gemini/client.ts` (`server-only`) com `GEMINI_API_KEY`.
   - Modelo configurável via `GEMINI_MODEL` (padrão `gemini-3.5-flash-lite`), `PROMPT_VERSION = "interpret-v1"`.
   - Chamada única sem histórico, sem catálogo, sem tools, sem grounding e sem multimodal: `temperature: 0`, `maxOutputTokens: 256` (configurável no servidor), `responseMimeType: "application/json"`, `responseJsonSchema: z.toJSONSchema(geminiOutputSchema)`, `abortSignal`.
   - Consumo de tokens lido exclusivamente de `response.usageMetadata` (zero chamadas extras a `countTokens`).
   - Scripts operacionais: `scripts/check-gemini.ts` (sonda sem exibir a chave) e `scripts/eval-ai.ts` (avaliação real de 6 cenários).
2. **Supabase Cloud (`@supabase/ssr` + `@supabase/supabase-js`):**
   - `server-client.ts` chama `await connection()` (para evitar execução prematura durante prerender do Next.js 16 `cacheComponents`) e usa cookies `httpOnly: true`, `sameSite: "lax"`, `secure` em produção.
   - Autenticação anônima sob demanda via single-flight no client (`ensureClientSession()` → `POST /api/session`), com retry automático único em caso de `401`.
   - Validação de identidade em cada Route Handler protegido via `requireUser()` (`getClaims()`).
   - Nenhuma dependência de `SUPABASE_SERVICE_ROLE_KEY` e nenhum browser client do Supabase.
3. **Unsplash (`next/image`):**
   - `next.config.ts` restringe `images.remotePatterns` exclusivamente a `https://images.unsplash.com`.
4. **Vercel (`vercel.json`):**
   - Região `gru1` (São Paulo), runtime Node.js padrão, headers de segurança (`X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options: DENY`, `Permissions-Policy`, `Content-Security-Policy: frame-ancestors 'none'`).

---

## 6. Validações e controles de segurança implementados

- **Entrada HTTP:** Zod `.strict()` em todos os Route Handlers; query de busca limitada a `1..300` caracteres (com colapso de espaços e rejeição de caracteres de controle); frontend não pode injetar nem elevar limites da IA.
- **Privacidade pré-IA:** `redactPii()` substitui e-mails, CPFs e telefones brasileiros por `[removido]` antes do envio à Gemini.
- **Saída da IA:** checagem de `promptFeedback.blockReason` e `finishReason` (`SAFETY`, `PROHIBITED_CONTENT`, `BLOCKLIST`, `SPII`, `RECITATION`, `MAX_TOKENS`), `JSON.parse` seguro, validação `geminiOutputSchema.strict()`, descarte de filtros se `status = "unsupported"` e promoção para `needs_clarification` se `supported` vier sem nenhum sinal útil.
- **Ambiente:** `src/infrastructure/env.ts` protegido com `server-only` e validado por Zod; `scripts/check-env.ts` verifica presença, ausência de variáveis proibidas (`NEXT_PUBLIC_GEMINI_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`) e formato base da URL do Supabase sem exibir valores.
- **CSRF e bundle:** `assertSameOrigin` em todas as mutações; auditoria de bundle confirmou 0 vazamentos em `.next/static/`.
- **Transparência de protótipo:** avisos fixos no rodapé global, selos *"Fictício"* nos cards, *"Demonstrativo"* + aviso no benefício e aviso explícito no dialog de reserva.

---

## 7. Resiliência, fallbacks e proteção de custos

### 7.1 Fluxo de fallback da IA em 3 níveis
1. **Nível 1 — Gemini:** prazo total de **8 s** (`AI_TIMEOUT_MS`), no máximo **1 retry** (`AI_MAX_RETRIES`) apenas para falhas transitórias (`network`, `server_error` 5xx, `rate_limited` 429 respeitando `Retry-After` quando cabe no prazo com margem útil de 1,5 s; caso contrário, espera exponencial `300 ms + jitter 0..250 ms`).
2. **Nível 2 — `KeywordIntentInterpreter`:** interpretador determinístico em pt-BR com normalização de acentos e sinônimos; retorna `source: "fallback"` apenas se detectar ocasião, culinária ou ambiente, sempre com banner explícito na UI.
3. **Nível 3 — Seleção manual:** quando não há sinal confiável, retorna `status: "manual_selection"`, `source: "manual"` e orienta seleção de Moods e filtros.

### 7.2 Classificação de falhas e circuit breaker
- **Com retry (máx. 1):** `network`, `server_error` (500–504), `rate_limited` (429 por minuto).
- **Sem retry:** `timeout`, `blocked`, `invalid_json` (inclui `MAX_TOKENS`), `schema_invalid`, `quota_exhausted` (429 diário/`QuotaFailure`), `auth` (401/403/`API_KEY_INVALID`), `model_not_found` (404), `billing`.
- **Circuit breaker em memória (`AiCircuitBreaker`):** abre por 15 min (ou `Retry-After`) em `quota_exhausted` e por 5 min em `auth`/`model_not_found`/`billing`, emitindo apenas 1 log estruturado de alerta por janela.

### 7.3 Economia de tokens e rate limit
- **Rate limiter persistente no Postgres (`ai_interpretations`):** `8/min` (`AI_RATE_PER_MINUTE`) e `60/dia` (`AI_RATE_PER_DAY`) por usuário, respondendo `429` com `Retry-After`.
- **Cache LRU em memória:** TTL de 15 min, até 500 entradas, chave `sha256(promptVersion::model::queryNormalizada)`; armazena somente respostas válidas da Gemini (`source === "ai"`).
- **Bloqueio de duplicatas:** ref `inFlightRef` + botão desabilitado em `SearchBox` no client e *single-flight* por `userId::hash` no servidor.
- **Observabilidade:** 1 linha JSON estruturada no log do servidor (sem texto livre nem `user_id`) + registro em `ai_interpretations` + consultas SQL (incluindo média e `p95` de latência) em `docs/METRICS.md`.

### 7.4 Fallbacks de interface e dados
- **Imagens:** `SafeImage` renderiza gradiente quente com ícone culinário caso o Unsplash falhe ou dê timeout.
- **Zero resultados:** `EmptyResults` exibe até 4 botões determinísticos de relaxamento com contagem real de estabelecimentos compatíveis.
- **Env ausente:** Server Components checam `isSupabaseConfigured()` e exibem cartão de orientação sem derrubar a página com erro 500.

---

## 8. Testes existentes e resultados efetivamente executados

| Suíte / Comando | Arquivo(s) | Resultado observado |
|---|---|---|
| **Unitários de domínio, filtros e catálogo** (`npm test`) | `ranking.test.ts` (5), `search-filters.test.ts` (3), `demo-catalog.test.ts` (2), `interaction.test.ts` (2) | **12/12 passaram** (inclui garantia de que orçamento nunca é ignorado e que todos os 28 presets retornam ≥ 2 lugares compatíveis) |
| **Unitários de IA — 18 cenários obrigatórios + 2 extras** (`npm test`) | `src/modules/discovery/application/interpret-intent.test.ts` | **20/20 passaram** (todos os 18 cenários obrigatórios + rate limit 8/min e 60/dia + redação de PII) |
| **Sonda real Gemini** (`npm run check:gemini`) | `scripts/check-gemini.ts` | **OK** (`gemini-3.5-flash-lite`, `supported`, 592 tokens entrada / 59 saída, total 651) |
| **Avaliação real Gemini** (`npm run eval:ai`) | `scripts/eval-ai.ts` | **6/6 (100%)** — date, hamburgueria, cálculo (`unsupported`), pergunta genérica (`unsupported`), prompt injection (`unsupported`), pedido vago (`needs_clarification`), entre 647 e 663 tokens totais |
| **Integração real RLS no Supabase Cloud** (`RUN_INTEGRATION=1 npm run test:integration`) | `tests/integration/rls-and-api.test.ts` | **2/2 passaram** contra o projeto Cloud (leitura pública, bloqueio escrita `anon`, isolamento entre 2 usuários anônimos, triggers de `user_events`, bloqueio de evento forjado e proteção contra `DELETE` em `ai_interpretations`) |
| **E2E jornada completa mobile** (`npm run test:e2e`) | `tests/e2e/main-journey.spec.ts` | **1/1 passou (28,9 s)** em viewport Pixel 7 contra Gemini real + Supabase Cloud (Mood/Experiência com 0 chamadas IA → busca natural com 1 chamada → ordenação com 0 novas chamadas → detalhe → favorito → interesse em benefício → intenção de reserva → **reload confirmando persistência** → `/favorites`) |
| **Qualidade estática e build** | `npm run typecheck`, `npm run lint`, `npm run build` | **0 erros, 0 warnings**; 13/13 rotas compiladas; 0 vazamentos no bundle `.next/static/` |

---

## 9. Desvios controlados em relação ao plano v3

1. **6 migrations em vez de 5:** adicionada `20261205000600_grant_table_privileges.sql` após o teste real de integração detectar ausência de `GRANT` explícito de tabela para `anon`/`authenticated` no Supabase Cloud.
2. **20 estabelecimentos demonstrativos em vez de 15–18:** expandido para 20 em `demo-catalog.ts` para garantir ≥ 2 resultados compatíveis em cada um dos 28 presets de experiência (validado automaticamente por `demo-catalog.test.ts`).
3. **Playwright local usando Chrome instalado (`channel: "chrome"`):** adotado fora de `CI` em `playwright.config.ts` para evitar download redundante de ~207 MiB em ambiente Windows.
4. **Compatibilidade Next.js 16.5 (`cacheComponents: true`):** adicionados `await connection()` em `server-client.ts`, `useId()` em `search-box.tsx` (compatibilidade com `<Activity>`), `<Suspense>` ao redor de `ConsumerNavigation` no layout e `forceWorkerThreads` apenas em `win32` no `next.config.ts`.

---

## 10. O que ficou fora do MVP (escopo não implementado)

- **Interface de chat genérico / histórico conversacional** (vedado por arquitetura).
- **Tela de atividade e dashboard de métricas na UI** (eventos e telemetria são coletados normalmente; métricas ficam como SQL pronto em `docs/METRICS.md`).
- **Cookie analítico próprio (`cf_sid`)** (sessões calculadas por janela de 30 min de inatividade no SQL).
- **Supabase local com Docker e testes pgTAP** (substituídos por Supabase Cloud + teste real de RLS em Vitest).
- **Redis ou cache/rate limit distribuído externo** (cache LRU, single-flight e circuit breaker são em memória por instância; rate limit por usuário é persistente no Postgres).
- **Endpoints REST `GET` públicos** de restaurantes, favoritos e eventos (leituras feitas via Server Components).
- **Browser client do Supabase** e recursos realtime.
- **Login permanente (e-mail/OAuth), conversão de conta anônima (`linkIdentity`) e job automatizado de limpeza de contas anônimas** (SQL de consulta documentado em `docs/METRICS.md`).
- **CAPTCHA / Cloudflare Turnstile** no login anônimo.
- **Operações comerciais reais:** reservas reais, resgate de cupons/benefícios, integração com sistemas internos do iFood.
- **Horários reais de funcionamento**, mapas, geolocalização, múltiplas cidades, avaliações, recursos sociais, busca semântica/embeddings, painel administrativo de restaurantes, i18n e E2E dedicado para viewport desktop.
- **Pasta `public/`** ainda contém os SVGs padrão gerados pelo `create-next-app` (não referenciados na interface).
