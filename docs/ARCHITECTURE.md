# Arquitetura — Comer Fora (Descubra seu rolê)

## 1. Visão geral

A aplicação é um **monólito modular** em **Next.js 16.5 (App Router, runtime Node.js 24)** conectado a **Supabase Cloud (PostgreSQL + Auth + RLS)** e **Google Gemini API (`@google/genai`)**, pronto para deploy serverless na Vercel.

```mermaid
flowchart TD
    subgraph Browser
        UI["Presentation (Client Components + Server Components)"]
    end

    subgraph Next["Next.js 16 (Vercel Node Runtime)"]
        PX["src/proxy.ts: renova JWT via getClaims()"]
        SC["Server Components: leitura direta via container"]
        RH["Route Handlers (/api/*): mutações e IA"]
        CT["src/server/container.ts: composition root por request"]
        subgraph MOD["Módulos de domínio (src/modules)"]
            DISC["discovery: filtros, moods, ranking, IA resiliente"]
            REST["restaurants: catálogo e vocabulário"]
            INT["interactions: favoritos, benefícios, reservas, eventos"]
        end
        INFRA["src/infrastructure: env, Supabase SSR, Gemini client"]
    end

    GEM["Google Gemini API"]
    SB[("Supabase Cloud: Postgres + Auth + RLS + Triggers")]

    UI -->|fetch same-origin| RH
    UI --> SC
    SC --> CT
    RH --> CT
    CT --> MOD
    MOD -->|ports| INFRA
    INFRA --> GEM
    INFRA --> SB
    PX --> SB
```

## 2. Responsabilidades das camadas

A regra de dependência é unidirecional: `ui → application → domain ← infrastructure`.

- **`domain/`**: TypeScript puro (sem Next, Supabase ou Gemini). Define entidades, vocabulário fechado (`OCCASIONS`, `AMBIENCE_TAGS`, `CUISINES`, `NEIGHBORHOODS`), `SearchFilters`, 7 moods × 4 presets de experiência, ranking determinístico, sugestões de relaxamento, contratos de interpretação, regras de reserva e interfaces (ports: `IntentInterpreter`, `InterpretationLogRepository`, `RestaurantRepository`, `InteractionsRepository`).
- **`application/`**: Casos de uso (`InterpretIntentUseCase`, `SearchRestaurantsUseCase`, `ToggleFavoriteUseCase`, `SaveBenefitInterestUseCase`, `CreateReservationIntentUseCase`, `RecordDiscoveryEventUseCase`, `ListFavoritesUseCase`) e política de chamada resiliente (`runResilientCall`).
- **`infrastructure/`**: Adapters concretos (`GeminiIntentInterpreter`, `KeywordIntentInterpreter`, `MemoryInterpretationCache`, `AiCircuitBreaker`, `SupabaseRestaurantRepository`, `SupabaseInteractionsRepository`, `SupabaseInterpretationLogRepository`).
- **`ui/`**: Componentes React desacoplados do banco e da IA. Leitura em Server Components via `container`; mutações em Client Components via `apiRequest` (`src/shared/http/api-client.ts`).
- **`src/server/container.ts`**: único ponto que instancia adapters concretos por request.

Dependências entre módulos são acíclicas (`discovery → restaurants`, `interactions → restaurants`), reforçadas pela regra ESLint `import/no-cycle`.

## 3. Fluxo de busca inteligente e garantia sem IA em navegação

1. O usuário submete um pedido textual em `SearchBox` (bloqueio de envios duplicados no client).
2. `apiRequest` garante uma sessão anônima via `POST /api/session` (single-flight no browser).
3. `POST /api/ai/interpret` valida `Origin` (`assertSameOrigin`), valida identidade (`requireUser`) e chama `InterpretIntentUseCase`:
   - Valida e sanitiza a entrada (1..300 chars, `.strict()`, redação de PII).
   - Verifica cota persistente em `ai_interpretations` (8/min e 60/dia por usuário).
   - Consulta cache LRU em memória por hash `sha256(promptVersion + model + queryNormalizada)`.
   - Executa single-flight por `userId + hash`.
   - **Nível 1 (Gemini):** chamada com prazo total de 8 s, até 1 retry para falhas transitórias, `maxOutputTokens: 256`, `temperature: 0`, JSON Schema com enums fechados, sem histórico/catálogo/ferramentas/grounding. Validação Zod `.strict()`.
   - **Nível 2 (Fallback):** `KeywordIntentInterpreter` determinístico em pt-BR se a Gemini falhar ou o circuit breaker estiver aberto.
   - **Nível 3 (Manual):** se não houver sinal confiável, orienta seleção manual de Moods/filtros.
   - Grava telemetria técnica em `ai_interpretations` + log JSON de 1 linha (sem texto livre nem PII) + evento `search_submitted` (somente filtros normalizados).
