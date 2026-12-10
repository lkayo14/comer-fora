import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { AppError } from "@/shared/errors";
import { getServerEnv } from "../env";
import type { Database } from "./database.types";

/**
 * Cliente Supabase exclusivamente público (chave anon, sem cookies, sem sessão
 * e sem SUPABASE_SERVICE_ROLE_KEY).
 *
 * Usado apenas para leitura de dados públicos sob RLS de leitura pública
 * (ex.: catálogo demonstrativo `restaurants`), garantindo isolamento físico
 * entre o cache compartilhado e qualquer dado personalizado por usuário.
 */
export function createPublicSupabaseClient(): SupabaseClient<Database> {
  const env = getServerEnv();
  if (!env.NEXT_PUBLIC_SUPABASE_URL || !env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) {
    throw AppError.internal(
      "Supabase não configurado. Defina NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY."
    );
  }

  return createClient<Database>(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    }
  );
}
