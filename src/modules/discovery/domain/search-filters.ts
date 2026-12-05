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

export interface SearchRequirements {
  benefit: boolean;
  reservation: boolean;
  familyFriendly: boolean;
}

export interface SearchFilters {
  occasion: Occasion | null;
  ambience: AmbienceTag[];
  cuisines: Cuisine[];
  neighborhoods: Neighborhood[];
  partySize: number | null;
  when: WhenOption | null;
  budgetMaxPerPerson: number | null;
  priceLevelMax: PriceLevel | null;
  requirements: SearchRequirements;
}

export function createEmptyFilters(): SearchFilters {
  return {
    occasion: null,
    ambience: [],
    cuisines: [],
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
  };
}

export const searchFiltersSchema = z.object({
  occasion: z.enum(OCCASIONS).nullable().default(null),
  ambience: z.array(z.enum(AMBIENCE_TAGS)).max(6).default([]),
  cuisines: z.array(z.enum(CUISINES)).max(6).default([]),
  neighborhoods: z.array(z.enum(NEIGHBORHOODS)).max(6).default([]),
  partySize: z.number().int().min(1).max(20).nullable().default(null),
  when: z.enum(WHEN_OPTIONS).nullable().default(null),
  budgetMaxPerPerson: z.number().int().min(10).max(1000).nullable().default(null),
  priceLevelMax: z
    .union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)])
    .nullable()
    .default(null),
  requirements: z
    .object({
      benefit: z.boolean().default(false),
      reservation: z.boolean().default(false),
      familyFriendly: z.boolean().default(false),
    })
    .default({ benefit: false, reservation: false, familyFriendly: false }),
});

function dedupe<T>(items: readonly T[]): T[] {
  return Array.from(new Set(items));
}

export function normalizeFilters(input: Partial<SearchFilters>): SearchFilters {
  const base = createEmptyFilters();
  return {
    occasion: input.occasion ?? base.occasion,
    ambience: dedupe(input.ambience ?? base.ambience),
    cuisines: dedupe(input.cuisines ?? base.cuisines),
    neighborhoods: dedupe(input.neighborhoods ?? base.neighborhoods),
    partySize: input.partySize ?? base.partySize,
    when: input.when ?? base.when,
    budgetMaxPerPerson: input.budgetMaxPerPerson ?? base.budgetMaxPerPerson,
    priceLevelMax: input.priceLevelMax ?? base.priceLevelMax,
    requirements: {
      benefit: Boolean(input.requirements?.benefit),
      reservation: Boolean(input.requirements?.reservation),
      familyFriendly: Boolean(input.requirements?.familyFriendly),
    },
  };
}

export function hasAnyDiscoverySignal(filters: SearchFilters): boolean {
  return (
    filters.occasion !== null ||
    filters.ambience.length > 0 ||
    filters.cuisines.length > 0 ||
    filters.neighborhoods.length > 0 ||
    filters.budgetMaxPerPerson !== null ||
    filters.priceLevelMax !== null ||
    filters.partySize !== null ||
    filters.when !== null ||
    filters.requirements.benefit ||
    filters.requirements.reservation ||
    filters.requirements.familyFriendly
  );
}

export function hasStrongDiscoverySignal(filters: SearchFilters): boolean {
  return (
    filters.occasion !== null ||
    filters.ambience.length > 0 ||
    filters.cuisines.length > 0 ||
    filters.neighborhoods.length > 0 ||
    filters.budgetMaxPerPerson !== null ||
    filters.requirements.benefit ||
    filters.requirements.reservation ||
    filters.requirements.familyFriendly
  );
}

export type SortOrder = "relevance" | "price_asc" | "price_desc";

export interface ExploreQueryState {
  filters: SearchFilters;
  experienceSlug: string | null;
  source: "ai" | "fallback" | "manual" | "mood" | null;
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
    sourceRaw === "ai" ||
    sourceRaw === "fallback" ||
    sourceRaw === "manual" ||
    sourceRaw === "mood"
      ? sourceRaw
      : null;

  const sortRaw = getParam(params, "sort");
  const sort: SortOrder =
    sortRaw === "price_asc" || sortRaw === "price_desc" ? sortRaw : "relevance";

  const experienceSlug = getParam(params, "experience");

  const filters = normalizeFilters({
    occasion,
    ambience: parseList(getParam(params, "ambience"), AMBIENCE_TAGS),
    cuisines: parseList(getParam(params, "cuisine"), CUISINES),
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
    source?: "ai" | "fallback" | "manual" | "mood" | null;
    experienceSlug?: string | null;
    sort?: SortOrder;
  }
): string {
  const qs = new URLSearchParams();
  if (filters.occasion) qs.set("occasion", filters.occasion);
  if (filters.ambience.length > 0) qs.set("ambience", dedupe(filters.ambience).join(","));
  if (filters.cuisines.length > 0) qs.set("cuisine", dedupe(filters.cuisines).join(","));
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
  if (options?.experienceSlug) qs.set("experience", options.experienceSlug);
  if (options?.source) qs.set("source", options.source);
  if (options?.sort && options.sort !== "relevance") qs.set("sort", options.sort);
  const str = qs.toString();
  return str ? `?${str}` : "";
}
