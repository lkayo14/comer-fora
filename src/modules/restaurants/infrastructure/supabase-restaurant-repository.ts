import type { AppSupabaseClient } from "@/infrastructure/supabase/server-client";
import type { Database } from "@/infrastructure/supabase/database.types";
import type {
  Restaurant,
  RestaurantCandidateQuery,
} from "../domain/restaurant";
import type { RestaurantRepository } from "../domain/restaurant-repository";
import type {
  AmbienceTag,
  Cuisine,
  Neighborhood,
  Occasion,
  PriceLevel,
} from "../domain/vocabulary";

export type RestaurantRow = Database["public"]["Tables"]["restaurants"]["Row"];

export function mapRowToRestaurant(row: RestaurantRow): Restaurant {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    description: row.description,
    cuisine: row.cuisine as Cuisine,
    neighborhood: row.neighborhood as Neighborhood,
    city: row.city,
    occasions: row.occasions as Occasion[],
    ambienceTags: row.ambience_tags as AmbienceTag[],
    priceLevel: row.price_level as PriceLevel,
    averageTicketMin: row.average_ticket_min,
    averageTicketMax: row.average_ticket_max,
    benefitAvailable: row.benefit_available,
    demoBenefitTitle: row.demo_benefit_title,
    demoBenefitDescription: row.demo_benefit_description,
    reservationAvailable: row.reservation_available,
    remoteQueueAvailable: row.remote_queue_available,
    familyFriendly: row.family_friendly,
    imageUrl: row.image_url,
    galleryUrls:
      row.gallery_urls.length > 0 ? row.gallery_urls : [row.image_url],
    isDemo: row.is_demo,
    createdAt: row.created_at,
  };
}

export class SupabaseRestaurantRepository implements RestaurantRepository {
  constructor(private readonly supabase: AppSupabaseClient) {}

  async findCandidates(query: RestaurantCandidateQuery): Promise<Restaurant[]> {
    let builder = this.supabase.from("restaurants").select("*");

    if (query.occasion) {
      builder = builder.contains("occasions", [query.occasion]);
    }
    if (query.cuisines && query.cuisines.length > 0) {
      builder = builder.in("cuisine", [...query.cuisines]);
    }
    if (query.neighborhoods && query.neighborhoods.length > 0) {
      builder = builder.in("neighborhood", [...query.neighborhoods]);
    }
    if (query.budgetMaxPerPerson !== null && query.budgetMaxPerPerson !== undefined) {
      builder = builder.lte("average_ticket_min", query.budgetMaxPerPerson);
    }
    if (query.requireBenefit) {
      builder = builder.eq("benefit_available", true);
    }
    if (query.requireReservation) {
      builder = builder.eq("reservation_available", true);
    }
    if (query.requireFamilyFriendly) {
      builder = builder.eq("family_friendly", true);
    }

    const { data, error } = await builder.order("slug", { ascending: true });
    if (error) {
      throw new Error(`Falha ao consultar restaurantes: ${error.message}`);
    }
    return (data ?? []).map(mapRowToRestaurant);
  }

  async findAll(): Promise<Restaurant[]> {
    const { data, error } = await this.supabase
      .from("restaurants")
      .select("*")
      .order("slug", { ascending: true });
    if (error) {
      throw new Error(`Falha ao listar catálogo: ${error.message}`);
    }
    return (data ?? []).map(mapRowToRestaurant);
  }

  async findBySlug(slug: string): Promise<Restaurant | null> {
    const { data, error } = await this.supabase
      .from("restaurants")
      .select("*")
      .eq("slug", slug)
      .maybeSingle();
    if (error) {
      throw new Error(`Falha ao buscar restaurante: ${error.message}`);
    }
    return data ? mapRowToRestaurant(data) : null;
  }

  async findById(id: string): Promise<Restaurant | null> {
    const { data, error } = await this.supabase
      .from("restaurants")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    if (error) {
      throw new Error(`Falha ao buscar restaurante por ID: ${error.message}`);
    }
    return data ? mapRowToRestaurant(data) : null;
  }

  async findByIds(ids: readonly string[]): Promise<Restaurant[]> {
    if (ids.length === 0) return [];
    const { data, error } = await this.supabase
      .from("restaurants")
      .select("*")
      .in("id", [...ids]);
    if (error) {
      throw new Error(`Falha ao buscar lista de restaurantes: ${error.message}`);
    }
    const byId = new Map((data ?? []).map((row) => [row.id, mapRowToRestaurant(row)]));
    return ids
      .map((id) => byId.get(id))
      .filter((r): r is Restaurant => r !== undefined);
  }
}
