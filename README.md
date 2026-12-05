# Comer Fora — Descubra seu rolê

> **Aviso importante:** Este é um **protótipo independente para avaliação técnica**. Não é uma aplicação oficial do iFood e não possui integração com sistemas internos do iFood. Todos os estabelecimentos, preços, benefícios e disponibilidades são fictícios e demonstrativos.

## Proposta de valor

> *"Encontre lugares que combinam com o momento que você quer viver, e não apenas com o que você quer comer."*

Aplicação web full-stack construída em **Next.js 16 (App Router) + TypeScript strict + Tailwind CSS v4 + Google Gemini (`@google/genai`) + Supabase Cloud (PostgreSQL + Auth anônima + RLS)**, organizada como monólito modular com princípios de Clean Architecture.

## Funcionalidades do MVP

- **Home editorial:** busca por linguagem natural, exemplos clicáveis, **7 Moods × 4 Experiências** (navegação determinística sem IA) e seleção de experiências demonstrativas.
- **Interpretação resiliente com Gemini:** converte texto livre (até 300 chars) em filtros estruturados com contrato de 3 estados (`supported`, `unsupported`, `needs_clarification`), sem texto livre do modelo, sem histórico de conversa, com cache por hash, bloqueio de duplicatas, retry limitado a 8 s, circuit breaker, fallback em 3 níveis (`ai` → `fallback` → `manual`) e observabilidade de tokens/latência.
- **Explorar:** chips editáveis (*"Entendemos assim"*), ordenação, painel de filtros (tudo via URL, sem chamar IA), ranking determinístico com motivos baseados no catálogo e sugestões de relaxamento quando há 0 resultados.
- **Detalhes do estabelecimento:** galeria responsiva com fallback de imagem, informações demonstrativas, ocasiões, tags de ambiente, favoritar, interesse em benefício demonstrativo e intenção demonstrativa de reserva.
- **Favoritos:** lista persistida no Supabase Cloud com isolamento via RLS.

## Requisitos de ambiente

- **Node.js 24 LTS** (fixado em `.nvmrc` e `package.json → engines.node: "24.x"`).
- Projeto **Supabase Cloud** (região São Paulo `sa-east-1` recomendada) com **Anonymous sign-ins** habilitado.
- Chave da **Google Gemini API** (Google AI Studio).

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

# Testes unitários (domínio, filtros, catálogo e os 18 cenários obrigatórios de IA)
npm test

# Avaliação real contra a Gemini API (requer GEMINI_API_KEY)
npm run eval:ai

# Testes de integração (RLS com dois usuários reais no Supabase Cloud)
RUN_INTEGRATION=1 npm run test:integration

# E2E da jornada completa em viewport mobile (requer app buildada + Supabase Cloud configurado)
npm run test:e2e
```

## Deploy na Vercel

1. Conecte o repositório GitHub privado (`https://github.com/lkayo14/comer-fora.git`) na Vercel.
2. Em **Settings → Environment Variables** (Production e Preview), configure:
   - `GEMINI_API_KEY` (marcar como **Sensitive**)
   - `GEMINI_MODEL` (`gemini-3.5-flash-lite`)
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
3. No Supabase Cloud (**Authentication → URL Configuration**), adicione o domínio da Vercel em **Site URL** e **Redirect URLs**.
4. A região padrão está configurada em `vercel.json` como `gru1` (São Paulo) para baixa latência até o Supabase `sa-east-1`.

> **Atenção às cotas da Gemini:** no Google AI Studio / Google Cloud, cotas são aplicadas **por projeto**, não apenas por chave de API. Acompanhe o uso e configure alertas de orçamento no console.

## Documentação adicional

- [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md) — arquitetura, camadas, fluxos, segurança e decisões técnicas.
- [docs/CASE_PROCESS.md](./docs/CASE_PROCESS.md) — contexto, hipótese, resiliência da IA, prompts reais, limitações e roteiro de demonstração.
- [docs/METRICS.md](./docs/METRICS.md) — definições e consultas SQL do funil de produto e da observabilidade de IA.

## Créditos das imagens

Fotos ilustrativas servidas via [Unsplash](https://unsplash.com) (`images.unsplash.com`, licença gratuita do Unsplash), com fallback visual em `SafeImage`.
