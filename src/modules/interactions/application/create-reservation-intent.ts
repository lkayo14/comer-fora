import { AppError } from "@/shared/errors";
import type { RestaurantRepository } from "@/modules/restaurants/domain/restaurant-repository";
import type { InteractionsRepository } from "../domain/interactions-repository";
import {
  createReservationIntentSchema,
  type ReservationIntent,
} from "../domain/interaction";

export class CreateReservationIntentUseCase {
  constructor(
    private readonly interactionsRepository: InteractionsRepository,
    private readonly restaurantRepository: RestaurantRepository
  ) {}

  async execute(userId: string, rawBody: unknown): Promise<ReservationIntent> {
    const schema = createReservationIntentSchema();
    const parsed = schema.safeParse(rawBody);
    if (!parsed.success) {
      throw AppError.validation(
        parsed.error.issues[0]?.message ?? "Dados da intenção de reserva inválidos.",
        parsed.error.issues.map((issue) => ({
          path: issue.path.join("."),
          message: issue.message,
        }))
      );
    }

    const restaurant = await this.restaurantRepository.findById(
      parsed.data.restaurantId
    );
    if (!restaurant) {
      throw AppError.notFound("Restaurante não encontrado.");
    }
    if (!restaurant.reservationAvailable) {
      throw AppError.conflict(
        "Este estabelecimento não aceita intenção de reserva demonstrativa."
      );
    }

    return this.interactionsRepository.createReservationIntent({
      userId,
      restaurantId: restaurant.id,
      partySize: parsed.data.partySize,
      desiredDate: parsed.data.desiredDate,
      period: parsed.data.period,
    });
  }
}
