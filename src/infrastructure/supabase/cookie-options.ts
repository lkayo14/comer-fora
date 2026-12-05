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
