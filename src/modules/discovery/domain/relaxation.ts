import type { Restaurant } from "@/modules/restaurants/domain/restaurant";
import { normalizeFilters, type SearchFilters } from "./search-filters";
import { matchesHardCriteria } from "./ranking";

export interface FilterRelaxation {
  id: string;
  label: string;
  nextFilters: SearchFilters;
  expectedCount: number;
}

/**
 * Quando a busca retorna zero resultados, calcula sugestões determinísticas
 * de relaxamento mostrando quantos lugares do catálogo apareceriam.
 */
export function buildFilterRelaxations(
  allRestaurants: readonly Restaurant[],
  filters: SearchFilters
): FilterRelaxation[] {
  const candidates: Array<{ id: string; label: string; nextFilters: SearchFilters }> = [];

  if (filters.requirements.benefit) {
    candidates.push({
      id: "remove-benefit",
      label: "Sem exigir benefício",
      nextFilters: normalizeFilters({
        ...filters,
        requirements: { ...filters.requirements, benefit: false },
      }),
    });
  }

  if (filters.requirements.reservation) {
    candidates.push({
      id: "remove-reservation",
      label: "Sem exigir reserva",
      nextFilters: normalizeFilters({
        ...filters,
        requirements: { ...filters.requirements, reservation: false },
      }),
    });
  }

  if (filters.neighborhoods.length > 0) {
    candidates.push({
      id: "remove-neighborhoods",
      label: "Explorar todos os bairros",
      nextFilters: normalizeFilters({
        ...filters,
        neighborhoods: [],
      }),
    });
  }

  if (filters.budgetMaxPerPerson !== null) {
    const raisedBudget = Math.min(1000, Math.round(filters.budgetMaxPerPerson * 1.5));
    candidates.push({
      id: "raise-budget",
      label: `Aumentar orçamento para até R$ ${raisedBudget}`,
      nextFilters: normalizeFilters({
        ...filters,
        budgetMaxPerPerson: raisedBudget,
      }),
    });
    candidates.push({
      id: "remove-budget",
      label: "Ver todas as faixas de preço",
      nextFilters: normalizeFilters({
        ...filters,
        budgetMaxPerPerson: null,
        priceLevelMax: null,
      }),
    });
  }

  if (filters.cuisines.length > 0) {
    candidates.push({
      id: "remove-cuisines",
      label: "Qualquer culinária",
      nextFilters: normalizeFilters({
        ...filters,
        cuisines: [],
      }),
    });
  }

  if (filters.requirements.familyFriendly) {
    candidates.push({
      id: "remove-family",
      label: "Sem filtro de espaço família",
      nextFilters: normalizeFilters({
        ...filters,
        requirements: { ...filters.requirements, familyFriendly: false },
      }),
    });
  }

  if (filters.occasion !== null) {
    candidates.push({
      id: "remove-occasion",
      label: "Ver todas as ocasiões",
      nextFilters: normalizeFilters({
        ...filters,
        occasion: null,
      }),
    });
  }

  if (filters.excludedCuisines.length > 0) {
    candidates.push({
      id: "remove-excluded-cuisines",
      label: "Incluir culinárias excluídas",
      nextFilters: normalizeFilters({
        ...filters,
        excludedCuisines: [],
      }),
    });
  }

  if (filters.q !== null) {
    candidates.push({
      id: "remove-name",
      label: `Buscar sem restringir ao nome "${filters.q}"`,
      nextFilters: normalizeFilters({
        ...filters,
        q: null,
      }),
    });
  }

  return candidates
    .map((item) => ({
      ...item,
      expectedCount: allRestaurants.filter((r) => matchesHardCriteria(r, item.nextFilters))
        .length,
    }))
    .filter((item) => item.expectedCount > 0)
    .sort((a, b) => b.expectedCount - a.expectedCount)
    .slice(0, 4);
}
