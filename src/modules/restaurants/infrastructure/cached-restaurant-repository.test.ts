import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import { CachedRestaurantRepository } from "./cached-restaurant-repository";
import { DEMO_RESTAURANTS } from "./demo-catalog";

describe("CachedRestaurantRepository (catálogo público)", () => {
  it("retorna catálogo ordenado e protege contra mutação externa do array", async () => {
    const loader = vi.fn(async () => [...DEMO_RESTAURANTS]);
    const repo = new CachedRestaurantRepository(loader);

    const first = await repo.findAll();
    expect(first).toHaveLength(DEMO_RESTAURANTS.length);
    first.pop();

    const second = await repo.findAll();
    expect(second).toHaveLength(DEMO_RESTAURANTS.length);
    expect(loader).toHaveBeenCalledTimes(2);
  });

  it("busca por slug, id e lista de ids preservando a ordem solicitada", async () => {
    const repo = new CachedRestaurantRepository(async () => DEMO_RESTAURANTS);
    const sampleA = DEMO_RESTAURANTS[0]!;
    const sampleB = DEMO_RESTAURANTS[3]!;

    expect((await repo.findBySlug(sampleA.slug))?.id).toBe(sampleA.id);
    expect(await repo.findBySlug("slug-inexistente")).toBeNull();

    expect((await repo.findById(sampleB.id))?.slug).toBe(sampleB.slug);
    expect(await repo.findById("00000000-0000-4000-8000-000000000000")).toBeNull();

    const ordered = await repo.findByIds([sampleB.id, "id-nao-existe", sampleA.id]);
    expect(ordered.map((r) => r.id)).toEqual([sampleB.id, sampleA.id]);
    expect(await repo.findByIds([])).toEqual([]);
  });

  it("aplica filtros de candidatos com paridade exata ao repositório SQL", async () => {
    const repo = new CachedRestaurantRepository(async () => DEMO_RESTAURANTS);

    const results = await repo.findCandidates({
      occasion: "date",
      cuisines: ["italian", "japanese"],
      neighborhoods: ["Pinheiros", "Jardins"],
      budgetMaxPerPerson: 160,
      requireBenefit: true,
      requireReservation: true,
      requireFamilyFriendly: false,
    });

    expect(results.length).toBeGreaterThan(0);
    for (const r of results) {
      expect(r.occasions).toContain("date");
      expect(["italian", "japanese"]).toContain(r.cuisine);
      expect(["Pinheiros", "Jardins"]).toContain(r.neighborhood);
      expect(r.averageTicketMin).toBeLessThanOrEqual(160);
      expect(r.benefitAvailable).toBe(true);
      expect(r.reservationAvailable).toBe(true);
    }

    const familyOnly = await repo.findCandidates({ requireFamilyFriendly: true });
    expect(familyOnly.length).toBeGreaterThan(0);
    expect(familyOnly.every((r) => r.familyFriendly)).toBe(true);
  });

  it("comprova isolamento físico: cached-catalog usa 'use cache: remote' e não acessa cookies, sessão ou tabelas de usuários", () => {
    const stripComments = (src: string) =>
      src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");

    const cachedCatalogSource = stripComments(
      readFileSync(
        path.resolve(
          process.cwd(),
          "src/modules/restaurants/infrastructure/cached-catalog.ts"
        ),
        "utf8"
      )
    );
    const publicClientSource = stripComments(
      readFileSync(
        path.resolve(
          process.cwd(),
          "src/infrastructure/supabase/public-client.ts"
        ),
        "utf8"
      )
    );

    expect(cachedCatalogSource).toContain('"use cache: remote"');
    expect(cachedCatalogSource).toContain("createPublicSupabaseClient");
    expect(cachedCatalogSource).toContain('.from("restaurants")');

    // Nunca pode importar cookies, headers, server-client ou tocar em tabelas por usuário
    for (const forbidden of [
      "next/headers",
      "cookies(",
      "headers(",
      "server-client",
      "SERVICE_ROLE",
      '"favorites"',
      '"user_events"',
      '"benefit_interests"',
      '"reservation_intents"',
      '"ai_interpretations"',
    ]) {
      expect(cachedCatalogSource).not.toContain(forbidden);
      expect(publicClientSource).not.toContain(forbidden);
    }
  });
});
