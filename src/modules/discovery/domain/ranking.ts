import type { Restaurant } from "@/modules/restaurants/domain/restaurant";
import {
  AMBIENCE_LABELS,
  CUISINE_LABELS,
  OCCASION_LABELS,
} from "@/modules/restaurants/domain/vocabulary";
import type { SearchFilters, SortOrder } from "./search-filters";

export interface RankedRestaurant {
  restaurant: Restaurant;
  score: number;
  reasons: string[];
}

export function matchesHardCriteria(
  restaurant: Restaurant,
  filters: SearchFilters
): boolean {
  if (filters.requirements.benefit && !restaurant.benefitAvailable) {
    return false;
  }
  if (filters.requirements.reservation && !restaurant.reservationAvailable) {
    return false;
  }
  if (filters.requirements.familyFriendly && !restaurant.familyFriendly) {
    return false;
  }
  if (
    filters.budgetMaxPerPerson !== null &&
    restaurant.averageTicketMin > filters.budgetMaxPerPerson
  ) {
    return false;
  }
  if (
    filters.neighborhoods.length > 0 &&
    !filters.neighborhoods.includes(restaurant.neighborhood)
  ) {
    return false;
  }
  if (filters.occasion !== null && !restaurant.occasions.includes(filters.occasion)) {
    return false;
  }
  if (filters.cuisines.length > 0 && !filters.cuisines.includes(restaurant.cuisine)) {
    return false;
  }
  return true;
}

/**
 * Pontuação e geração de motivos 100% determinísticos a partir de dados reais do catálogo.
 * Jamais inventa informações ou ignora orçamento.
 */
export function rankRestaurants(
  candidates: readonly Restaurant[],
  filters: SearchFilters,
  sort: SortOrder = "relevance"
): RankedRestaurant[] {
  const eligible = candidates.filter((r) => matchesHardCriteria(r, filters));

  const scored: RankedRestaurant[] = eligible.map((restaurant) => {
    let score = 10;
    const reasons: string[] = [];

    if (filters.occasion && restaurant.occasions.includes(filters.occasion)) {
      score += 30;
      reasons.push(`Combina com ${OCCASION_LABELS[filters.occasion].toLowerCase()}`);
    }

    if (filters.cuisines.includes(restaurant.cuisine)) {
      score += 22;
      reasons.push(`Culinária ${CUISINE_LABELS[restaurant.cuisine].toLowerCase()}`);
    }

    const matchedAmbience = filters.ambience.filter((tag) =>
      restaurant.ambienceTags.includes(tag)
    );
    if (matchedAmbience.length > 0) {
      score += matchedAmbience.length * 14;
      const labels = matchedAmbience
        .slice(0, 2)
        .map((t) => AMBIENCE_LABELS[t].toLowerCase())
        .join(" e ");
      reasons.push(`Clima ${labels}`);
    }

    if (filters.neighborhoods.includes(restaurant.neighborhood)) {
      score += 12;
      reasons.push(`Em ${restaurant.neighborhood}`);
    }

    if (filters.budgetMaxPerPerson !== null) {
      if (restaurant.averageTicketMax <= filters.budgetMaxPerPerson) {
        score += 15;
        reasons.push(`Cabe no orçamento de até R$ ${filters.budgetMaxPerPerson}`);
      } else {
        score += 5;
        reasons.push(`Opções a partir de R$ ${restaurant.averageTicketMin}`);
      }
    }

    if (filters.priceLevelMax !== null) {
      if (restaurant.priceLevel <= filters.priceLevelMax) {
        score += 8;
      } else {
        score -= 8;
      }
    }

    if (filters.requirements.benefit && restaurant.benefitAvailable) {
      score += 15;
      reasons.push("Tem benefício demonstrativo");
    } else if (restaurant.benefitAvailable) {
      score += 4;
    }

    if (filters.requirements.reservation && restaurant.reservationAvailable) {
      score += 12;
      reasons.push("Aceita intenção de reserva");
    } else if (restaurant.reservationAvailable) {
      score += 2;
    }

    if (filters.requirements.familyFriendly && restaurant.familyFriendly) {
      score += 10;
      reasons.push("Preparado para famílias");
    }

    if (filters.partySize !== null && filters.partySize >= 5) {
      if (restaurant.ambienceTags.includes("group_friendly")) {
        score += 12;
        reasons.push("Bom para grupos maiores");
      }
    }

    if (reasons.length === 0) {
      reasons.push(
        `${CUISINE_LABELS[restaurant.cuisine]} em ${restaurant.neighborhood}`
      );
      if (restaurant.benefitAvailable) {
        reasons.push("Tem benefício demonstrativo");
      }
    }

    return {
      restaurant,
      score,
      reasons: reasons.slice(0, 3),
    };
  });

  // Ordenação determinística com desempate estável por slug
  scored.sort((a, b) => {
    if (sort === "price_asc") {
      return (
        a.restaurant.averageTicketMin - b.restaurant.averageTicketMin ||
        b.score - a.score ||
        a.restaurant.slug.localeCompare(b.restaurant.slug)
      );
    }
    if (sort === "price_desc") {
      return (
        b.restaurant.averageTicketMax - a.restaurant.averageTicketMax ||
        b.score - a.score ||
        a.restaurant.slug.localeCompare(b.restaurant.slug)
      );
    }
    return (
      b.score - a.score ||
      Number(b.restaurant.benefitAvailable) - Number(a.restaurant.benefitAvailable) ||
      a.restaurant.slug.localeCompare(b.restaurant.slug)
    );
  });

  return scored;
}
