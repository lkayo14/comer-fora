import type { Restaurant } from "@/modules/restaurants/domain/restaurant";
import type {
  Cuisine,
  Neighborhood,
  WhenOption,
} from "@/modules/restaurants/domain/vocabulary";
import {
  normalizeFilters,
  type SearchFilters,
  type SearchPreferences,
  type SearchRequirements,
} from "./search-filters";

export type CatalogNameIndexEntry = Pick<Restaurant, "id" | "slug" | "name">;

export type NameMatchTier = "exact" | "prefix" | "partial";

export interface RestaurantNameMatch {
  restaurant: CatalogNameIndexEntry;
  tier: NameMatchTier;
  matchedTerm: string;
  consumedTokens: string[];
}

export interface ConstraintModifiers {
  requirements: SearchRequirements;
  preferences: SearchPreferences;
  negatedRequirements: SearchRequirements;
  excludedCuisines: Cuisine[];
}

export type DeterministicResolution =
  | {
      kind: "resolved";
      source: "catalog" | "deterministic";
      filters: SearchFilters;
      matchedRestaurants: CatalogNameIndexEntry[];
      isAmbiguous: boolean;
      modifiers: ConstraintModifiers;
    }
  | {
      kind: "hybrid";
      deterministicFilters: SearchFilters;
      matchedRestaurants: CatalogNameIndexEntry[];
      isAmbiguous: boolean;
      modifiers: ConstraintModifiers;
      residualTokens: string[];
    }
  | {
      kind: "delegate_to_ai";
      modifiers: ConstraintModifiers;
      residualTokens: string[];
    };

/**
 * Normaliza texto para comparação determinística:
 * - remove acentos (NFD)
 * - lowercase
 * - converte pontuação e `&` em espaço
 * - colapsa espaços múltiplos
 */
