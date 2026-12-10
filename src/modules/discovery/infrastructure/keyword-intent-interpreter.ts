import type {
  AmbienceTag,
  Cuisine,
  Neighborhood,
  Occasion,
  WhenOption,
} from "@/modules/restaurants/domain/vocabulary";
import {
  normalizeFilters,
  type SearchFilters,
} from "../domain/search-filters";
import { extractConstraintModifiers } from "../domain/deterministic-resolver";
import type { InterpretIntentResult } from "../domain/interpretation";

function normalizeText(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

const OCCASION_PATTERNS: Array<{ occasion: Occasion; patterns: RegExp[] }> = [
  {
    occasion: "date",
    patterns: [
      /\bdate\b/,
      /\bromantic[oa]\b/,
      /\besposa\b/,
      /\bmarido\b/,
      /\bnamorad[oa]\b/,
      /\ba dois\b/,
      /\bcasal\b/,
      /\bencontro\b/,
    ],
  },
  {
    occasion: "family",
    patterns: [
      /\bfamilia\b/,
      /\bfilh[oa]s?\b/,
      /\bcriancas?\b/,
      /\bkids\b/,
      /\bpais\b/,
      /\bdomingo em familia\b/,
    ],
  },
  {
    occasion: "friends",
    patterns: [
      /\bamigos?\b/,
      /\bgalera\b/,
      /\bturma\b/,
      /\bpessoal\b/,
      /\bhappy hour\b/,
    ],
  },
  {
    occasion: "coffee",
    patterns: [/\bcafe\b/, /\bcafeteria\b/, /\bbrunch\b/, /\bpadaria\b/, /\bconversar\b/],
  },
  {
    occasion: "celebration",
    patterns: [/\bcomemorar\b/, /\baniversario\b/, /\bdata especial\b/, /\bcelebrar\b/, /\bbrinde\b/],
  },
  {
    occasion: "night_out",
    patterns: [/\bcurtir a noite\b/, /\bdrinques?\b/, /\bdrinks?\b/, /\bbar\b/, /\brooftop\b/, /\bmusica ao vivo\b/],
  },
  {
    occasion: "new_experiences",
    patterns: [/\bdiferente\b/, /\bexperiencia nova\b/, /\bexperiencias novas\b/, /\btematic[oa]\b/, /\bomakase\b/],
  },
];

const AMBIENCE_PATTERNS: Array<{ tag: AmbienceTag; patterns: RegExp[] }> = [
  { tag: "romantic", patterns: [/\bromantic[oa]\b/, /\bvelas\b/, /\bmeia.?luz\b/] },
  { tag: "intimate", patterns: [/\bintimista\b/, /\breservado\b/] },
  { tag: "quiet", patterns: [/\btranquil[oa]\b/, /\bcalm[oa]\b/, /\bsilencios[oa]\b/, /\bconversar\b/] },
  { tag: "lively", patterns: [/\banimad[oa]\b/, /\bagitad[oa]\b/, /\bvibrante\b/, /\bhappy hour\b/] },
  { tag: "cozy", patterns: [/\bacolhedor\b/, /\baconchegante\b/] },
  { tag: "outdoor", patterns: [/\bao ar livre\b/, /\bvaranda\b/, /\bquintal\b/, /\bjardim\b/] },
  { tag: "rooftop", patterns: [/\brooftop\b/, /\bcobertura\b/, /\bterraco\b/] },
  { tag: "live_music", patterns: [/\bmusica ao vivo\b/, /\bsamba\b/, /\bjazz\b/] },
  { tag: "sophisticated", patterns: [/\bsofisticad[oa]\b/, /\belegante\b/, /\balta gastronomia\b/, /\bdegustacao\b/] },
  { tag: "group_friendly", patterns: [/\bgrupo\b/, /\bmesa grande\b/, /\bturma\b/] },
  { tag: "kids_space", patterns: [/\bespaco kids\b/, /\bparquinho\b/] },
  { tag: "themed", patterns: [/\btematic[oa]\b/] },
  { tag: "scenic_view", patterns: [/\bvista\b/, /\bpor do sol\b/] },
];

const CUISINE_PATTERNS: Array<{ cuisine: Cuisine; patterns: RegExp[] }> = [
  { cuisine: "burger", patterns: [/\bhamburguer\w*\b/, /\bburger\b/, /\bsmash\b/] },
  { cuisine: "ice_cream", patterns: [/\bsorvet\w*\b/, /\bgelat\w*\b/, /\bdoce\w*\b/] },
  { cuisine: "italian", patterns: [/\bitalian[oa]\b/, /\bmassa\w*\b/, /\bcantina\b/, /\bosteria\b/] },
  { cuisine: "pizza", patterns: [/\bpizz\w*\b/] },
  { cuisine: "japanese", patterns: [/\bjapones\w*\b/, /\bsushi\b/, /\bomakase\b/, /\bizakaya\b/] },
  { cuisine: "steakhouse", patterns: [/\bparrilla\b/, /\bchurrasc\w*\b/, /\bcarne\w*\b/] },
  { cuisine: "cafe", patterns: [/\bcafe\b/, /\bcafeteria\b/] },
  { cuisine: "brunch", patterns: [/\bbrunch\b/] },
  { cuisine: "bakery", patterns: [/\bpadaria\b/, /\bpadoca\b/] },
  { cuisine: "bar", patterns: [/\bbar\b/, /\bboteco\b/, /\bpetisco\w*\b/, /\bchope\b/] },
  { cuisine: "mexican", patterns: [/\bmexican[oa]\b/, /\btaco\w*\b/, /\btaqueria\b/] },
  { cuisine: "brazilian", patterns: [/\bbrasileir[oa]\b/, /\bnordestin[oa]\b/] },
  { cuisine: "french", patterns: [/\bfrances\w*\b/, /\bbistro\b/] },
  { cuisine: "vegetarian", patterns: [/\bvegetarian[oa]\b/, /\bvegano\b/, /\bsaudavel\b/] },
  { cuisine: "mediterranean", patterns: [/\bmediterrane[oa]\b/] },
];

const NEIGHBORHOOD_PATTERNS: Array<{ neighborhood: Neighborhood; pattern: RegExp }> = [
  { neighborhood: "Pinheiros", pattern: /\bpinheiros\b/ },
  { neighborhood: "Vila Madalena", pattern: /\bvila madalena\b|\bvilamadalena\b/ },
  { neighborhood: "Jardins", pattern: /\bjardins\b|\bjardim paulista\b/ },
  { neighborhood: "Moema", pattern: /\bmoema\b/ },
  { neighborhood: "Itaim Bibi", pattern: /\bitaim\b|\bitaim bibi\b/ },
  { neighborhood: "Vila Mariana", pattern: /\bvila mariana\b/ },
];

/**
 * Nível 2 de fallback: interpretador determinístico em pt-BR.
 * Nunca finge ser IA e só retorna "fallback" quando encontra sinal confiável
 * (ocasião, culinária ou ambiente); caso contrário, encaminha para o Nível 3 ("manual").
 */
export class KeywordIntentInterpreter {
  interpret(query: string): InterpretIntentResult {
    const { modifiers, remainingText } = extractConstraintModifiers(query);
    const normalized = normalizeText(query);
    const normalizedRemaining = normalizeText(remainingText);

    let occasion: Occasion | null = null;
    for (const entry of OCCASION_PATTERNS) {
      if (entry.patterns.some((p) => p.test(normalized))) {
        occasion = entry.occasion;
        break;
      }
    }

    const ambience: AmbienceTag[] = [];
    for (const entry of AMBIENCE_PATTERNS) {
      if (entry.patterns.some((p) => p.test(normalized))) {
        ambience.push(entry.tag);
      }
    }

    const excludedSet = new Set(modifiers.excludedCuisines);
    const cuisines: Cuisine[] = [];
    for (const entry of CUISINE_PATTERNS) {
      if (excludedSet.has(entry.cuisine)) continue;
      if (entry.patterns.some((p) => p.test(normalizedRemaining))) {
        cuisines.push(entry.cuisine);
      }
    }

    const neighborhoods: Neighborhood[] = [];
    for (const entry of NEIGHBORHOOD_PATTERNS) {
      if (entry.pattern.test(normalized)) {
        neighborhoods.push(entry.neighborhood);
      }
    }

    let when: WhenOption | null = null;
    if (/\bhoje a noite\b|\besta noite\b/.test(normalized)) {
      when = "tonight";
    } else if (/\bhoje\b/.test(normalized)) {
      when = "today";
    } else if (/\bamanha\b/.test(normalized)) {
      when = "tomorrow";
    } else if (/\bfim de semana\b|\bsabado\b|\bdomingo\b/.test(normalized)) {
      when = "weekend";
    }

    let budgetMaxPerPerson: number | null = null;
    const budgetMatch = normalized.match(/(?:ate|maximo|orcamento(?: de)?|por)\s*(?:r\$\s*)?(\d{2,4})\b/);
    if (budgetMatch?.[1]) {
      const parsed = Number(budgetMatch[1]);
      if (parsed >= 10 && parsed <= 1000) {
        budgetMaxPerPerson = parsed;
      }
    }

    let partySize: number | null = null;
    const partyMatch = normalized.match(/\b(\d{1,2})\s*pessoas?\b/);
    if (partyMatch?.[1]) {
      const parsed = Number(partyMatch[1]);
      if (parsed >= 1 && parsed <= 20) {
        partySize = parsed;
      }
    } else if (/\besposa\b|\bmarido\b|\bnamorad[oa]\b|\ba dois\b|\bcasal\b/.test(normalized)) {
      partySize = 2;
    }

    const benefit = modifiers.negatedRequirements.benefit
      ? false
      : modifiers.preferences.benefit
        ? false
        : modifiers.requirements.benefit ||
          /\bdesconto\b|\bbeneficio\b|\bpromocao\b|\bvantagem\b|\bcupom\b/.test(
            normalizedRemaining
          );
    const reservation = modifiers.negatedRequirements.reservation
      ? false
      : modifiers.preferences.reservation
        ? false
        : modifiers.requirements.reservation ||
          /\breserva\b|\breservar\b|\bgarantir mesa\b/.test(normalizedRemaining);
    const familyFriendly = modifiers.negatedRequirements.familyFriendly
      ? false
      : modifiers.preferences.familyFriendly
        ? false
        : modifiers.requirements.familyFriendly ||
          /\bfilh[oa]s?\b|\bcriancas?\b|\bkids\b|\bfamilia\b/.test(
            normalizedRemaining
          );

    const hasReliableSignal =
      occasion !== null ||
      cuisines.length > 0 ||
      ambience.length > 0 ||
      modifiers.excludedCuisines.length > 0;

    if (!hasReliableSignal) {
      return {
        status: "manual_selection",
        source: "manual",
        filters: null,
        clarifyHint: null,
        notice: "ai_unavailable_manual",
      };
    }

    const filters: SearchFilters = normalizeFilters({
      occasion,
      ambience: ambience.slice(0, 4),
      cuisines: cuisines.slice(0, 3),
      excludedCuisines: modifiers.excludedCuisines.slice(0, 3),
      neighborhoods: neighborhoods.slice(0, 3),
      partySize,
      when,
      budgetMaxPerPerson,
      priceLevelMax: null,
      requirements: {
        benefit,
        reservation,
        familyFriendly,
      },
      preferences: modifiers.preferences,
    });

    return {
      status: "supported",
      source: "fallback",
      filters,
      clarifyHint: null,
      notice: "ai_fallback_simplified",
    };
  }
}
