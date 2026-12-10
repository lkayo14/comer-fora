import "server-only";
import { createServerClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { AppError } from "@/shared/errors";
import { getServerEnv } from "../env";
import {
  hasSupabaseAuthCookie,
  SUPABASE_COOKIE_OPTIONS,
} from "./cookie-options";
import type { Database } from "./database.types";

export type AppSupabaseClient = SupabaseClient<Database>;

export interface SupabaseServerClientContext {
  supabase: AppSupabaseClient;
  hasAuthCookie: boolean;
}

export async function createSupabaseServerClientWithMeta(): Promise<SupabaseServerClientContext> {
  const env = getServerEnv();
  if (!env.NEXT_PUBLIC_SUPABASE_URL || !env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) {
    throw AppError.internal(
      "Supabase não configurado. Defina NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY."
    );
  }

  try {
    await connection();
  } catch {
    // Ignorado quando chamado em Route Handlers fora do ciclo de prerender
  }
  const cookieStore = await cookies();
  const requestCookies = cookieStore.getAll();
  const hasAuthCookie = hasSupabaseAuthCookie(requestCookies);

  const supabase = createServerClient<Database>(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    {
      cookieOptions: SUPABASE_COOKIE_OPTIONS,
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) => {
              cookieStore.set(name, value, {
                ...options,
                httpOnly: true,
                sameSite: "lax",
                secure: process.env.NODE_ENV === "production",
              });
            });
          } catch {
            // Chamado dentro de um Server Component (somente leitura).
            // A renovação de sessão acontece em proxy.ts e a criação em POST /api/session.
          }
        },
      },
    }
  );

  return { supabase, hasAuthCookie };
}

export async function createSupabaseServerClient(): Promise<AppSupabaseClient> {
  const { supabase } = await createSupabaseServerClientWithMeta();
  return supabase;
}