export function normalizeSearchText(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function tokenizeSearchText(normalized: string): string[] {
  if (!normalized) return [];
  return normalized.split(" ").filter((token) => token.length > 0);
}

const NAME_CONNECTORS = new Set(["da", "de", "do", "das", "dos", "e"]);

const PURE_CATEGORY_TOKENS = new Set([
  "cafe",
  "cafeteria",
  "burger",
  "hamburguer",
  "hamburgueria",
  "pizzaria",
  "pizza",
  "bar",
  "brunch",
  "padaria",
  "padoca",
  "gelato",
  "sorveteria",
  "bistro",
  "cantina",
  "osteria",
  "izakaya",
  "omakase",
  "taqueria",
  "mediterraneo",
  "mediterranea",
  "cozinha",
  "restaurante",
]);

/**
 * Palavras genéricas de culinária, ambiente ou geografia que, isoladamente,
 * NÃO devem disparar correspondência parcial de nome de restaurante (evita
 * falsos positivos como "café" ou "pôr do sol" prendendo um restaurante específico).
 * Quando usadas em frase multi-token do nome (ex.: "Café Alpendre", "Forno Alto",
 * "Casa Manhã", "Mar Azul"), a frase multi-token continua casando normalmente.
 */
const GENERIC_SINGLE_NAME_TOKENS = new Set([
  ...PURE_CATEGORY_TOKENS,
  "casa",
  "mesa",
  "vila",
  "praca",
  "quintal",
  "terraco",
  "alto",
  "verde",
  "azul",
  "sol",
  "norte",
  "manha",
  "forno",
  "mar",
  "rosa",
]);

/**
 * Stopwords estritamente neutras em pt-BR usadas na análise de resíduo.
 * Qualquer palavra fora deste conjunto e fora dos termos reconhecidos
 * impede o atalho determinístico e encaminha a frase para a Gemini (anti-bypass).
 */
const NEUTRAL_DISCOVERY_STOPWORDS = new Set([
  "a",
  "ao",
  "aos",
  "as",
  "o",
  "os",
  "um",
  "uma",
  "uns",
  "umas",
  "de",
  "do",
  "da",
  "dos",
  "das",
  "em",
  "no",
  "na",
  "nos",
  "nas",
  "por",
  "para",
  "pra",
  "pro",
  "com",
  "e",
  "ou",
  "que",
  "quero",
  "queria",
  "gostaria",
  "procuro",
  "procurando",
  "busco",
  "buscar",
  "encontrar",
  "achar",
  "ver",
  "conhecer",
  "ir",
  "visitar",
  "me",
  "mostra",
  "mostre",
  "indica",
  "indique",
  "recomenda",
  "recomende",
  "restaurante",
  "restaurantes",
  "lugar",
  "lugares",
  "local",
  "locais",
  "estabelecimento",
  "estabelecimentos",
  "comida",
  "culinaria",
  "comer",
  "tenha",
  "tem",
  "ter",
  "aceite",
  "aceita",
  "aceitar",
  "seja",
  "ser",
  "algum",
  "alguma",
  "sao",
  "paulo",
  "sp",
  "reais",
  "real",
  "r",
  "por",
  "pessoa",
  "pessoas",
  "favor",
  "pfv",
  "oi",
  "ola",
  "aqui",
  "perto",
  "tipo",
  "opcao",
  "opcoes",
]);

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function stripNameConnectors(tokens: readonly string[]): string[] {
  return tokens.filter((token) => !NAME_CONNECTORS.has(token));
}

function hasPhraseBoundary(haystack: string, needle: string): boolean {
  if (!haystack || !needle) return false;
  const pattern = new RegExp(`(?:^|\\s)${escapeRegExp(needle)}(?:$|\\s)`);
  return pattern.test(haystack);
}

/**
 * Avalia correspondência determinística (exata > prefixo > parcial) entre o
 * nome de um estabelecimento e o termo `q` armazenado nos filtros.
 * Sem fuzzy/Levenshtein nesta fase.
 */
export function evaluateRestaurantNameMatch(
  restaurantName: string,
  query: string
): NameMatchTier | null {
  const normName = normalizeSearchText(restaurantName);
  const normQuery = normalizeSearchText(query);
  if (!normName || !normQuery) return null;

  const nameTokens = tokenizeSearchText(normName);
  const queryTokens = tokenizeSearchText(normQuery);
  const compactName = stripNameConnectors(nameTokens).join(" ");
  const compactQuery = stripNameConnectors(queryTokens).join(" ");

  if (!compactName || !compactQuery) return null;

  if (normName === normQuery || compactName === compactQuery) {
    return "exact";
  }

  if (normName.startsWith(normQuery) || compactName.startsWith(compactQuery)) {
    return "prefix";
  }

  if (
    compactQuery.length >= 3 &&
    (hasPhraseBoundary(compactName, compactQuery) || compactName.includes(compactQuery))
  ) {
    return "partial";
  }

  // Todos os tokens significativos de `q` presentes no nome (ex.: ordem invertida ou subconjunto)
  const coreQueryTokens = stripNameConnectors(queryTokens);
  const coreNameTokens = stripNameConnectors(nameTokens);
  if (
    coreQueryTokens.length > 0 &&
    coreQueryTokens.every((qt) =>
      coreNameTokens.some((nt) => nt === qt || (qt.length >= 4 && nt.startsWith(qt)))
    )
  ) {
    return "partial";
  }

  return null;
}

const TIER_RANK: Record<NameMatchTier, number> = {
  exact: 3,
  prefix: 2,
  partial: 1,
};

/**
 * Identifica correspondências de nomes reais do catálogo dentro de uma busca
 * (tanto busca direta pelo nome quanto frase combinada).
 * Nunca inventa estabelecimentos e nunca auto-seleciona quando há ambiguidade.
 */
export function matchRestaurantNamesInQuery(
  rawQuery: string,
  catalog: readonly CatalogNameIndexEntry[]
): {
  matches: RestaurantNameMatch[];
  isAmbiguous: boolean;
  queryTerm: string | null;
} {
  const normQuery = normalizeSearchText(rawQuery);
  if (!normQuery || catalog.length === 0) {
    return { matches: [], isAmbiguous: false, queryTerm: null };
  }

  const queryTokens = tokenizeSearchText(normQuery);
  const compactQueryTokens = stripNameConnectors(queryTokens);
  const compactQuery = compactQueryTokens.join(" ");

  const rawMatches: Array<RestaurantNameMatch & { matchedTokenCount: number }> = [];

  for (const restaurant of catalog) {
    const normName = normalizeSearchText(restaurant.name);
    const nameTokens = tokenizeSearchText(normName);
    const coreNameTokens = stripNameConnectors(nameTokens);
    const compactName = coreNameTokens.join(" ");
    if (!compactName) continue;

    // 1. Exato: nome completo (com ou sem conectores) aparece integralmente na busca
    if (
      normQuery === normName ||
      compactQuery === compactName ||
      hasPhraseBoundary(normQuery, normName) ||
      (coreNameTokens.length >= 2 && hasPhraseBoundary(compactQuery, compactName))
    ) {
      rawMatches.push({
        restaurant,
        tier: "exact",
        matchedTerm: restaurant.name,
        consumedTokens: nameTokens,
        matchedTokenCount: coreNameTokens.length,
      });
      continue;
    }

    // 2. Prefixo multi-token (>= 2 tokens iniciais do nome presentes contiguamente na busca)
    let bestPrefix: { phrase: string; tokens: string[] } | null = null;
    for (let len = coreNameTokens.length - 1; len >= 2; len -= 1) {
      const prefixTokens = coreNameTokens.slice(0, len);
      // Evitar prefixo composto apenas por palavras puras de categoria (ex.: "brunch cafe")
      if (prefixTokens.every((t) => PURE_CATEGORY_TOKENS.has(t))) {
        continue;
      }
      const phrase = prefixTokens.join(" ");
      if (hasPhraseBoundary(compactQuery, phrase)) {
        bestPrefix = { phrase, tokens: prefixTokens };
        break;
      }
    }

    if (bestPrefix) {
      rawMatches.push({
        restaurant,
        tier: "prefix",
        matchedTerm: bestPrefix.phrase,
        consumedTokens: bestPrefix.tokens,
        matchedTokenCount: bestPrefix.tokens.length,
      });
      continue;
    }

    // 3. Parcial multi-token (janela contígua de 2+ tokens do nome que não seja puramente categoria)
    let bestWindow: { phrase: string; tokens: string[] } | null = null;
    for (let start = 1; start < coreNameTokens.length; start += 1) {
      for (let len = coreNameTokens.length - start; len >= 2; len -= 1) {
        const windowTokens = coreNameTokens.slice(start, start + len);
        if (windowTokens.every((t) => PURE_CATEGORY_TOKENS.has(t))) {
          continue;
        }
        const phrase = windowTokens.join(" ");
        if (hasPhraseBoundary(compactQuery, phrase)) {
          bestWindow = { phrase, tokens: windowTokens };
          break;
        }
      }
      if (bestWindow) break;
    }

    if (bestWindow) {
      rawMatches.push({
        restaurant,
        tier: "partial",
        matchedTerm: bestWindow.phrase,
        consumedTokens: bestWindow.tokens,
        matchedTokenCount: bestWindow.tokens.length,
      });
      continue;
    }

    // 4. Token único distintivo (>= 3 chars, não genérico):
    //    - Se for o primeiro token do nome e o usuário digitou só esse prefixo -> tier "prefix"
    //    - Caso contrário -> tier "partial"
    const distinctiveTokens = coreNameTokens.filter(
      (token) => token.length >= 3 && !GENERIC_SINGLE_NAME_TOKENS.has(token)
    );

    let matchedSingle: { token: string; isFirst: boolean } | null = null;
    for (const qToken of compactQueryTokens) {
      if (qToken.length < 3 || GENERIC_SINGLE_NAME_TOKENS.has(qToken)) continue;
      for (const dToken of distinctiveTokens) {
        if (dToken === qToken || (qToken.length >= 4 && dToken.startsWith(qToken))) {
          matchedSingle = {
            token: qToken,
            isFirst: coreNameTokens[0] === dToken && compactQueryTokens.length === 1,
          };
          break;
        }
      }
      if (matchedSingle) break;
    }

    if (matchedSingle) {
      rawMatches.push({
        restaurant,
        tier: matchedSingle.isFirst ? "prefix" : "partial",
        matchedTerm: matchedSingle.token,
        consumedTokens: [matchedSingle.token],
        matchedTokenCount: 1,
      });
    }
  }

  if (rawMatches.length === 0) {
    return { matches: [], isAmbiguous: false, queryTerm: null };
  }

  // Se houver match exato ou prefixo multi-token, não poluir com matches parciais inferiores
  const hasExact = rawMatches.some((m) => m.tier === "exact");
  const hasMultiTokenPrefix = rawMatches.some(
    (m) => m.tier === "prefix" && m.matchedTokenCount >= 2
  );

  let winners = rawMatches;
  if (hasExact) {
    winners = rawMatches.filter((m) => m.tier === "exact");
  } else if (hasMultiTokenPrefix) {
    winners = rawMatches.filter(
      (m) => m.tier === "prefix" && m.matchedTokenCount >= 2
    );
  } else {
    // Se empatar apenas em token único (ex.: "brasa" em "Brasa Lenta" e "Chapa & Brasa Burger"),
    // manter TODOS os empatados para não auto-selecionar um único restaurante!
    const singleTokenSet = new Set(winners.map((w) => w.matchedTerm));
    if (singleTokenSet.size > 1) {
      const topTier = Math.max(...winners.map((w) => TIER_RANK[w.tier]));
      winners = winners.filter((w) => TIER_RANK[w.tier] === topTier);
    }
  }

  const isAmbiguous = winners.length > 1;
  const queryTerm = isAmbiguous
    ? winners[0]!.matchedTerm
    : winners[0]!.restaurant.name;

  return {
    matches: winners.map(({ restaurant, tier, matchedTerm, consumedTokens }) => ({
      restaurant,
      tier,
      matchedTerm,
      consumedTokens,
    })),
    isAmbiguous,
    queryTerm,
  };
}

interface PatternSpec<T> {
  value: T;
  patterns: RegExp[];
}

const CUISINE_SPECS: PatternSpec<Cuisine>[] = [
  {
    value: "burger",
    patterns: [/\bhamburguerias?\b/g, /\bhamburgueres?\b/g, /\bhamburguer\b/g, /\bburgers?\b/g, /\bsmash\b/g],
  },
  {
    value: "ice_cream",
    patterns: [/\bsorveterias?\b/g, /\bsorvetes?\b/g, /\bgelaterias?\b/g, /\bgelatos?\b/g],
  },
  {
    value: "italian",
    patterns: [/\bitalian[oa]s?\b/g, /\bmassas?\b/g, /\bcantinas?\b/g, /\bosterias?\b/g],
  },
  {
    value: "pizza",
    patterns: [/\bpizzarias?\b/g, /\bpizzas?\b/g],
  },
  {
    value: "japanese",
    patterns: [/\bjapones(?:a|as|es)?\b/g, /\bsushi\b/g, /\bomakase\b/g, /\bizakaya\b/g],
  },
  {
    value: "steakhouse",
    patterns: [/\bparrillas?\b/g, /\bchurrascarias?\b/g, /\bchurrascos?\b/g, /\bcarnes?\b/g, /\bsteakhouses?\b/g],
  },
  {
    value: "cafe",
    patterns: [/\bcafeterias?\b/g, /\bcafes?\b/g],
  },
  {
    value: "brunch",
    patterns: [/\bbrunchs?\b/g],
  },
  {
    value: "bakery",
    patterns: [/\bpadarias?\b/g, /\bpadocas?\b/g],
  },
  {
    value: "bar",
    patterns: [/\bbar(?:es)?\b/g, /\bbotecos?\b/g, /\bpetiscos?\b/g, /\bchopes?\b/g],
  },
  {
    value: "mexican",
    patterns: [/\bmexican[oa]s?\b/g, /\btacos?\b/g, /\btaquerias?\b/g],
  },
  {
    value: "brazilian",
    patterns: [/\bbrasileir[oa]s?\b/g, /\bnordestin[oa]s?\b/g],
  },
  {
    value: "contemporary",
    patterns: [/\bcontemporane[oa]s?\b/g],
  },
  {
    value: "french",
    patterns: [/\bfrances(?:a|as|es)?\b/g, /\bbistros?\b/g],
  },
  {
    value: "vegetarian",
    patterns: [/\bvegetarian[oa]s?\b/g, /\bvegan[oa]s?\b/g],
  },
  {
    value: "mediterranean",
    patterns: [/\bmediterrane[oa]s?\b/g],
  },
];

const NEIGHBORHOOD_SPECS: PatternSpec<Neighborhood>[] = [
  { value: "Pinheiros", patterns: [/\bpinheiros\b/g] },
  { value: "Vila Madalena", patterns: [/\bvila madalena\b/g, /\bvilamadalena\b/g] },
  { value: "Jardins", patterns: [/\bjardins\b/g, /\bjardim paulista\b/g] },
  { value: "Moema", patterns: [/\bmoema\b/g] },
  { value: "Itaim Bibi", patterns: [/\bitaim bibi\b/g, /\bitaim\b/g] },
  { value: "Vila Mariana", patterns: [/\bvila mariana\b/g] },
];

const NEGATION_CUISINE_PREFIX =
  "(?:nao quero|nao curto|nao gosto de|sem|exceto|menos|evitar|evite|fora|dispenso)\\s+(?:comer\\s+)?(?:comida\\s+|restaurantes?\\s+|culinaria\\s+|de\\s+|um\\s+|uma\\s+)?";

const BENEFIT_TERM =
  "(?:descontos?|beneficios?|promocoes|promocao|cupons|cupom|vantagens|vantagem)";
const RESERVATION_TERM =
  "(?:reservas?|reservar|garantir mesa|mesa reservada)";
const FAMILY_TERM =
  "(?:para familias?|espaco kids|parquinho)";

function buildConstraintRegexes(term: string) {
  return {
    negated: new RegExp(
      `\\b(?:nao precis[ao](?:r)?|sem precisar|nao exige|nao exig[eo]|nao quero|sem|dispenso)\\s+(?:ter\\s+|de\\s+|ser\\s+|aceitar\\s+|algum\\s+|alguma\\s+|nenhum\\s+|nenhuma\\s+|um\\s+|uma\\s+)?${term}\\b`,
      "g"
    ),
    preferredPrefix: new RegExp(
      `\\b(?:de preferencia|preferencialmente|idealmente|se tiver|se houver|se possivel|seria bom(?:\\s+ter)?|bom se tiver|caso tenha)\\s+(?:com\\s+|que tenha\\s+|que aceite\\s+|ter\\s+|de\\s+|ser\\s+|algum\\s+|alguma\\s+|um\\s+|uma\\s+)?${term}\\b`,
      "g"
    ),
    preferredPostfix: new RegExp(
      `\\b(?:com\\s+)?${term}\\s+(?:de preferencia|se possivel|opcional)\\b`,
      "g"
    ),
    required: new RegExp(
      `\\b(?:precis[ao]|tem que|obrigatori[oa]|exijo|so se tiver|apenas com|somente com|com|que tenha|que aceite)\\s+(?:ter\\s+|de\\s+|ser\\s+|aceitar\\s+|algum\\s+|alguma\\s+|um\\s+|uma\\s+)?${term}\\b`,
      "g"
    ),
  };
}

const BENEFIT_REGEXES = buildConstraintRegexes(BENEFIT_TERM);
const RESERVATION_REGEXES = buildConstraintRegexes(RESERVATION_TERM);
const FAMILY_REGEXES = buildConstraintRegexes(FAMILY_TERM);

function consumeMatches(
  text: string,
  regex: RegExp
): { matched: boolean; remaining: string } {
  regex.lastIndex = 0;
  let matched = false;
  const remaining = text.replace(regex, () => {
    matched = true;
    return " ";
  });
  return { matched, remaining };
}

function extractSingleConstraint(
  text: string,
  regexes: ReturnType<typeof buildConstraintRegexes>
): {
  required: boolean;
  preferred: boolean;
  negated: boolean;
  remaining: string;
} {
  let remaining = text;

  const neg = consumeMatches(remaining, regexes.negated);
  if (neg.matched) {
    return {
      required: false,
      preferred: false,
      negated: true,
      remaining: neg.remaining,
    };
  }

  const prefA = consumeMatches(remaining, regexes.preferredPrefix);
  remaining = prefA.remaining;
  const prefB = consumeMatches(remaining, regexes.preferredPostfix);
  remaining = prefB.remaining;
  if (prefA.matched || prefB.matched) {
    return {
      required: false,
      preferred: true,
      negated: false,
      remaining,
    };
  }

  const req = consumeMatches(remaining, regexes.required);
  if (req.matched) {
    return {
      required: true,
      preferred: false,
      negated: false,
      remaining: req.remaining,
    };
  }

  return {
    required: false,
    preferred: false,
    negated: false,
    remaining,
  };
}

/**
 * Extrai determinísticamente exigências obrigatórias, preferências desejáveis,
 * negações explícitas de requisitos e exclusões de culinária.
 */
export function extractConstraintModifiers(rawQuery: string): {
  modifiers: ConstraintModifiers;
  remainingText: string;
} {
  let remaining = normalizeSearchText(rawQuery);
  const excludedCuisines: Cuisine[] = [];

  // 1. Culinárias negadas (ex.: "não quero comida japonesa", "sem japonês", "exceto italiana")
  for (const spec of CUISINE_SPECS) {
    for (const pattern of spec.patterns) {
      const inner = pattern.source.replace(/^\\b|\\b$/g, "");
      const negRegex = new RegExp(
        `\\b${NEGATION_CUISINE_PREFIX}(?:${inner})\\b`,
        "g"
      );
      const res = consumeMatches(remaining, negRegex);
      if (res.matched) {
        remaining = res.remaining;
        if (!excludedCuisines.includes(spec.value)) {
          excludedCuisines.push(spec.value);
        }
      }
    }
  }

  // Também capturar segundo item ligado por "nem" após culinária negada (ex.: "não quero comida japonesa nem italiana")
  if (excludedCuisines.length > 0) {
    for (const spec of CUISINE_SPECS) {
      for (const pattern of spec.patterns) {
        const inner = pattern.source.replace(/^\\b|\\b$/g, "");
        const nemRegex = new RegExp(
          `\\bnem\\s+(?:comida\\s+|culinaria\\s+)?(?:${inner})\\b`,
          "g"
        );
        const res = consumeMatches(remaining, nemRegex);
        if (res.matched) {
          remaining = res.remaining;
          if (!excludedCuisines.includes(spec.value)) {
            excludedCuisines.push(spec.value);
          }
        }
      }
    }
  }

  // 2. Exigências vs. preferências vs. negações de benefício, reserva e família
  const benefitState = extractSingleConstraint(remaining, BENEFIT_REGEXES);
  remaining = benefitState.remaining;

  const reservationState = extractSingleConstraint(remaining, RESERVATION_REGEXES);
  remaining = reservationState.remaining;

  const familyState = extractSingleConstraint(remaining, FAMILY_REGEXES);
  remaining = familyState.remaining;

  return {
    modifiers: {
      requirements: {
        benefit: benefitState.required,
        reservation: reservationState.required,
        familyFriendly: familyState.required,
      },
      preferences: {
        benefit: benefitState.preferred,
        reservation: reservationState.preferred,
        familyFriendly: familyState.preferred,
      },
      negatedRequirements: {
        benefit: benefitState.negated,
        reservation: reservationState.negated,
        familyFriendly: familyState.negated,
      },
      excludedCuisines,
    },
    remainingText: remaining.replace(/\s+/g, " ").trim(),
  };
}

/**
 * Mescla filtros da IA/fallback com sinais determinísticos (nome, culinária,
 * bairro) e garante respeito estrito a exigências, preferências e negações.
 */
export function mergeDeterministicAndContextualFilters(params: {
  deterministic: SearchFilters | null;
  contextual: SearchFilters | null;
  modifiers: ConstraintModifiers;
}): SearchFilters {
  const det = params.deterministic;
  const ctx = params.contextual;
  const mod = params.modifiers;

  const excludedCuisines = Array.from(
    new Set([
      ...(det?.excludedCuisines ?? []),
      ...(ctx?.excludedCuisines ?? []),
      ...mod.excludedCuisines,
    ])
  );
  const excludedSet = new Set<Cuisine>(excludedCuisines);

  const mergedCuisines = Array.from(
    new Set([...(det?.cuisines ?? []), ...(ctx?.cuisines ?? [])])
  ).filter((cuisine) => !excludedSet.has(cuisine));

  const mergedNeighborhoods = Array.from(
    new Set([...(det?.neighborhoods ?? []), ...(ctx?.neighborhoods ?? [])])
  );

  // Regras determinísticas para exigência vs. preferência vs. negação:
  // 1) Negação explícita ("não precisa ter benefício") bloqueia requirement e preference.
  // 2) Preferência explícita ("de preferência com desconto") mantém requirement=false e preference=true,
  //    mesmo que o modelo tenha marcado needBenefit=true.
  // 3) Caso contrário, combina requirement do determinístico ou do modelo.
  const resolveTriState = (
    key: keyof SearchRequirements
  ): { required: boolean; preferred: boolean } => {
    if (mod.negatedRequirements[key]) {
      return { required: false, preferred: false };
    }
    if (mod.preferences[key] && !mod.requirements[key]) {
      return { required: false, preferred: true };
    }
    const required = Boolean(
      mod.requirements[key] || det?.requirements[key] || ctx?.requirements[key]
    );
    const preferred = required
      ? false
      : Boolean(
          mod.preferences[key] || det?.preferences[key] || ctx?.preferences[key]
        );
    return { required, preferred };
  };

  const benefit = resolveTriState("benefit");
  const reservation = resolveTriState("reservation");
  const familyFriendly = resolveTriState("familyFriendly");

  return normalizeFilters({
    // Nome sempre controlado pela aplicação (nunca vem da IA)
    q: det?.q ?? null,
    occasion: ctx?.occasion ?? det?.occasion ?? null,
    ambience: Array.from(
      new Set([...(ctx?.ambience ?? []), ...(det?.ambience ?? [])])
    ),
    cuisines: mergedCuisines,
    excludedCuisines,
    neighborhoods: mergedNeighborhoods,
    partySize: ctx?.partySize ?? det?.partySize ?? null,
    when: ctx?.when ?? det?.when ?? null,
    budgetMaxPerPerson: det?.budgetMaxPerPerson ?? ctx?.budgetMaxPerPerson ?? null,
    priceLevelMax: ctx?.priceLevelMax ?? det?.priceLevelMax ?? null,
    requirements: {
      benefit: benefit.required,
      reservation: reservation.required,
      familyFriendly: familyFriendly.required,
    },
    preferences: {
      benefit: benefit.preferred,
      reservation: reservation.preferred,
      familyFriendly: familyFriendly.preferred,
    },
  });
}

/**
 * Pipeline determinístico-primeiro (Etapa 2):
 * 1. Normaliza e extrai modificadores (exigência vs. preferência vs. negação).
 * 2. Busca correspondência exata/prefixo/parcial no catálogo real (sem fuzzy).
 * 3. Extrai culinária, bairro, orçamento, quantidade de pessoas e período conhecidos.
 * 4. Analisa tokens residuais desconhecidos:
 *    - Se resíduo === 0 e há sinal determinístico → resolve SEM chamar Gemini!
 *    - Se resíduo > 0 e há sinal de catálogo/categoria → "hybrid" (chama Gemini e mescla).
 *    - Caso contrário → "delegate_to_ai" (fluxo padrão da Gemini com modificadores).
 */
export function resolveDeterministicSearch(
  rawQuery: string,
  catalog: readonly CatalogNameIndexEntry[]
): DeterministicResolution {
  // 1. Extrair modificadores primeiro para proteger culinárias negadas e preferências
  const { modifiers, remainingText: afterModifiers } =
    extractConstraintModifiers(rawQuery);

  // 2. Identificar correspondências de nomes reais do catálogo no texto restante
  const nameResolution = matchRestaurantNamesInQuery(afterModifiers, catalog);

  let workingText = afterModifiers;

  // Consumir os tokens que pertencem ao nome do restaurante reconhecido
  if (nameResolution.matches.length > 0) {
    for (const match of nameResolution.matches) {
      const exactNorm = normalizeSearchText(match.restaurant.name);
      if (hasPhraseBoundary(workingText, exactNorm)) {
        workingText = workingText.replace(
          new RegExp(`(?:^|\\s)${escapeRegExp(exactNorm)}(?=$|\\s)`, "g"),
          " "
        );
      } else {
        for (const token of match.consumedTokens) {
          workingText = workingText.replace(
            new RegExp(`(?:^|\\s)${escapeRegExp(token)}(?=$|\\s)`, "g"),
            " "
          );
        }
      }
    }
    workingText = workingText.replace(/\s+/g, " ").trim();
  }

  // 3. Culinárias positivas no texto restante (nunca duplicar nem contradizer culinárias negadas)
  const excludedSet = new Set<Cuisine>(modifiers.excludedCuisines);
  const cuisines: Cuisine[] = [];
  for (const spec of CUISINE_SPECS) {
    if (excludedSet.has(spec.value)) continue;
    for (const pattern of spec.patterns) {
      const res = consumeMatches(workingText, pattern);
      if (res.matched) {
        workingText = res.remaining;
        if (!cuisines.includes(spec.value)) {
          cuisines.push(spec.value);
        }
      }
    }
  }

  // 4. Bairros conhecidos
  const neighborhoods: Neighborhood[] = [];
  for (const spec of NEIGHBORHOOD_SPECS) {
    for (const pattern of spec.patterns) {
      const res = consumeMatches(workingText, pattern);
      if (res.matched) {
        workingText = res.remaining;
        if (!neighborhoods.includes(spec.value)) {
          neighborhoods.push(spec.value);
        }
      }
    }
  }

  // 5. Orçamento explícito (ex.: "até R$ 150", "até 120 reais")
  let budgetMaxPerPerson: number | null = null;
  const budgetRegex = /\b(?:ate|maximo|orcamento(?:\s+de)?)\s*(?:r\s*)?(\d{2,4})(?:\s*reais)?\b/;
  const budgetMatch = workingText.match(budgetRegex);
  if (budgetMatch?.[1]) {
    const parsed = Number(budgetMatch[1]);
    if (parsed >= 10 && parsed <= 1000) {
      budgetMaxPerPerson = parsed;
      workingText = workingText.replace(budgetRegex, " ");
    }
  }

  // 6. Quantidade explícita de pessoas (ex.: "2 pessoas", "para 4 pessoas")
  let partySize: number | null = null;
  const partyRegex = /\b(\d{1,2})\s*pessoas?\b/;
  const partyMatch = workingText.match(partyRegex);
  if (partyMatch?.[1]) {
    const parsed = Number(partyMatch[1]);
    if (parsed >= 1 && parsed <= 20) {
      partySize = parsed;
      workingText = workingText.replace(partyRegex, " ");
    }
  }

  // 7. Período simples ("hoje", "hoje à noite", "amanhã", "fim de semana")
  let when: WhenOption | null = null;
  const whenSpecs: Array<{ value: WhenOption; regex: RegExp }> = [
    { value: "tonight", regex: /\b(?:hoje a noite|esta noite)\b/g },
    { value: "today", regex: /\bhoje\b/g },
    { value: "tomorrow", regex: /\bamanha\b/g },
    { value: "weekend", regex: /\b(?:fim de semana|sabado|domingo)\b/g },
  ];
  for (const spec of whenSpecs) {
    const res = consumeMatches(workingText, spec.regex);
    if (res.matched) {
      when = spec.value;
      workingText = res.remaining;
      break;
    }
  }

  // 8. Análise de tokens residuais desconhecidos (guarda anti-bypass!)
  const residualTokens = tokenizeSearchText(
    workingText.replace(/\s+/g, " ").trim()
  ).filter((token) => !NEUTRAL_DISCOVERY_STOPWORDS.has(token));

  const hasNameMatch = nameResolution.matches.length > 0;
  const hasCategoryOrLocationSignal =
    cuisines.length > 0 ||
    modifiers.excludedCuisines.length > 0 ||
    neighborhoods.length > 0 ||
    budgetMaxPerPerson !== null;
  const hasConstraintSignal =
    modifiers.requirements.benefit ||
    modifiers.requirements.reservation ||
    modifiers.requirements.familyFriendly ||
    modifiers.preferences.benefit ||
    modifiers.preferences.reservation ||
    modifiers.preferences.familyFriendly;

  const deterministicFilters = normalizeFilters({
    q: nameResolution.queryTerm,
    cuisines,
    excludedCuisines: modifiers.excludedCuisines,
    neighborhoods,
    budgetMaxPerPerson,
    partySize,
    when,
    requirements: modifiers.requirements,
    preferences: modifiers.preferences,
  });

  // Caso 1 e Caso 2: ZERO tokens residuais desconhecidos + sinal determinístico claro
  // → resolve 100% deterministicamente com 0 chamadas Gemini e 0 consumo de cota!
  if (residualTokens.length === 0) {
    if (hasNameMatch) {
      return {
        kind: "resolved",
        source: "catalog",
        filters: deterministicFilters,
        matchedRestaurants: nameResolution.matches.map((m) => m.restaurant),
        isAmbiguous: nameResolution.isAmbiguous,
        modifiers,
      };
    }

    if (hasCategoryOrLocationSignal || hasConstraintSignal) {
      return {
        kind: "resolved",
        source: "deterministic",
        filters: deterministicFilters,
        matchedRestaurants: [],
        isAmbiguous: false,
        modifiers,
      };
    }
  }

  // Caso 3: Busca combinada (nome de estabelecimento ou categoria/bairro/exclusão + contexto residual)
  // → chama Gemini para o contexto e mescla preservando os sinais determinísticos (e rejeita se Gemini disser unsupported)
  if (hasNameMatch || hasCategoryOrLocationSignal) {
    return {
      kind: "hybrid",
      deterministicFilters,
      matchedRestaurants: nameResolution.matches.map((m) => m.restaurant),
      isAmbiguous: nameResolution.isAmbiguous,
      modifiers,
      residualTokens,
    };
  }

  // Caso 4: Contextual pura, ambígua ou fora de escopo → fluxo padrão da Gemini
  return {
    kind: "delegate_to_ai",
    modifiers,
    residualTokens,
  };
}
