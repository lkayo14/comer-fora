import type { Restaurant, RestaurantCandidateQuery } from "./restaurant";

export interface RestaurantRepository {
  findCandidates(query: RestaurantCandidateQuery): Promise<Restaurant[]>;
  findAll(): Promise<Restaurant[]>;
  findBySlug(slug: string): Promise<Restaurant | null>;
  findById(id: string): Promise<Restaurant | null>;
  findByIds(ids: readonly string[]): Promise<Restaurant[]>;
}