4. Para `status = "supported"`, o front navega para `/explore?...` com filtros na URL.
5. `/explore` (Server Component) executa `SearchRestaurantsUseCase`, que **não recebe `IntentInterpreter`** como dependência — garantindo estruturalmente que moods, experiências, chips de filtro, ordenação e refresh jamais chamam a IA.

## 4. Autenticação anônima no Next.js 16 + Supabase SSR

- **`src/proxy.ts`**: executa apenas `refreshSupabaseSession()` (`supabase.auth.getClaims()`) para renovar tokens expirados e propagar cookies `httpOnly`, `sameSite=lax`. Não cria sessões nem autoriza rotas.
- **`POST /api/session`**: único endpoint que cria a sessão anônima (`signInAnonymously()`), pois Route Handlers podem gravar cookies na resposta.
- **Route Handlers protegidos**: chamam `requireUser()` (valida JWT via `getClaims()`) e devolvem `401` se ausente.
- **Server Components**: chamam apenas `getOptionalUser()` para leitura (favoritos, interesse em benefício, última intenção de reserva).
- **RLS no PostgreSQL**: barreira definitiva de autorização em todas as tabelas (`(select auth.uid()) = user_id`), sem uso de `SUPABASE_SERVICE_ROLE_KEY`.

### Limitações documentadas da autenticação anônima

- Limpar cookies ou trocar de dispositivo gera uma nova identidade anônima (favoritos e intenções anteriores deixam de ser visíveis).
- Contas anônimas acumulam em `auth.users` e requerem política periódica de limpeza em produção.
- Não existe conversão para conta permanente (e-mail/OAuth) neste MVP.
- A identidade anônima não comprova unicidade humana; a proteção contra criação massiva depende do rate limit de sign-in anônimo do Supabase por IP e das cotas do projeto Google Cloud (CAPTCHA/Turnstile como evolução futura).

## 5. Modelo de dados e integridade

- `restaurants`: leitura pública (`anon`, `authenticated`), escrita revogada; vocabulário protegido por `CHECK`.
- `favorites`, `benefit_interests`, `reservation_intents`: isolados por `user_id` com RLS e restrições de unicidade (`favorites` e `benefit_interests`).
- `user_events`: log append-only. Triggers `SECURITY DEFINER` com `search_path = ''` gravam automaticamente `favorite_added`, `favorite_removed`, `benefit_interest_saved` e `reservation_intent_created`. A política de INSERT permite ao usuário gravar apenas `search_submitted`, `search_results_shown` e `restaurant_viewed`.
- `ai_interpretations`: telemetria técnica da IA (tokens, latência, status, origem, código de erro) sem texto livre e sem política de DELETE, atuando simultaneamente como observabilidade e rate limiter persistente.

## 6. Decisões técnicas e trade-offs

| Decisão | Justificativa | Trade-off |
|---|---|---|
| IA restrita a interpretar filtros (3 estados, sem texto livre) | Elimina alucinação de lugares/preços e impede uso como chatbot | Mensagens de interface são estáticas por código |
| Filtros na URL e leitura em Server Components | Compartilhável, sobrevive a reload, ajustes sem custo de IA e menos endpoints | Leituras não ficam expostas em API REST pública no MVP |
| `ai_interpretations` unificando cota e telemetria | Rate limit persistente e métricas reais sem Redis | Sem service role, um usuário técnico poderia inserir linhas na própria conta dentro dos `CHECK`s (sem acesso a dados de terceiros) |
| Cache LRU, single-flight e circuit breaker em memória | Reduz tokens e evita martelar a Gemini sem nova infraestrutura | Escopo por instância serverless (*best-effort*); a cota por usuário segue persistente no Postgres |
| Triggers para eventos derivados | Atomicidade entre ação de domínio e evento do funil | Parte da lógica de tracking reside no banco (documentada aqui) |
| Sem `browser-client` do Supabase | Toda persistência passa pelos casos de uso no servidor e permite cookies `httpOnly` | Qualquer recurso realtime futuro exigirá adicionar o browser client |
