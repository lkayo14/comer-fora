import { z } from "zod";
import {
  AMBIENCE_TAGS,
  CUISINES,
  NEIGHBORHOODS,
  OCCASIONS,
  WHEN_OPTIONS,
  type AmbienceTag,
  type Cuisine,
  type Neighborhood,
  type Occasion,
  type PriceLevel,
  type WhenOption,
} from "@/modules/restaurants/domain/vocabulary";

export const MAX_NAME_QUERY_CHARS = 100;

export interface SearchRequirements {
  benefit: boolean;
  reservation: boolean;
  familyFriendly: boolean;
}

export interface SearchPreferences {
  benefit: boolean;
  reservation: boolean;
  familyFriendly: boolean;
}

export interface SearchFilters {
  /** Termo de busca por nome de estabelecimento, controlado exclusivamente pela aplicação (nunca pela IA). */
  q: string | null;
  occasion: Occasion | null;
  ambience: AmbienceTag[];
  cuisines: Cuisine[];
  /** Culinárias explicitamente negadas pelo consumidor (ex.: "não quero comida japonesa"). */
  excludedCuisines: Cuisine[];
  neighborhoods: Neighborhood[];
  partySize: number | null;
  when: WhenOption | null;
  budgetMaxPerPerson: number | null;
  priceLevelMax: PriceLevel | null;
  /** Exigências obrigatórias (hard criteria): excluem estabelecimentos que não atendem. */
  requirements: SearchRequirements;
  /** Preferências desejáveis (soft criteria): pontuam no ranking sem descartar estabelecimentos compatíveis. */
  preferences: SearchPreferences;
}

export function createEmptyFilters(): SearchFilters {
  return {
    q: null,
    occasion: null,
    ambience: [],
    cuisines: [],
    excludedCuisines: [],
    neighborhoods: [],
    partySize: null,
    when: null,
    budgetMaxPerPerson: null,
    priceLevelMax: null,
    requirements: {
      benefit: false,
      reservation: false,
      familyFriendly: false,
    },
    preferences: {
      benefit: false,
      reservation: false,
      familyFriendly: false,
    },
  };
}

const CONTROL_CHARS_REGEX = /[\u0000-\u001F\u007F]/g;

export function sanitizeNameQuery(raw: string | null | undefined): string | null {
  if (typeof raw !== "string") return null;
  const cleaned = raw
    .replace(CONTROL_CHARS_REGEX, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (cleaned.length === 0) return null;
  return cleaned.slice(0, MAX_NAME_QUERY_CHARS);
}

const booleanTripleSchema = z
  .object({
    benefit: z.boolean().default(false),
    reservation: z.boolean().default(false),
    familyFriendly: z.boolean().default(false),
  })
  .default({ benefit: false, reservation: false, familyFriendly: false });

export const searchFiltersSchema = z.object({
  q: z
    .string()
    .max(MAX_NAME_QUERY_CHARS)
    .nullable()
    .default(null)
    .transform((v) => sanitizeNameQuery(v)),
  occasion: z.enum(OCCASIONS).nullable().default(null),
  ambience: z.array(z.enum(AMBIENCE_TAGS)).max(6).default([]),
  cuisines: z.array(z.enum(CUISINES)).max(6).default([]),
  excludedCuisines: z.array(z.enum(CUISINES)).max(6).default([]),
  neighborhoods: z.array(z.enum(NEIGHBORHOODS)).max(6).default([]),
  partySize: z.number().int().min(1).max(20).nullable().default(null),
  when: z.enum(WHEN_OPTIONS).nullable().default(null),
  budgetMaxPerPerson: z.number().int().min(10).max(1000).nullable().default(null),
  priceLevelMax: z
    .union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)])
    .nullable()
    .default(null),
  requirements: booleanTripleSchema,
  preferences: booleanTripleSchema,
});

function dedupe<T>(items: readonly T[]): T[] {
  return Array.from(new Set(items));
}

