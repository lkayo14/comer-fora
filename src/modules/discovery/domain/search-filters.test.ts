import { describe, expect, it } from "vitest";
import {
  normalizeFilters,
  parseFiltersFromSearchParams,
  serializeFiltersToQueryString,
} from "./search-filters";
import { expandExperiencePreset } from "./moods";

describe("search-filters URL serialization", () => {
  it("serializa e faz parse preservando todos os filtros", () => {
    const filters = normalizeFilters({
      occasion: "date",
      ambience: ["romantic", "quiet"],
      cuisines: ["italian"],
      neighborhoods: ["Jardins"],
      partySize: 2,
      when: "tonight",
      budgetMaxPerPerson: 180,
      priceLevelMax: 3,
      requirements: {
        benefit: true,
        reservation: true,
        familyFriendly: false,
      },
    });

    const qs = serializeFiltersToQueryString(filters, {
      source: "ai",
      sort: "price_asc",
    });

    const parsed = parseFiltersFromSearchParams(new URLSearchParams(qs));
    expect(parsed.filters).toEqual(filters);
    expect(parsed.source).toBe("ai");
    expect(parsed.sort).toBe("price_asc");
  });

  it("ignora valores fora do vocabulário controlado na querystring", () => {
    const parsed = parseFiltersFromSearchParams(
      new URLSearchParams("occasion=inexistente&ambience=espacial,romantic&budget=99999&party=0")
    );
    expect(parsed.filters.occasion).toBeNull();
    expect(parsed.filters.ambience).toEqual(["romantic"]);
    expect(parsed.filters.budgetMaxPerPerson).toBeNull();
    expect(parsed.filters.partySize).toBeNull();
  });

  it("expande presets de experiência para SearchFilters válidos", () => {
    const filters = expandExperiencePreset("sorveteria-e-doces");
    expect(filters).not.toBeNull();
    expect(filters?.occasion).toBe("family");
    expect(filters?.cuisines).toContain("ice_cream");
  });

  it("serializa e faz parse de q, excludedCuisines, preferences e novas origens determinísticas/híbridas", () => {
    const filters = normalizeFilters({
      q: "Osteria Lume",
      cuisines: ["italian", "japanese"],
      excludedCuisines: ["japanese"],
      requirements: {
        benefit: false,
        reservation: true,
        familyFriendly: false,
      },
      preferences: {
        benefit: true,
        reservation: true, // deve ser zerado porque reservation já é obrigatório
        familyFriendly: false,
      },
    });

    expect(filters.cuisines).toEqual(["italian"]);
    expect(filters.excludedCuisines).toEqual(["japanese"]);
    expect(filters.preferences.benefit).toBe(true);
    expect(filters.preferences.reservation).toBe(false);

    const qs = serializeFiltersToQueryString(filters, { source: "hybrid" });
    const parsed = parseFiltersFromSearchParams(new URLSearchParams(qs));
    expect(parsed.filters).toEqual(filters);
    expect(parsed.source).toBe("hybrid");
  });
});
