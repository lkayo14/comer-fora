import "server-only";
import { getServerEnv } from "@/infrastructure/env";
import { getGeminiClient } from "@/infrastructure/gemini/client";
import {
  createSupabaseServerClientWithMeta,
  type AppSupabaseClient,
} from "@/infrastructure/supabase/server-client";
import type { RestaurantRepository } from "@/modules/restaurants/domain/restaurant-repository";
import { getCachedPublicCatalog } from "@/modules/restaurants/infrastructure/cached-catalog";
import { CachedRestaurantRepository } from "@/modules/restaurants/infrastructure/cached-restaurant-repository";
import { SupabaseInteractionsRepository } from "@/modules/interactions/infrastructure/supabase-interactions-repository";
import { SupabaseInterpretationLogRepository } from "@/modules/discovery/infrastructure/supabase-interpretation-log";
import { GeminiIntentInterpreter } from "@/modules/discovery/infrastructure/gemini/gemini-intent-interpreter";
import { AiCircuitBreaker } from "@/modules/discovery/infrastructure/gemini/circuit-breaker";
import { KeywordIntentInterpreter } from "@/modules/discovery/infrastructure/keyword-intent-interpreter";
import { MemoryInterpretationCache } from "@/modules/discovery/infrastructure/memory-interpretation-cache";
import { SearchRestaurantsUseCase } from "@/modules/discovery/application/search-restaurants";
import { InterpretIntentUseCase } from "@/modules/discovery/application/interpret-intent";
import { ToggleFavoriteUseCase } from "@/modules/interactions/application/toggle-favorite";
import { SaveBenefitInterestUseCase } from "@/modules/interactions/application/save-benefit-interest";
import { CreateReservationIntentUseCase } from "@/modules/interactions/application/create-reservation-intent";
import { RecordDiscoveryEventUseCase } from "@/modules/interactions/application/record-discovery-event";
import { ListFavoritesUseCase } from "@/modules/interactions/application/list-favorites";

// Singletons em memória por instância do servidor (sem Redis)
const sharedInterpretationCache = new MemoryInterpretationCache({
  ttlMs: 15 * 60 * 1000,
  maxEntries: 500,
});
const sharedCircuitBreaker = new AiCircuitBreaker();
const sharedKeywordInterpreter = new KeywordIntentInterpreter();

export interface RequestContainer {
  supabase: AppSupabaseClient;
  hasAuthCookie: boolean;
  restaurants: RestaurantRepository;
  interactions: SupabaseInteractionsRepository;
  searchRestaurants: SearchRestaurantsUseCase;
  interpretIntent: InterpretIntentUseCase;
  toggleFavorite: ToggleFavoriteUseCase;
  saveBenefitInterest: SaveBenefitInterestUseCase;
  createReservationIntent: CreateReservationIntentUseCase;
  recordDiscoveryEvent: RecordDiscoveryEventUseCase;
  listFavorites: ListFavoritesUseCase;
}

/**
 * Composition root por request: único ponto que conhece as implementações concretas.
 * - Catálogo público (`restaurants`): lido via `CachedRestaurantRepository` (`"use cache: remote"`,
 *   cliente público anon sem cookies, zero dados pessoais).
 * - Interações e telemetria por usuário: usam sempre o `supabase` autenticado vinculado aos cookies
 *   do request atual sob RLS `auth.uid() = user_id`.
 */
export async function createRequestContainer(): Promise<RequestContainer> {
  const env = getServerEnv();
  const { supabase, hasAuthCookie } = await createSupabaseServerClientWithMeta();

  const restaurants: RestaurantRepository = new CachedRestaurantRepository(
    getCachedPublicCatalog
  );
  const interactions = new SupabaseInteractionsRepository(supabase);
  const interpretationLog = new SupabaseInterpretationLogRepository(supabase);

  const geminiClient = getGeminiClient();
  const interpreter = geminiClient
    ? new GeminiIntentInterpreter(geminiClient, {
        model: env.GEMINI_MODEL,
        maxOutputTokens: env.AI_MAX_OUTPUT_TOKENS,
      })
    : null;

  return {
    supabase,
    hasAuthCookie,
    restaurants,
    interactions,
    searchRestaurants: new SearchRestaurantsUseCase(restaurants),
    interpretIntent: new InterpretIntentUseCase({
      interpreter,
      keywordFallback: sharedKeywordInterpreter,
      logRepository: interpretationLog,
      interactionsRepository: interactions,
      restaurantRepository: restaurants,
      cache: sharedInterpretationCache,
      circuitBreaker: sharedCircuitBreaker,
      limits: {
        maxInputChars: env.AI_MAX_INPUT_CHARS,
        ratePerMinute: env.AI_RATE_PER_MINUTE,
        ratePerDay: env.AI_RATE_PER_DAY,
        timeoutMs: env.AI_TIMEOUT_MS,
        maxRetries: env.AI_MAX_RETRIES,
      },
    }),
    toggleFavorite: new ToggleFavoriteUseCase(interactions, restaurants),
    saveBenefitInterest: new SaveBenefitInterestUseCase(interactions, restaurants),
    createReservationIntent: new CreateReservationIntentUseCase(
      interactions,
      restaurants
    ),
    recordDiscoveryEvent: new RecordDiscoveryEventUseCase(interactions),
    listFavorites: new ListFavoritesUseCase(interactions, restaurants),
  };
}
