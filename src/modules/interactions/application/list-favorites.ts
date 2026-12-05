import type { Restaurant } from "@/modules/restaurants/domain/restaurant";
import type { RestaurantRepository } from "@/modules/restaurants/domain/restaurant-repository";
import type { InteractionsRepository } from "../domain/interactions-repository";

export class ListFavoritesUseCase {
  constructor(
    private readonly interactionsRepository: InteractionsRepository,
    private readonly restaurantRepository: RestaurantRepository
  ) {}

  async execute(userId: string): Promise<Restaurant[]> {
    const ids = await this.interactionsRepository.listFavoriteRestaurantIds(userId);
    if (ids.length === 0) return [];
    return this.restaurantRepository.findByIds(ids);
  }
}
