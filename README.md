# Comer Fora — Descubra seu rolê

**Protótipo full-stack independente desenvolvido em 3 dias para a etapa final de um desafio técnico do iFood**, com o objetivo de explorar uma nova forma de fortalecer a descoberta presencial de restaurantes no **Comer Fora**.

**Demonstração ao vivo:** [comer-fora-five.vercel.app](https://comer-fora-five.vercel.app/)

> **Aviso de transparência:** Este é um **protótipo independente criado para avaliação técnica e estudo de produto**. Não é uma aplicação oficial do iFood e não possui integração com sistemas internos do iFood. Todos os estabelecimentos, preços, benefícios e disponibilidades de reserva são fictícios e demonstrativos.

---

## Contexto e origem do projeto

O desafio propunha criar, em apenas **três dias**, uma solução capaz de fortalecer o **Comer Fora** — apresentando contexto, dados, metas e objetivos de negócio, mas sem definir um problema único prescrito nem uma solução esperada.

Em vez de partir direto para o código, o trabalho começou pela experiência real de uso do produto: percorrer a jornada do consumidor e entender como uma pessoa decide onde ir quando quer sair para comer presencialmente.

Dessa observação surgiu a percepção central do projeto:

> *"Nem sempre sabemos exatamente o que queremos comer, mas muitas vezes sabemos muito bem o tipo de experiência que queremos viver."*

Quando alguém decide sair, nem sempre começa pensando em uma culinária específica — muitas vezes começa pelo **momento**, pela **companhia** e pelo **clima**: um encontro romântico, uma saída com amigos, uma comemoração especial, um programa em família ou um café tranquilo para conversar.

### Hipótese de produto e validação exploratória

- **Proposta de valor:** *"Encontre lugares que combinam com o momento que você quer viver, e não apenas com o que você quer comer."*
- **Hipótese:** permitir que a descoberta no Comer Fora também comece pela **ocasião, intenção, companhia e experiência desejada** — e não apenas pela categoria gastronômica — pode aproximar a busca da intenção real do consumidor, aumentar a exploração da plataforma e conectar descoberta a benefícios e reservas presenciais.
- **Pesquisa exploratória:** para testar essa percepção além da visão individual, foi elaborado um formulário investigando como as pessoas escolhem onde sair e o peso da ocasião nessa decisão. Não houve tempo hábil para consolidar as respostas dentro dos três dias do desafio, mas o acompanhamento posterior reuniu **14 respostas exploratórias** que trouxeram sinais favoráveis à relevância da ocasião e da experiência na escolha de estabelecimentos (amostra exploratória, não conclusiva).

---

## Como a solução funciona

O MVP entrega uma jornada ponta a ponta persistida em banco de dados real:

```text
Descoberta (Moods, busca por nome/culinária ou linguagem natural)
  → Interpretação estruturada da intenção (determinística ou Gemini)
    → Ranking determinístico sobre catálogo real
      → Detalhes do estabelecimento
        → Favoritos, interesse em benefício demonstrativo e intenção de reserva
```

### Principais funcionalidades

- **Home orientada à ação:** busca unificada (por nome de estabelecimento, tipo de comida ou descrição livre do rolê), sugestões clicáveis, **7 Moods fotográficos × 4 Experiências** (navegação determinística com zero chamadas de IA), destaques do catálogo e acesso rápido clássico por culinária.
- **Busca híbrida determinística-primeiro:**
  - Buscas diretas por **nome do estabelecimento** (exato, prefixo ou parcial, sem acento e *case-insensitive*, preservando ambiguidade sem auto-selecionar quando há múltiplos resultados), **culinária**, **bairro** ou **exclusões** (*"não quero comida japonesa"*) são resolvidas diretamente no catálogo cacheado com **0 chamadas à IA** e sem consumir cota.
  - Buscas contextuais em linguagem natural ou combinadas (*"Quero conhecer a Osteria Lume para um jantar romântico"*) acionam a **Google Gemini API** para converter intenção em filtros estruturados JSON, preservando o nome reconhecido e diferenciando **exigências obrigatórias**, **preferências desejáveis** (*"de preferência com desconto"*) e **negações** (*"não precisa ter benefício"*).
- **IA com escopo estrito (não é chatbot):** a Gemini não lê o banco de dados, não recebe catálogo nem histórico no prompt e retorna apenas JSON validado por Zod `.strict()` em enums fechados (`supported`, `unsupported`, `needs_clarification`). A aplicação é 100% responsável pela busca, regras de compatibilidade e ranking — impedindo a IA de inventar restaurantes, preços, descontos ou disponibilidade.
- **Explorar com transparência e fluidez:** chips editáveis (*"Entendemos assim"*), feedback visual otimista nos filtros (`useOptimistic` + `useTransition`), ordenação, sugestões de relaxamento quando há zero resultados e bloco transparente de incompatibilidades (`namedMismatches`) quando um restaurante buscado pelo nome não atende a uma exigência explícita de benefício ou reserva.
- **Detalhes e Favoritos:** galeria com fallback visual, informações demonstrativas, carregamento separado de conteúdo público e ações personalizadas via `<Suspense>`, favoritar, registrar interesse em benefício e registrar intenção demonstrativa de reserva — tudo persistido no Supabase Cloud com isolamento por usuário.

---

## Métrica principal de negócio

Para avaliar a hipótese além de cliques ou visualizações superficiais, a métrica principal definida foi a **taxa de descoberta para ação qualificada**:

> Percentual de sessões com busca bem-sucedida (`search_results_shown` com `results_count > 0`) que geram ao menos um **interesse em benefício** (`benefit_interest_saved`) ou uma **intenção demonstrativa de reserva** (`reservation_intent_created`).

Os eventos essenciais do funil são registrados em `user_events` (com deduplicação, debounce e sem criação de sessões anônimas em aberturas passivas), diferenciando explicitamente intenção registrada de reserva real, resgate ou visita física.

---

## Arquitetura, Segurança e Performance

Aplicação web responsiva estruturada como **monólito modular** em **Next.js 16 (App Router) + React 19 + TypeScript strict + Tailwind CSS v4 + Google Gemini (`@google/genai`) + Supabase Cloud (PostgreSQL + Auth anônima + RLS)**, hospedada na **Vercel**:

- **Separação de responsabilidades:** módulos `restaurants`, `discovery` e `interactions` divididos em `domain`, `application`, `infrastructure` e `ui`, com composition root centralizado em `src/server/container.ts`.
- **Segurança desde o início:** `GEMINI_API_KEY` lida exclusivamente no servidor; validação de entrada (até 300 chars) e redação de PII antes de chamadas à IA; proteção CSRF (`Same-Origin`); autenticação anônima com cookies `httpOnly`; validação obrigatória de JWT no servidor (`requireUser()`) em todo endpoint protegido; **Row Level Security (RLS)** e privilégios mínimos (`GRANT`) no PostgreSQL, sem uso de `SUPABASE_SERVICE_ROLE_KEY`.
- **Resiliência e controle de custos da IA:** rate limit persistente no PostgreSQL (`8/min` e `60/dia` por usuário em `ai_interpretations`), cache LRU em memória, single-flight contra duplicatas, timeout de 8 s, no máximo 1 retry, circuit breaker e fallback em 3 níveis (`Gemini` → `KeywordIntentInterpreter` → seleção manual).
- **Performance:** cache compartilhado exclusivo do catálogo público (`restaurants`) via `"use cache: remote"` com cliente público dedicado sem cookies (garantindo isolamento físico de dados de usuários), fast-path sem cookie `sb-*` em leituras opcionais e streaming com `<Suspense>` na página de detalhes.

---

## Requisitos de ambiente (execução local)

- **Node.js 24 LTS** (fixado em `.nvmrc` e `package.json → engines.node: "24.x"`).
- Projeto **Supabase Cloud** (região São Paulo `sa-east-1` recomendada) com **Anonymous sign-ins** habilitado.
- Chave própria da **Google Gemini API** (Google AI Studio).

## Instalação e setup local

```bash
# 1. Ativar Node 24
nvm use 24

# 2. Instalar dependências
npm ci

# 3. Criar .env.local a partir do modelo (NUNCA versione .env.local)
cp .env.example .env.local
```

Preencha manualmente no `.env.local`:

| Variável | Escopo | Descrição |
|---|---|---|
| `GEMINI_API_KEY` | Servidor (segredo) | Chave do Google AI Studio (nunca use `NEXT_PUBLIC_`) |
| `GEMINI_MODEL` | Servidor | Padrão: `gemini-3.5-flash-lite` |
| `NEXT_PUBLIC_SUPABASE_URL` | Público | URL do projeto Supabase Cloud |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Público | Chave publishable/anon protegida por RLS |

Limites opcionais configuráveis **apenas no servidor** (com padrões seguros):
`AI_MAX_INPUT_CHARS=300`, `AI_MAX_OUTPUT_TOKENS=256`, `AI_RATE_PER_MINUTE=8`, `AI_RATE_PER_DAY=60`, `AI_TIMEOUT_MS=8000`, `AI_MAX_RETRIES=1`.

> A aplicação **não utiliza** `SUPABASE_SERVICE_ROLE_KEY`.

### Verificar ambiente e modelo Gemini

```bash
# Verifica presença das variáveis sem exibir valores
npm run check:env

# Valida disponibilidade do modelo e tokens reais sem exibir a chave
npm run check:gemini
```

## Banco de dados, migrations e seed (Supabase Cloud)

1. No painel do Supabase Cloud, habilite **Authentication → Sign In / Providers → Anonymous sign-ins**.
2. Aplique as 6 migrations em `supabase/migrations/` e o seed em `supabase/seed.sql`:

**Via Supabase CLI (sem Docker):**
```bash
npx supabase login
npx supabase link --project-ref <SEU_PROJECT_REF>
npx supabase db push --remote --include-seed
```

**Ou manualmente pelo SQL Editor do Supabase:** execute os arquivos de `supabase/migrations/` em ordem numérica e depois `supabase/seed.sql`.

Para regenerar `supabase/seed.sql` a partir da fonte única (`demo-catalog.ts`):
```bash
npm run db:seed:generate
```

## Execução

```bash
npm run dev
```

Acesse `http://localhost:3000`.

## Testes e validações

```bash
# Verificação de tipos, lint e build de produção
npm run typecheck
npm run lint
npm run build

# Testes unitários (66 testes: cache/isolamento, auth fast-path, busca híbrida,
# exigências/preferências/negações, ranking, namedMismatches e resiliência de IA)
npm test

# Avaliação real contra a Gemini API (requer GEMINI_API_KEY)
npm run eval:ai

# Testes de integração (RLS com dois usuários reais no Supabase Cloud)
RUN_INTEGRATION=1 npm run test:integration

# E2E da jornada completa em viewport mobile (requer app buildada + Supabase Cloud configurado)
npm run test:e2e
```

## Deploy na Vercel

1. Conecte o repositório GitHub na Vercel.
2. Em **Settings → Environment Variables** (Production e Preview), configure:
   - `GEMINI_API_KEY` (marcar como **Sensitive**)
   - `GEMINI_MODEL` (`gemini-3.5-flash-lite`)
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
3. No Supabase Cloud (**Authentication → URL Configuration**), adicione o domínio da Vercel em **Site URL** e **Redirect URLs**.
4. A região padrão está configurada em `vercel.json` como `gru1` (São Paulo).

> **Atenção às cotas da Gemini:** no Google AI Studio / Google Cloud, cotas são aplicadas **por projeto**, não apenas por chave de API. Acompanhe o uso e configure alertas de orçamento no console.

## Créditos das imagens

Fotos ilustrativas servidas via [Unsplash](https://unsplash.com) (`images.unsplash.com`, licença gratuita do Unsplash), com fallback visual em `SafeImage`.

---

*Quando alguém decide sair para comer, o que vem primeiro à cabeça: o que quer comer ou o tipo de experiência que quer viver?*
