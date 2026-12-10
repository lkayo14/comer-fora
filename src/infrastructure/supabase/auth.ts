import "server-only";
import { AppError } from "@/shared/errors";
import type { AppSupabaseClient } from "./server-client";

export interface AuthenticatedUser {
  userId: string;
  isAnonymous: boolean;
}

function extractUserFromClaims(
  claims: Record<string, unknown> | null | undefined
): AuthenticatedUser | null {
  if (!claims || typeof claims.sub !== "string" || claims.sub.length === 0) {
    return null;
  }
  return {
    userId: claims.sub,
    isAnonymous: Boolean(claims.is_anonymous),
  };
}

async function readClaimsUser(
  supabase: AppSupabaseClient
): Promise<AuthenticatedUser | null> {
  const { data, error } = await supabase.auth.getClaims();
  if (error) return null;
  return extractUserFromClaims(
    data?.claims as Record<string, unknown> | undefined
  );
}

/**
 * Leitura opcional da identidade no servidor (Server Components).
 * Nunca cria sessão anônima, pois Server Components não gravam cookies.
 * Quando `options.hasAuthCookie === false`, evita acionar `getClaims()` sem cookie `sb-*`.
 */
export async function getOptionalUser(
  supabase: AppSupabaseClient,
  options?: { hasAuthCookie?: boolean }
): Promise<AuthenticatedUser | null> {
  if (options?.hasAuthCookie === false) {
    return null;
  }
  return readClaimsUser(supabase);
}

/**
 * Validação obrigatória em cada Route Handler protegido.
 * Não confia em proxy.ts nem em fast-path de cookie: valida o JWT no servidor via
 * `supabase.auth.getClaims()` e devolve 401 se ausente ou inválido.
 */
export async function requireUser(
  supabase: AppSupabaseClient
): Promise<AuthenticatedUser> {
  const user = await readClaimsUser(supabase);
  if (!user) {
    throw AppError.unauthenticated(
      "Sessão ausente ou expirada. Inicie a sessão antes de continuar."
    );
  }
  return user;
}

/**
 * Chamado EXCLUSIVAMENTE por POST /api/session (Route Handler que pode gravar cookies).
 * Se não houver sessão válida, executa signInAnonymously() e grava os cookies na resposta.
 */
export async function ensureAnonymousSession(
  supabase: AppSupabaseClient
): Promise<AuthenticatedUser> {
  const existing = await readClaimsUser(supabase);
  if (existing) {
    return existing;
  }

  const { data, error } = await supabase.auth.signInAnonymously();
  if (error || !data.user) {
    throw AppError.unauthenticated(
      "Não foi possível iniciar uma sessão anônima no Supabase Auth."
    );
  }

  return {
    userId: data.user.id,
    isAnonymous: Boolean(data.user.is_anonymous ?? true),
  };
}
