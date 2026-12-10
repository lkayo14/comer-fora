import { describe, expect, it } from "vitest";
import { CachedRestaurantRepository } from "@/modules/restaurants/infrastructure/cached-restaurant-repository";
import { DEMO_RESTAURANTS } from "@/modules/restaurants/infrastructure/demo-catalog";
import { normalizeFilters } from "../domain/search-filters";
import { SearchRestaurantsUseCase } from "./search-restaurants";

describe("SearchRestaurantsUseCase — transparência de incompatibilidades e preferências (Etapa 3)", () => {
  const repo = new CachedRestaurantRepository(async () => DEMO_RESTAURANTS);
  const useCase = new SearchRestaurantsUseCase(repo);

  it("NÃO exibe restaurante nomeado como compatível quando falha exigência de benefício, mas expõe namedMismatches", async () => {
    // Izakaya Kumo não possui benefício ativo (benefitAvailable: false)
    const out = await useCase.execute({
      filters: normalizeFilters({
        q: "Izakaya Kumo",
        requirements: { benefit: true, reservation: false, familyFriendly: false },
      }),
    });

    expect(out.results).toHaveLength(0);
    expect(out.namedMismatches).toHaveLength(1);
    expect(out.namedMismatches[0]?.restaurant.slug).toBe("izakaya-kumo-pinheiros");
    expect(out.namedMismatches[0]?.unmetRequirements).toContain(
      "Não possui benefício demonstrativo ativo"
    );
    expect(out.relaxations.some((r) => r.id === "remove-benefit")).toBe(true);
  });

  it("NÃO exibe restaurante nomeado como compatível quando falha exigência de reserva, mas expõe namedMismatches", async () => {
    // Café Alpendre não aceita reserva antecipada (reservationAvailable: false)
    const out = await useCase.execute({
      filters: normalizeFilters({
        q: "Café Alpendre",
        requirements: { benefit: false, reservation: true, familyFriendly: false },
      }),
    });

    expect(out.results).toHaveLength(0);
    expect(out.namedMismatches).toHaveLength(1);
    expect(out.namedMismatches[0]?.restaurant.slug).toBe(
      "cafe-alpendre-vila-madalena"
    );
    expect(out.namedMismatches[0]?.unmetRequirements).toContain(
      "Não aceita intenção de reserva antecipada"
    );
    expect(out.relaxations.some((r) => r.id === "remove-reservation")).toBe(true);
  });

  it("mantém o restaurante nomeado em results quando o critério é apenas PREFERENCIAL (de preferência)", async () => {
    const out = await useCase.execute({
      filters: normalizeFilters({
        q: "Izakaya Kumo",
        preferences: { benefit: true, reservation: false, familyFriendly: false },
      }),
    });

    expect(out.results).toHaveLength(1);
    expect(out.results[0]?.restaurant.slug).toBe("izakaya-kumo-pinheiros");
    expect(out.namedMismatches).toHaveLength(0);
  });

  it("retorna resultados vazios e namedMismatches vazio para estabelecimento inexistente (nunca inventa)", async () => {
    const out = await useCase.execute({
      filters: normalizeFilters({
        q: "Restaurante Inexistente XYZ",
      }),
    });

    expect(out.results).toHaveLength(0);
    expect(out.namedMismatches).toHaveLength(0);
    expect(out.relaxations.some((r) => r.id === "remove-name")).toBe(true);
  });
});
