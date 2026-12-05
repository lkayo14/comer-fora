import { z } from "zod";
import { addDaysToIsoDate, getTodayInSaoPaulo } from "@/shared/utils";

export const EVENT_TYPES = [
  "search_submitted",
  "search_results_shown",
  "restaurant_viewed",
  "favorite_added",
  "favorite_removed",
  "benefit_interest_saved",
  "reservation_intent_created",
] as const;

export type EventType = (typeof EVENT_TYPES)[number];

export const CLIENT_ALLOWED_EVENT_TYPES = [
  "search_results_shown",
  "restaurant_viewed",
] as const;

export type ClientAllowedEventType = (typeof CLIENT_ALLOWED_EVENT_TYPES)[number];

export const RESERVATION_PERIODS = ["lunch", "dinner"] as const;
export type ReservationPeriod = (typeof RESERVATION_PERIODS)[number];

export const RESERVATION_PERIOD_LABELS: Record<ReservationPeriod, string> = {
  lunch: "Almoço",
  dinner: "Jantar",
};

export interface ReservationIntent {
  id: string;
  userId: string;
  restaurantId: string;
  partySize: number;
  desiredDate: string;
  period: ReservationPeriod;
  createdAt: string;
}

export interface BenefitInterest {
  id: string;
  userId: string;
  restaurantId: string;
  createdAt: string;
}

export interface RestaurantUserState {
  isFavorite: boolean;
  hasBenefitInterest: boolean;
  latestReservationIntent: ReservationIntent | null;
}

const isoDateRegex = /^\d{4}-\d{2}-\d{2}$/;

export function createReservationIntentSchema(now: Date = new Date()) {
  const minDate = getTodayInSaoPaulo(now);
  const maxDate = addDaysToIsoDate(minDate, 30);

  return z
    .object({
      restaurantId: z.string().uuid("Identificador de restaurante inválido."),
      partySize: z
        .number()
        .int("Informe um número inteiro de pessoas.")
        .min(1, "Informe ao menos 1 pessoa.")
        .max(20, "Para grupos acima de 20 pessoas, consulte diretamente o local."),
      desiredDate: z
        .string()
        .regex(isoDateRegex, "Data inválida (use AAAA-MM-DD).")
        .refine(
          (date) => date >= minDate && date <= maxDate,
          `Escolha uma data entre hoje (${minDate}) e os próximos 30 dias.`
        ),
      period: z.enum(RESERVATION_PERIODS),
    })
    .strict();
}

export const favoriteMutationSchema = z
  .object({
    restaurantId: z.string().uuid("Identificador de restaurante inválido."),
  })
  .strict();

export const benefitInterestMutationSchema = z
  .object({
    restaurantId: z.string().uuid("Identificador de restaurante inválido."),
  })
  .strict();
