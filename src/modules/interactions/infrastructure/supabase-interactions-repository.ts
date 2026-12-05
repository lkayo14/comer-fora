import type { AppSupabaseClient } from "@/infrastructure/supabase/server-client";
import type { Json } from "@/infrastructure/supabase/database.types";
import type {
  BenefitInterest,
  ReservationIntent,
  ReservationPeriod,
  RestaurantUserState,
} from "../domain/interaction";
import type {
  InteractionsRepository,
  RecordEventInput,
} from "../domain/interactions-repository";

export class SupabaseInteractionsRepository implements InteractionsRepository {
  constructor(private readonly supabase: AppSupabaseClient) {}

  async addFavorite(
    userId: string,
    restaurantId: string
  ): Promise<{ created: boolean }> {
    const { data, error } = await this.supabase
      .from("favorites")
      .upsert(
        { user_id: userId, restaurant_id: restaurantId },
        { onConflict: "user_id,restaurant_id", ignoreDuplicates: true }
      )
      .select("id");

    if (error) {
      throw new Error(`Falha ao salvar favorito: ${error.message}`);
    }
    return { created: (data?.length ?? 0) > 0 };
  }

  async removeFavorite(userId: string, restaurantId: string): Promise<void> {
    const { error } = await this.supabase
      .from("favorites")
      .delete()
      .eq("user_id", userId)
      .eq("restaurant_id", restaurantId);

    if (error) {
      throw new Error(`Falha ao remover favorito: ${error.message}`);
    }
  }

  async listFavoriteRestaurantIds(userId: string): Promise<string[]> {
    const { data, error } = await this.supabase
      .from("favorites")
      .select("restaurant_id")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });

    if (error) {
      throw new Error(`Falha ao listar favoritos: ${error.message}`);
    }
    return (data ?? []).map((row) => row.restaurant_id);
  }

  async saveBenefitInterest(
    userId: string,
    restaurantId: string
  ): Promise<{ created: boolean; interest: BenefitInterest }> {
    const { data: inserted, error: insertError } = await this.supabase
      .from("benefit_interests")
      .upsert(
        { user_id: userId, restaurant_id: restaurantId },
        { onConflict: "user_id,restaurant_id", ignoreDuplicates: true }
      )
      .select("*")
      .maybeSingle();

    if (insertError) {
      throw new Error(`Falha ao registrar interesse em benefício: ${insertError.message}`);
    }

    if (inserted) {
      return {
        created: true,
        interest: {
          id: inserted.id,
          userId: inserted.user_id,
          restaurantId: inserted.restaurant_id,
          createdAt: inserted.created_at,
        },
      };
    }

    const { data: existing, error: selectError } = await this.supabase
      .from("benefit_interests")
      .select("*")
      .eq("user_id", userId)
      .eq("restaurant_id", restaurantId)
      .single();

    if (selectError || !existing) {
      throw new Error("Não foi possível confirmar o interesse em benefício.");
    }

    return {
      created: false,
      interest: {
        id: existing.id,
        userId: existing.user_id,
        restaurantId: existing.restaurant_id,
        createdAt: existing.created_at,
      },
    };
  }

  async createReservationIntent(input: {
    userId: string;
    restaurantId: string;
    partySize: number;
    desiredDate: string;
    period: ReservationPeriod;
  }): Promise<ReservationIntent> {
    const { data, error } = await this.supabase
      .from("reservation_intents")
      .insert({
        user_id: input.userId,
        restaurant_id: input.restaurantId,
        party_size: input.partySize,
        desired_date: input.desiredDate,
        period: input.period,
      })
      .select("*")
      .single();

    if (error || !data) {
      throw new Error(
        `Falha ao registrar intenção de reserva: ${error?.message ?? "desconhecido"}`
      );
    }

    return {
      id: data.id,
      userId: data.user_id,
      restaurantId: data.restaurant_id,
      partySize: data.party_size,
      desiredDate: data.desired_date,
      period: data.period as ReservationPeriod,
      createdAt: data.created_at,
    };
  }

  async getRestaurantUserState(
    userId: string,
    restaurantId: string
  ): Promise<RestaurantUserState> {
    const [favRes, benRes, resIntentRes] = await Promise.all([
      this.supabase
        .from("favorites")
        .select("id")
        .eq("user_id", userId)
        .eq("restaurant_id", restaurantId)
        .maybeSingle(),
      this.supabase
        .from("benefit_interests")
        .select("id")
        .eq("user_id", userId)
        .eq("restaurant_id", restaurantId)
        .maybeSingle(),
      this.supabase
        .from("reservation_intents")
        .select("*")
        .eq("user_id", userId)
        .eq("restaurant_id", restaurantId)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
    ]);

    const latest = resIntentRes.data
      ? {
          id: resIntentRes.data.id,
          userId: resIntentRes.data.user_id,
          restaurantId: resIntentRes.data.restaurant_id,
          partySize: resIntentRes.data.party_size,
          desiredDate: resIntentRes.data.desired_date,
          period: resIntentRes.data.period as ReservationPeriod,
          createdAt: resIntentRes.data.created_at,
        }
      : null;

    return {
      isFavorite: Boolean(favRes.data),
      hasBenefitInterest: Boolean(benRes.data),
      latestReservationIntent: latest,
    };
  }

  async recordEvent(input: RecordEventInput): Promise<void> {
    const { error } = await this.supabase.from("user_events").insert({
      user_id: input.userId,
      restaurant_id: input.restaurantId ?? null,
      event_type: input.eventType,
      normalized_filters: (input.normalizedFilters ?? null) as unknown as Json,
      results_count: input.resultsCount ?? null,
      metadata: (input.metadata ?? {}) as Json,
    });

    if (error) {
      throw new Error(`Falha ao registrar evento: ${error.message}`);
    }
  }
}
