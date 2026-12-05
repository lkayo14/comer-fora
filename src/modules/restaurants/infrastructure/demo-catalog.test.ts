import { describe, expect, it } from "vitest";
import { DEMO_RESTAURANTS } from "./demo-catalog";
import {
  AMBIENCE_TAGS,
  CUISINES,
  NEIGHBORHOODS,
  OCCASIONS,
} from "../domain/vocabulary";
import { EXPERIENCE_PRESETS, expandExperiencePreset } from "@/modules/discovery/domain/moods";
import { rankRestaurants } from "@/modules/discovery/domain/ranking";

describe("Qualidade do catálogo demonstrativo", () => {
  it("possui slugs e IDs únicos e todos os valores pertencem ao vocabulário", () => {
    const ids = new Set<string>();
    const slugs = new Set<string>();

    for (const r of DEMO_RESTAURANTS) {
      expect(ids.has(r.id)).toBe(false);
      expect(slugs.has(r.slug)).toBe(false);
      ids.add(r.id);
      slugs.add(r.slug);

      expect(CUISINES).toContain(r.cuisine);
      expect(NEIGHBORHOODS).toContain(r.neighborhood);
      expect(r.occasions.length).toBeGreaterThan(0);
      for (const occ of r.occasions) {
        expect(OCCASIONS).toContain(occ);
      }
      for (const tag of r.ambienceTags) {
        expect(AMBIENCE_TAGS).toContain(tag);
      }
      expect(r.averageTicketMin).toBeLessThanOrEqual(r.averageTicketMax);
      expect(r.isDemo).toBe(true);
    }
  });

  it("garante que todo preset de experiência retorna ao menos 2 restaurantes compatíveis", () => {
    for (const preset of EXPERIENCE_PRESETS) {
      const filters = expandExperiencePreset(preset.slug)!;
      const results = rankRestaurants(DEMO_RESTAURANTS, filters);

      // Se o preset exige ambiente específico, ao menos 2 resultados devem ter ao menos uma tag daquele ambiente
      const matchingAmbience =
        filters.ambience.length === 0
          ? results
          : results.filter((item) =>
              filters.ambience.some((tag) => item.restaurant.ambienceTags.includes(tag))
            );

      expect(
        matchingAmbience.length,
        `Preset "${preset.slug}" retornou apenas ${matchingAmbience.length} lugares compatíveis`
      ).toBeGreaterThanOrEqual(2);
    }
  });
});
