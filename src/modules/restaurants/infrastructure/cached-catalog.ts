import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { createPublicSupabaseClient } from "@/infrastructure/supabase/public-client";
import type { Restaurant } from "../domain/restaurant";
import { mapRowToRestaurant } from "./supabase-restaurant-repository";

export const PUBLIC_CATALOG_CACHE_TAG = "restaurants";

/**
 * Carrega o catálogo público demonstrativo (`restaurants`) em uma única entrada
 * compartilhada entre instâncias serverless via `"use cache: remote"`.
 *
 * Isolamento garantido:
 * - Não acessa `cookies()`, `headers()` nem qualquer sessão de usuário.
 * - Utiliza `createPublicSupabaseClient()` (chave anon, sem service_role).
 * - Lê exclusivamente a tabela pública `restaurants` sob RLS `restaurants_public_read`.
 * - Retorna apenas objetos planos serializáveis do catálogo público (zero dados pessoais).
 */
export async function getCachedPublicCatalog(): Promise<Restaurant[]> {
  "use cache: remote";
  cacheTag(PUBLIC_CATALOG_CACHE_TAG);
  cacheLife({
    stale: 60,
    revalidate: 300,
    expire: 3600,
  });

  const supabase = createPublicSupabaseClient();
  const { data, error } = await supabase
    .from("restaurants")
    .select("*")
    .order("slug", { ascending: true });

  if (error) {
    throw new Error(`Falha ao carregar catálogo público: ${error.message}`);
  }

  return (data ?? []).map(mapRowToRestaurant);
}
