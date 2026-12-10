import { describe, expect, it } from "vitest";
import { DEMO_RESTAURANTS } from "@/modules/restaurants/infrastructure/demo-catalog";
import { createEmptyFilters, normalizeFilters } from "./search-filters";
import { rankRestaurants } from "./ranking";
import { buildFilterRelaxations } from "./relaxation";

describe("rankRestaurants", () => {
  it("nunca ignora o orçamento máximo por pessoa", () => {
    const filters = normalizeFilters({
      occasion: "date",
      budgetMaxPerPerson: 90,
    });

    const ranked = rankRestaurants(DEMO_RESTAURANTS, filters);
    expect(ranked.length).toBeGreaterThan(0);
    for (const item of ranked) {
      expect(item.restaurant.averageTicketMin).toBeLessThanOrEqual(90);
    }
    expect(ranked.some((r) => r.restaurant.slug === "ren-omakase-jardins")).toBe(false);
  });

  it("respeita critérios obrigatórios de benefício, reserva e bairro", () => {
    const filters = normalizeFilters({
      occasion: "date",
      neighborhoods: ["Jardins"],
      requirements: {
        benefit: true,
        reservation: true,
        familyFriendly: false,
      },
    });

    const ranked = rankRestaurants(DEMO_RESTAURANTS, filters);
    expect(ranked.length).toBeGreaterThan(0);
    for (const item of ranked) {
      expect(item.restaurant.neighborhood).toBe("Jardins");
      expect(item.restaurant.benefitAvailable).toBe(true);
      expect(item.restaurant.reservationAvailable).toBe(true);
    }
  });

  it("prioriza estabelecimentos que combinam com o ambiente desejado e gera motivos determinísticos", () => {
    const filters = normalizeFilters({
      occasion: "date",
      ambience: ["romantic", "quiet"],
      requirements: {
        benefit: true,
        reservation: false,
        familyFriendly: false,
      },
    });

    const ranked = rankRestaurants(DEMO_RESTAURANTS, filters);
    expect(ranked[0]?.restaurant.slug).toBe("osteria-lume-jardins");
    expect(ranked[0]?.reasons.length).toBeGreaterThan(0);
    expect(ranked[0]?.reasons.join(" ")).toContain("benefício");
  });

  it("é determinístico e suporta ordenação por preço crescente e decrescente", () => {
    const filters = createEmptyFilters();
    const asc = rankRestaurants(DEMO_RESTAURANTS, filters, "price_asc");
    const desc = rankRestaurants(DEMO_RESTAURANTS, filters, "price_desc");

    expect(asc[0]!.restaurant.averageTicketMin).toBeLessThanOrEqual(
      asc[asc.length - 1]!.restaurant.averageTicketMin
    );
    expect(desc[0]!.restaurant.averageTicketMax).toBeGreaterThanOrEqual(
      desc[desc.length - 1]!.restaurant.averageTicketMax
    );

    const runA = rankRestaurants(DEMO_RESTAURANTS, filters);
    const runB = rankRestaurants(DEMO_RESTAURANTS, filters);
    expect(runA.map((r) => r.restaurant.slug)).toEqual(runB.map((r) => r.restaurant.slug));
  });

  it("sugere relaxamentos com contagem real quando a busca retorna vazio", () => {
    const impossible = normalizeFilters({
      occasion: "date",
      neighborhoods: ["Jardins"],
      budgetMaxPerPerson: 30,
      requirements: { benefit: true, reservation: true, familyFriendly: false },
    });

    const ranked = rankRestaurants(DEMO_RESTAURANTS, impossible);
    expect(ranked).toHaveLength(0);

    const relaxations = buildFilterRelaxations(DEMO_RESTAURANTS, impossible);
    expect(relaxations.length).toBeGreaterThan(0);
    for (const rel of relaxations) {
      expect(rel.expectedCount).toBeGreaterThan(0);
    }
  });

  it("prioriza correspondência pelo nome e retorna todos os matches em busca ambígua", () => {
    const exact = rankRestaurants(
      DEMO_RESTAURANTS,
      normalizeFilters({ q: "Osteria Lume" })
    );
    expect(exact).toHaveLength(1);
    expect(exact[0]?.restaurant.slug).toBe("osteria-lume-jardins");
    expect(exact[0]?.reasons[0]).toBe("Correspondência exata pelo nome");

    const ambiguous = rankRestaurants(
      DEMO_RESTAURANTS,
      normalizeFilters({ q: "brasa" })
    );
    expect(ambiguous.map((r) => r.restaurant.slug).sort()).toEqual([
      "brasa-lenta-pinheiros",
      "chapa-e-brasa-vila-madalena",
    ]);
    // "Brasa Lenta" inicia com "brasa" (prefixo +95) > "Chapa & Brasa Burger" (parcial +75)
    expect(ambiguous[0]?.restaurant.slug).toBe("brasa-lenta-pinheiros");
  });

  it("respeita exclusão de culinária (excludedCuisines) sem descartar demais opções", () => {
    const ranked = rankRestaurants(
      DEMO_RESTAURANTS,
      normalizeFilters({ excludedCuisines: ["japanese"] })
    );
    expect(ranked.length).toBe(
      DEMO_RESTAURANTS.filter((r) => r.cuisine !== "japanese").length
    );
    expect(ranked.some((r) => r.restaurant.cuisine === "japanese")).toBe(false);
  });

  it("trata preferences como critério preferencial (pontua melhor sem descartar quem não possui)", () => {
    const ranked = rankRestaurants(
      DEMO_RESTAURANTS,
      normalizeFilters({
        cuisines: ["burger"],
        preferences: { benefit: true, reservation: false, familyFriendly: false },
      })
    );
    // Catálogo possui 2 hamburguerias: Chapa & Brasa (com benefício) e Quintal Burger (sem benefício)
    expect(ranked).toHaveLength(2);
    expect(ranked[0]?.restaurant.slug).toBe("chapa-e-brasa-vila-madalena");
    expect(ranked[0]?.reasons.join(" ")).toContain("sua preferência");
    expect(ranked[1]?.restaurant.slug).toBe("quintal-burger-vila-mariana");
  });
});