export function normalizeFilters(input: Partial<SearchFilters>): SearchFilters {
  const base = createEmptyFilters();
  const excludedCuisines = dedupe(input.excludedCuisines ?? base.excludedCuisines);
  const excludedSet = new Set<Cuisine>(excludedCuisines);
  const cuisines = dedupe(input.cuisines ?? base.cuisines).filter(
    (cuisine) => !excludedSet.has(cuisine)
  );

  const reqBenefit = Boolean(input.requirements?.benefit);
  const reqReservation = Boolean(input.requirements?.reservation);
  const reqFamily = Boolean(input.requirements?.familyFriendly);

  return {
    q: sanitizeNameQuery(input.q ?? base.q),
    occasion: input.occasion ?? base.occasion,
    ambience: dedupe(input.ambience ?? base.ambience),
    cuisines,
    excludedCuisines,
    neighborhoods: dedupe(input.neighborhoods ?? base.neighborhoods),
    partySize: input.partySize ?? base.partySize,
    when: input.when ?? base.when,
    budgetMaxPerPerson: input.budgetMaxPerPerson ?? base.budgetMaxPerPerson,
    priceLevelMax: input.priceLevelMax ?? base.priceLevelMax,
    requirements: {
      benefit: reqBenefit,
      reservation: reqReservation,
      familyFriendly: reqFamily,
    },
    // Exigência obrigatória prevalece sobre preferência para evitar redundância
    preferences: {
      benefit: reqBenefit ? false : Boolean(input.preferences?.benefit),
      reservation: reqReservation ? false : Boolean(input.preferences?.reservation),
      familyFriendly: reqFamily ? false : Boolean(input.preferences?.familyFriendly),
    },
  };
}

export function hasAnyDiscoverySignal(filters: SearchFilters): boolean {
  return (
    filters.q !== null ||
    filters.occasion !== null ||
    filters.ambience.length > 0 ||
    filters.cuisines.length > 0 ||
    filters.excludedCuisines.length > 0 ||
    filters.neighborhoods.length > 0 ||
    filters.budgetMaxPerPerson !== null ||
    filters.priceLevelMax !== null ||
    filters.partySize !== null ||
    filters.when !== null ||
    filters.requirements.benefit ||
    filters.requirements.reservation ||
    filters.requirements.familyFriendly ||
    filters.preferences.benefit ||
    filters.preferences.reservation ||
    filters.preferences.familyFriendly
  );
}

export function hasStrongDiscoverySignal(filters: SearchFilters): boolean {
  return (
    filters.q !== null ||
    filters.occasion !== null ||
    filters.ambience.length > 0 ||
    filters.cuisines.length > 0 ||
    filters.excludedCuisines.length > 0 ||
    filters.neighborhoods.length > 0 ||
    filters.budgetMaxPerPerson !== null ||
    filters.requirements.benefit ||
    filters.requirements.reservation ||
    filters.requirements.familyFriendly ||
    filters.preferences.benefit ||
    filters.preferences.reservation ||
    filters.preferences.familyFriendly
  );
}

export type SortOrder = "relevance" | "price_asc" | "price_desc";

export const EXPLORE_SOURCES = [
  "ai",
  "fallback",
  "manual",
  "mood",
  "catalog",
  "deterministic",
  "hybrid",
] as const;

export type ExploreSource = (typeof EXPLORE_SOURCES)[number];

export interface ExploreQueryState {
  filters: SearchFilters;
  experienceSlug: string | null;
  source: ExploreSource | null;
  sort: SortOrder;
}

function getParam(
  params: URLSearchParams | Record<string, string | string[] | undefined>,
  key: string
): string | null {
  if (params instanceof URLSearchParams) {
    return params.get(key);
  }
  const value = params[key];
  if (Array.isArray(value)) return value[0] ?? null;
  return typeof value === "string" ? value : null;
}

function parseList<T extends string>(raw: string | null, allowed: readonly T[]): T[] {
  if (!raw) return [];
  const allowedSet = new Set<string>(allowed);
  return dedupe(
    raw
      .split(",")
      .map((s) => s.trim())
      .filter((s): s is T => allowedSet.has(s))
  );
}

function parseIntInRange(raw: string | null, min: number, max: number): number | null {
  if (!raw) return null;
  const n = Number(raw);
  if (!Number.isInteger(n) || n < min || n > max) return null;
  return n;
}

