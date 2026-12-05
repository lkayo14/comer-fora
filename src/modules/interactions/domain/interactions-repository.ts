import type { SearchFilters } from "@/modules/discovery/domain/search-filters";
import type {
  BenefitInterest,
  EventType,
  ReservationIntent,
  ReservationPeriod,
  RestaurantUserState,
} from "./interaction";

export interface RecordEventInput {
  userId: string;
  eventType: EventType;
  restaurantId?: string | null;
  normalizedFilters?: SearchFilters | null;
  resultsCount?: number | null;
  metadata?: Record<string, unknown>;
}

export interface InteractionsRepository {
  addFavorite(userId: string, restaurantId: string): Promise<{ created: boolean }>;
  removeFavorite(userId: string, restaurantId: string): Promise<void>;
  listFavoriteRestaurantIds(userId: string): Promise<string[]>;
  saveBenefitInterest(
    userId: string,
    restaurantId: string
  ): Promise<{ created: boolean; interest: BenefitInterest }>;
  createReservationIntent(input: {
    userId: string;
    restaurantId: string;
    partySize: number;
    desiredDate: string;
    period: ReservationPeriod;
  }): Promise<ReservationIntent>;
  getRestaurantUserState(
    userId: string,
    restaurantId: string
  ): Promise<RestaurantUserState>;
  recordEvent(input: RecordEventInput): Promise<void>;
}
