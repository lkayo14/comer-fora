import { AppError } from "@/shared/errors";
import type { RestaurantRepository } from "@/modules/restaurants/domain/restaurant-repository";
import type { InteractionsRepository } from "../domain/interactions-repository";
import {
  benefitInterestMutationSchema,
  type BenefitInterest,
} from "../domain/interaction";

export class SaveBenefitInterestUseCase {
  constructor(
    private readonly interactionsRepository: InteractionsRepository,
    private readonly restaurantRepository: RestaurantRepository
  ) {}

  async execute(
    userId: string,
    rawBody: unknown
  ): Promise<{ created: boolean; interest: BenefitInterest }> {
    const parsed = benefitInterestMutationSchema.safeParse(rawBody);
    if (!parsed.success) {
      throw AppError.validation("Identificador de restaurante inválido.");
    }

    const restaurant = await this.restaurantRepository.findById(
      parsed.data.restaurantId
    );
    if (!restaurant) {
      throw AppError.notFound("Restaurante não encontrado.");
    }
    if (!restaurant.benefitAvailable) {
      throw AppError.conflict(
        "Este estabelecimento não possui benefício demonstrativo disponível."
      );
    }

    return this.interactionsRepository.saveBenefitInterest(userId, restaurant.id);
  }
}