export function parseFiltersFromSearchParams(
  params: URLSearchParams | Record<string, string | string[] | undefined>
): ExploreQueryState {
  const occasionRaw = getParam(params, "occasion") ?? getParam(params, "mood");
  const occasion =
    occasionRaw && (OCCASIONS as readonly string[]).includes(occasionRaw)
      ? (occasionRaw as Occasion)
      : null;

  const whenRaw = getParam(params, "when");
  const when =
    whenRaw && (WHEN_OPTIONS as readonly string[]).includes(whenRaw)
      ? (whenRaw as WhenOption)
      : null;

  const priceLevelRaw = parseIntInRange(getParam(params, "priceMax"), 1, 4);
  const priceLevelMax = priceLevelRaw as PriceLevel | null;

  const sourceRaw = getParam(params, "source");
  const source =
    sourceRaw && (EXPLORE_SOURCES as readonly string[]).includes(sourceRaw)
      ? (sourceRaw as ExploreSource)
      : null;

  const sortRaw = getParam(params, "sort");
  const sort: SortOrder =
    sortRaw === "price_asc" || sortRaw === "price_desc" ? sortRaw : "relevance";

  const experienceSlug = getParam(params, "experience");

  const filters = normalizeFilters({
    q: sanitizeNameQuery(getParam(params, "q")),
    occasion,
    ambience: parseList(getParam(params, "ambience"), AMBIENCE_TAGS),
    cuisines: parseList(getParam(params, "cuisine"), CUISINES),
    excludedCuisines: parseList(getParam(params, "excludeCuisine"), CUISINES),
    neighborhoods: parseList(getParam(params, "neighborhood"), NEIGHBORHOODS),
    partySize: parseIntInRange(getParam(params, "party"), 1, 20),
    when,
    budgetMaxPerPerson: parseIntInRange(getParam(params, "budget"), 10, 1000),
    priceLevelMax,
    requirements: {
      benefit: getParam(params, "benefit") === "1",
      reservation: getParam(params, "reservation") === "1",
      familyFriendly: getParam(params, "family") === "1",
    },
    preferences: {
      benefit: getParam(params, "prefBenefit") === "1",
      reservation: getParam(params, "prefReservation") === "1",
      familyFriendly: getParam(params, "prefFamily") === "1",
    },
  });

  return {
    filters,
    experienceSlug: experienceSlug ? experienceSlug.trim() : null,
    source,
    sort,
  };
}

export function serializeFiltersToQueryString(
  filters: SearchFilters,
  options?: {
    source?: ExploreSource | null;
    experienceSlug?: string | null;
    sort?: SortOrder;
  }
): string {
  const qs = new URLSearchParams();
  if (filters.q) qs.set("q", filters.q);
  if (filters.occasion) qs.set("occasion", filters.occasion);
  if (filters.ambience.length > 0) qs.set("ambience", dedupe(filters.ambience).join(","));
  if (filters.cuisines.length > 0) qs.set("cuisine", dedupe(filters.cuisines).join(","));
  if (filters.excludedCuisines.length > 0) {
    qs.set("excludeCuisine", dedupe(filters.excludedCuisines).join(","));
  }
  if (filters.neighborhoods.length > 0) {
    qs.set("neighborhood", dedupe(filters.neighborhoods).join(","));
  }
  if (filters.partySize !== null) qs.set("party", String(filters.partySize));
  if (filters.when) qs.set("when", filters.when);
  if (filters.budgetMaxPerPerson !== null) qs.set("budget", String(filters.budgetMaxPerPerson));
  if (filters.priceLevelMax !== null) qs.set("priceMax", String(filters.priceLevelMax));
  if (filters.requirements.benefit) qs.set("benefit", "1");
  if (filters.requirements.reservation) qs.set("reservation", "1");
  if (filters.requirements.familyFriendly) qs.set("family", "1");
  if (filters.preferences.benefit && !filters.requirements.benefit) {
    qs.set("prefBenefit", "1");
  }
  if (filters.preferences.reservation && !filters.requirements.reservation) {
    qs.set("prefReservation", "1");
  }
  if (filters.preferences.familyFriendly && !filters.requirements.familyFriendly) {
    qs.set("prefFamily", "1");
  }
  if (options?.experienceSlug) qs.set("experience", options.experienceSlug);
  if (options?.source) qs.set("source", options.source);
  if (options?.sort && options.sort !== "relevance") qs.set("sort", options.sort);
  const str = qs.toString();
  return str ? `?${str}` : "";
}
