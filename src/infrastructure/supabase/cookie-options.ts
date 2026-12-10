import type { CookieOptionsWithName } from "@supabase/ssr";

/**
 * Como não existe browser client do Supabase (todas as operações ocorrem no servidor),
 * os cookies de sessão podem ser httpOnly, sameSite=lax e secure em produção.
 */
export const SUPABASE_COOKIE_OPTIONS: CookieOptionsWithName = {
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
  path: "/",
};

/**
 * Verifica de forma barata se há algum cookie de sessão do Supabase (`sb-*`).
 * Usado apenas como fast-path em leituras opcionais e renovação de proxy;
 * rotas protegidas continuam validando o JWT obrigatoriamente via `requireUser()`.
 */
export function hasSupabaseAuthCookie(
  cookies: ReadonlyArray<{ name: string }>
): boolean {
  return cookies.some((cookie) => cookie.name.startsWith("sb-"));
}
