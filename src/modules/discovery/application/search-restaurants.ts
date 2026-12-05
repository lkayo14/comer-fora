import type { RestaurantRepository } from "@/modules/restaurants/domain/restaurant-repository";
import {
  normalizeFilters,
  type SearchFilters,
  type SortOrder,
} from "../domain/search-filters";
import { expandExperiencePreset, findExperienceBySlug } from "../domain/moods";
import { rankRestaurants, type RankedRestaurant } from "../domain/ranking";
import {
  buildFilterRelaxations,
  type FilterRelaxation,
} from "../domain/relaxation";

export interface SearchRestaurantsInput {
  filters: SearchFilters;
  experienceSlug?: string | null;
  sort?: SortOrder;
}

export interface SearchRestaurantsOutput {
  appliedFilters: SearchFilters;
  activeExperienceSlug: string | null;
  activeExperienceTitle: string | null;
  results: RankedRestaurant[];
  relaxations: FilterRelaxation[];
}

/**
 * Caso de uso 100% determinístico de busca e ranking.
 * Propositalmente NÃO recebe IntentInterpreter: selecionar moods, experiências,
 * alterar filtros ou ordenar jamais chama a IA.
 */
export class SearchRestaurantsUseCase {
  constructor(private readonly restaurantRepository: RestaurantRepository) {}

  async execute(input: SearchRestaurantsInput): Promise<SearchRestaurantsOutput> {
    const preset = findExperienceBySlug(input.experienceSlug);
    const baseFilters =
      preset && !hasExplicitOverrides(input.filters)
        ? expandExperiencePreset(preset.slug)!
        : normalizeFilters(input.filters);

    const candidates = await this.restaurantRepository.findCandidates({
      occasion: baseFilters.occasion,
      cuisines: baseFilters.cuisines,
      neighborhoods: baseFilters.neighborhoods,
      budgetMaxPerPerson: baseFilters.budgetMaxPerPerson,
      requireBenefit: baseFilters.requirements.benefit,
      requireReservation: baseFilters.requirements.reservation,
      requireFamilyFriendly: baseFilters.requirements.familyFriendly,
    });

    const results = rankRestaurants(candidates, baseFilters, input.sort ?? "relevance");

    let relaxations: FilterRelaxation[] = [];
    if (results.length === 0) {
      const allRestaurants = await this.restaurantRepository.findAll();
      relaxations = buildFilterRelaxations(allRestaurants, baseFilters);
    }

    return {
      appliedFilters: baseFilters,
      activeExperienceSlug: preset?.slug ?? null,
      activeExperienceTitle: preset?.title ?? null,
      results,
      relaxations,
    };
  }
}

function hasExplicitOverrides(filters: SearchFilters): boolean {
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
