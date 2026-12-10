import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import {
  hasSupabaseAuthCookie,
  SUPABASE_COOKIE_OPTIONS,
} from "./cookie-options";
import type { Database } from "./database.types";

/**
 * Executado apenas pelo Next.js `proxy.ts`.
 * Responsabilidade única: renovar o token JWT expirado via getClaims() e propagar cookies.
 * NÃO cria usuários anônimos e NÃO toma decisões de autorização.
 */
export async function refreshSupabaseSession(
  request: NextRequest
): Promise<NextResponse> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!supabaseUrl || !supabaseKey) {
    return NextResponse.next({ request });
  }

  // Fast-path: visitante sem cookie `sb-*` não possui sessão para renovar.
  // A autorização de rotas protegidas continua sendo validada no servidor via `requireUser()`.
  if (!hasSupabaseAuthCookie(request.cookies.getAll())) {
    return NextResponse.next({ request });
  }

  let response = NextResponse.next({ request });

  const supabase = createServerClient<Database>(supabaseUrl, supabaseKey, {
    cookieOptions: SUPABASE_COOKIE_OPTIONS,
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => {
          request.cookies.set(name, value);
        });
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, {
            ...options,
            httpOnly: true,
            sameSite: "lax",
            secure: process.env.NODE_ENV === "production",
          });
        });
      },
    },
  });

  // Valida JWT localmente/JWKS e renova sessão se expirada.
  await supabase.auth.getClaims();

  return response;
}
