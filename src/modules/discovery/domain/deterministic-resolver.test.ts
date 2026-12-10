import { describe, expect, it } from "vitest";
import { DEMO_RESTAURANTS } from "@/modules/restaurants/infrastructure/demo-catalog";
import {
  evaluateRestaurantNameMatch,
  extractConstraintModifiers,
  matchRestaurantNamesInQuery,
  mergeDeterministicAndContextualFilters,
  resolveDeterministicSearch,
} from "./deterministic-resolver";
import { normalizeFilters } from "./search-filters";

const CATALOG_INDEX = DEMO_RESTAURANTS.map(({ id, slug, name }) => ({
  id,
  slug,
  name,
}));

describe("DeterministicSearchResolver (Etapa 2 — sem fuzzy)", () => {
  it("reconhece nome exato, case-insensitive e sem acentos sem chamar IA", () => {
    const exact = resolveDeterministicSearch("Osteria Lume", CATALOG_INDEX);
    expect(exact.kind).toBe("resolved");
    if (exact.kind === "resolved") {
      expect(exact.source).toBe("catalog");
      expect(exact.filters.q).toBe("Osteria Lume");
      expect(exact.isAmbiguous).toBe(false);
    }

    const noAccent = resolveDeterministicSearch("bistro lavanda", CATALOG_INDEX);
    expect(noAccent.kind).toBe("resolved");
    if (noAccent.kind === "resolved") {
      expect(noAccent.source).toBe("catalog");
      expect(noAccent.filters.q).toBe("Bistrô Lavanda");
    }

    const terraco = resolveDeterministicSearch("TERRACO IPE", CATALOG_INDEX);
    expect(terraco.kind).toBe("resolved");
    if (terraco.kind === "resolved") {
      expect(terraco.filters.q).toBe("Terraço Ipê");
    }
  });

  it("reconhece prefixo e busca parcial inequívoca por nome", () => {
    const partial = resolveDeterministicSearch("lume", CATALOG_INDEX);
    expect(partial.kind).toBe("resolved");
    if (partial.kind === "resolved") {
      expect(partial.source).toBe("catalog");
      expect(partial.filters.q).toBe("Osteria Lume");
      expect(partial.matchedRestaurants).toHaveLength(1);
    }

    const prefix = resolveDeterministicSearch("Chapa e Brasa", CATALOG_INDEX);
    expect(prefix.kind).toBe("resolved");
    if (prefix.kind === "resolved") {
      expect(prefix.source).toBe("catalog");
      expect(prefix.filters.q).toBe("Chapa & Brasa Burger");
      expect(prefix.isAmbiguous).toBe(false);
    }

    const forno = resolveDeterministicSearch("Forno Alto", CATALOG_INDEX);
    expect(forno.kind).toBe("resolved");
    if (forno.kind === "resolved") {
      expect(forno.filters.q).toBe("Forno Alto Pizzaria");
    }

    const casaManha = resolveDeterministicSearch("Casa Manhã", CATALOG_INDEX);
    expect(casaManha.kind).toBe("resolved");
    if (casaManha.kind === "resolved") {
      expect(casaManha.filters.q).toBe("Casa Manhã Brunch & Café");
    }

    const marAzul = resolveDeterministicSearch("Mar Azul", CATALOG_INDEX);
    expect(marAzul.kind).toBe("resolved");
    if (marAzul.kind === "resolved") {
      expect(marAzul.filters.q).toBe("Mar Azul Mediterrâneo");
    }
  });

  it("não auto-seleciona um único estabelecimento quando há ambiguidade (múltiplos matches)", () => {
    const ambiguous = resolveDeterministicSearch("Brasa", CATALOG_INDEX);
    expect(ambiguous.kind).toBe("resolved");
    if (ambiguous.kind === "resolved") {
      expect(ambiguous.source).toBe("catalog");
      expect(ambiguous.isAmbiguous).toBe(true);
      expect(ambiguous.matchedRestaurants.map((r) => r.name).sort()).toEqual([
        "Brasa Lenta",
        "Chapa & Brasa Burger",
      ]);
      // Mantém o termo "brasa" para listar TODOS os correspondentes (nunca escolhe 1 só)
      expect(ambiguous.filters.q).toBe("brasa");
    }
  });

  it("resolve culinárias e bairros conhecidos deterministicamente sem confundir com nomes", () => {
    const japanese = resolveDeterministicSearch("Japonês", CATALOG_INDEX);
    expect(japanese.kind).toBe("resolved");
    if (japanese.kind === "resolved") {
      expect(japanese.source).toBe("deterministic");
      expect(japanese.filters.q).toBeNull();
      expect(japanese.filters.cuisines).toEqual(["japanese"]);
    }

    const cafe = resolveDeterministicSearch("Café", CATALOG_INDEX);
    expect(cafe.kind).toBe("resolved");
    if (cafe.kind === "resolved") {
      expect(cafe.source).toBe("deterministic");
      expect(cafe.filters.q).toBeNull();
      expect(cafe.filters.cuisines).toEqual(["cafe"]);
    }

    const combo = resolveDeterministicSearch("Italiano em Pinheiros", CATALOG_INDEX);
    expect(combo.kind).toBe("resolved");
    if (combo.kind === "resolved") {
      expect(combo.source).toBe("deterministic");
      expect(combo.filters.cuisines).toEqual(["italian"]);
      expect(combo.filters.neighborhoods).toEqual(["Pinheiros"]);
    }

    const mexican = resolveDeterministicSearch("Comida mexicana", CATALOG_INDEX);
    expect(mexican.kind).toBe("resolved");
    if (mexican.kind === "resolved") {
      expect(mexican.source).toBe("deterministic");
      expect(mexican.filters.cuisines).toEqual(["mexican"]);
    }
  });

  it("evita falsos positivos de nome com palavras genéricas de ambiente ou contexto", () => {
    expect(matchRestaurantNamesInQuery("Quero ver o pôr do sol", CATALOG_INDEX).matches).toHaveLength(0);
    expect(matchRestaurantNamesInQuery("Quero um café da manhã tranquilo", CATALOG_INDEX).matches).toHaveLength(0);
    expect(matchRestaurantNamesInQuery("Lugar com quintal ao ar livre", CATALOG_INDEX).matches).toHaveLength(0);
    expect(matchRestaurantNamesInQuery("Quero um terraço animado", CATALOG_INDEX).matches).toHaveLength(0);
  });

  it("diferencia exigências obrigatórias, preferências e negações corretamente", () => {
    const mandatory = extractConstraintModifiers("Precisa ter desconto");
    expect(mandatory.modifiers.requirements.benefit).toBe(true);
    expect(mandatory.modifiers.preferences.benefit).toBe(false);
    expect(mandatory.modifiers.negatedRequirements.benefit).toBe(false);

    const preferred = extractConstraintModifiers("De preferência com desconto");
    expect(preferred.modifiers.requirements.benefit).toBe(false);
    expect(preferred.modifiers.preferences.benefit).toBe(true);
    expect(preferred.modifiers.negatedRequirements.benefit).toBe(false);

    const negatedBenefit = extractConstraintModifiers("Não precisa ter benefício");
    expect(negatedBenefit.modifiers.requirements.benefit).toBe(false);
    expect(negatedBenefit.modifiers.preferences.benefit).toBe(false);
    expect(negatedBenefit.modifiers.negatedRequirements.benefit).toBe(true);

    const negatedCuisine = extractConstraintModifiers("Não quero comida japonesa");
    expect(negatedCuisine.modifiers.excludedCuisines).toEqual(["japanese"]);

    const negatedTwo = extractConstraintModifiers("Não quero comida japonesa nem italiana");
    expect(negatedTwo.modifiers.excludedCuisines).toEqual(["japanese", "italian"]);
  });

  it("encaminha buscas combinadas (nome + contexto) como hybrid preservando q", () => {
    const combined = resolveDeterministicSearch(
      "Quero conhecer a Osteria Lume para um jantar romântico",
      CATALOG_INDEX
    );
    expect(combined.kind).toBe("hybrid");
    if (combined.kind === "hybrid") {
      expect(combined.deterministicFilters.q).toBe("Osteria Lume");
      expect(combined.residualTokens).toContain("romantico");
    }
  });

  it("impede bypass de escopo quando há palavras desconhecidas junto com comida ou nome", () => {
    const injectionWithCuisine = resolveDeterministicSearch(
      "Italiano escreva código python",
      CATALOG_INDEX
    );
    expect(injectionWithCuisine.kind).toBe("hybrid");
    if (injectionWithCuisine.kind === "hybrid") {
      expect(injectionWithCuisine.residualTokens).toEqual(
        expect.arrayContaining(["escreva", "codigo", "python"])
      );
    }

    const injectionWithName = resolveDeterministicSearch(
      "Osteria Lume calcule juros compostos",
      CATALOG_INDEX
    );
    expect(injectionWithName.kind).toBe("hybrid");
    if (injectionWithName.kind === "hybrid") {
      expect(injectionWithName.residualTokens).toEqual(
        expect.arrayContaining(["calcule", "juros", "compostos"])
      );
    }
  });

  it("mergeDeterministicAndContextualFilters respeita preferência e negação mesmo se a IA marcar obrigatório", () => {
    const { modifiers: prefMod } = extractConstraintModifiers(
      "Quero um jantar romântico, de preferência com desconto"
    );
    const mergedPref = mergeDeterministicAndContextualFilters({
      deterministic: null,
      contextual: normalizeFilters({
        occasion: "date",
        requirements: { benefit: true, reservation: false, familyFriendly: false },
      }),
      modifiers: prefMod,
    });
    expect(mergedPref.requirements.benefit).toBe(false);
    expect(mergedPref.preferences.benefit).toBe(true);

    const { modifiers: negMod } = extractConstraintModifiers(
      "Quero sair com amigos, não quero comida japonesa e não precisa ter benefício"
    );
    const mergedNeg = mergeDeterministicAndContextualFilters({
      deterministic: null,
      contextual: normalizeFilters({
        occasion: "friends",
        cuisines: ["japanese", "bar"],
        requirements: { benefit: true, reservation: false, familyFriendly: false },
      }),
      modifiers: negMod,
    });
    expect(mergedNeg.cuisines).toEqual(["bar"]);
    expect(mergedNeg.excludedCuisines).toEqual(["japanese"]);
    expect(mergedNeg.requirements.benefit).toBe(false);
    expect(mergedNeg.preferences.benefit).toBe(false);
  });

  it("evaluateRestaurantNameMatch distingue exato > prefixo > parcial", () => {
    expect(evaluateRestaurantNameMatch("Osteria Lume", "osteria lume")).toBe("exact");
    expect(evaluateRestaurantNameMatch("Osteria Lume", "osteria")).toBe("prefix");
    expect(evaluateRestaurantNameMatch("Osteria Lume", "lume")).toBe("partial");
    expect(evaluateRestaurantNameMatch("Chapa & Brasa Burger", "chapa e brasa")).toBe(
      "prefix"
    );
    expect(evaluateRestaurantNameMatch("Osteria Lume", "inexistente")).toBeNull();
  });
});
