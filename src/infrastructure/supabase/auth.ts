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

/**
 * Leitura opcional da identidade no servidor (Server Components).
 * Nunca cria sessão anônima, pois Server Components não gravam cookies.
 */
export async function getOptionalUser(
  supabase: AppSupabaseClient
): Promise<AuthenticatedUser | null> {
  const { data, error } = await supabase.auth.getClaims();
  if (error) return null;
  return extractUserFromClaims(
    data?.claims as Record<string, unknown> | undefined
  );
}

/**
 * Validação obrigatória em cada Route Handler protegido.
 * Não confia exclusivamente em proxy.ts: valida o JWT no servidor e devolve 401 se ausente.
 */
export async function requireUser(
  supabase: AppSupabaseClient
): Promise<AuthenticatedUser> {
  const user = await getOptionalUser(supabase);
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
  const existing = await getOptionalUser(supabase);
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
