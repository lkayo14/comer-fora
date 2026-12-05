import { z } from "zod";
import { AppError } from "@/shared/errors";
import { searchFiltersSchema } from "@/modules/discovery/domain/search-filters";
import type { InteractionsRepository } from "../domain/interactions-repository";
import { CLIENT_ALLOWED_EVENT_TYPES } from "../domain/interaction";

const recordEventBodySchema = z
  .object({
    type: z.enum(CLIENT_ALLOWED_EVENT_TYPES),
    restaurantId: z.string().uuid().optional().nullable(),
    normalizedFilters: searchFiltersSchema.optional().nullable(),
    resultsCount: z.number().int().min(0).max(500).optional().nullable(),
  })
  .strict();

/**
 * Permite gravar apenas eventos de visualização/exibição.
 * Eventos críticos (favoritos, benefício, reserva) são gravados por triggers no banco,
 * e search_submitted é gravado pelo caso de uso InterpretIntent no servidor.
 */
export class RecordDiscoveryEventUseCase {
  constructor(
    private readonly interactionsRepository: InteractionsRepository
  ) {}

  async execute(userId: string, rawBody: unknown): Promise<void> {
    const parsed = recordEventBodySchema.safeParse(rawBody);
    if (!parsed.success) {
      throw AppError.validation("Evento de descoberta inválido.");
    }

    if (
      parsed.data.type === "restaurant_viewed" &&
      !parsed.data.restaurantId
    ) {
      throw AppError.validation(
        "restaurantId é obrigatório para o evento restaurant_viewed."
      );
    }

    await this.interactionsRepository.recordEvent({
      userId,
      eventType: parsed.data.type,
      restaurantId: parsed.data.restaurantId ?? null,
      normalizedFilters: parsed.data.normalizedFilters ?? null,
      resultsCount: parsed.data.resultsCount ?? null,
      metadata: { source: "client" },
    });
  }
}
