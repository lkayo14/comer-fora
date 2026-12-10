import type {
  Restaurant,
  RestaurantCandidateQuery,
} from "../domain/restaurant";
import type { RestaurantRepository } from "../domain/restaurant-repository";

export type PublicCatalogLoader = () => Promise<readonly Restaurant[]>;

/**
 * Repositório somente-leitura para o catálogo público apoiado por uma única
 * entrada cacheada (`getCachedPublicCatalog`).
 *
 * Mantém paridade exata de filtragem com `SupabaseRestaurantRepository` sem
 * tocar em dados autenticados ou estado por usuário.
 */
export class CachedRestaurantRepository implements RestaurantRepository {
  constructor(private readonly loadCatalog: PublicCatalogLoader) {}

  async findAll(): Promise<Restaurant[]> {
    const catalog = await this.loadCatalog();
    return [...catalog];
  }

  async findCandidates(query: RestaurantCandidateQuery): Promise<Restaurant[]> {
    const catalog = await this.loadCatalog();
    const cuisineSet =
      query.cuisines && query.cuisines.length > 0 ? new Set(query.cuisines) : null;
    const neighborhoodSet =
      query.neighborhoods && query.neighborhoods.length > 0
        ? new Set(query.neighborhoods)
        : null;

    return catalog.filter((restaurant) => {
      if (query.occasion && !restaurant.occasions.includes(query.occasion)) {
        return false;
      }
      if (cuisineSet && !cuisineSet.has(restaurant.cuisine)) {
        return false;
      }
      if (neighborhoodSet && !neighborhoodSet.has(restaurant.neighborhood)) {
        return false;
      }
      if (
        query.budgetMaxPerPerson !== null &&
        query.budgetMaxPerPerson !== undefined &&
        restaurant.averageTicketMin > query.budgetMaxPerPerson
      ) {
        return false;
      }
      if (query.requireBenefit && !restaurant.benefitAvailable) {
        return false;
      }
      if (query.requireReservation && !restaurant.reservationAvailable) {
        return false;
      }
      if (query.requireFamilyFriendly && !restaurant.familyFriendly) {
        return false;
      }
      return true;
    });
  }

  async findBySlug(slug: string): Promise<Restaurant | null> {
    const catalog = await this.loadCatalog();
    return catalog.find((restaurant) => restaurant.slug === slug) ?? null;
  }

  async findById(id: string): Promise<Restaurant | null> {
    const catalog = await this.loadCatalog();
    return catalog.find((restaurant) => restaurant.id === id) ?? null;
  }

  async findByIds(ids: readonly string[]): Promise<Restaurant[]> {
    if (ids.length === 0) return [];
    const catalog = await this.loadCatalog();
    const byId = new Map(catalog.map((restaurant) => [restaurant.id, restaurant]));
    return ids
      .map((id) => byId.get(id))
      .filter((restaurant): restaurant is Restaurant => restaurant !== undefined);
  }
}
