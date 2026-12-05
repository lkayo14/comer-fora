import { AppError } from "@/shared/errors";
import type { RestaurantRepository } from "@/modules/restaurants/domain/restaurant-repository";
import type { InteractionsRepository } from "../domain/interactions-repository";
import { favoriteMutationSchema } from "../domain/interaction";

export class ToggleFavoriteUseCase {
  constructor(
    private readonly interactionsRepository: InteractionsRepository,
    private readonly restaurantRepository: RestaurantRepository
  ) {}

  async add(userId: string, rawBody: unknown): Promise<{ created: boolean }> {
    const parsed = favoriteMutationSchema.safeParse(rawBody);
    if (!parsed.success) {
      throw AppError.validation("Identificador de restaurante inválido.");
    }

    const restaurant = await this.restaurantRepository.findById(
      parsed.data.restaurantId
    );
    if (!restaurant) {
      throw AppError.notFound("Restaurante não encontrado.");
    }

    return this.interactionsRepository.addFavorite(userId, restaurant.id);
  }

  async remove(userId: string, restaurantId: string): Promise<void> {
    const parsed = favoriteMutationSchema.safeParse({ restaurantId });
    if (!parsed.success) {
      throw AppError.validation("Identificador de restaurante inválido.");
    }

    await this.interactionsRepository.removeFavorite(userId, parsed.data.restaurantId);
  }
}
