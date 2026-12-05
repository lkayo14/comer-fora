import type { NextRequest } from "next/server";
import { AppError } from "@/shared/errors";

/**
 * Proteção CSRF em rotas mutáveis com cookie de sessão.
 * Rejeita requisições cross-origin com 403 FORBIDDEN_ORIGIN.
 */
export function assertSameOrigin(request: NextRequest): void {
  const origin = request.headers.get("origin");
  const host =
    request.headers.get("x-forwarded-host") ?? request.headers.get("host");

  if (!host) {
    throw AppError.forbiddenOrigin();
  }

  if (origin) {
    let originHost: string;
    try {
      originHost = new URL(origin).host;
    } catch {
      throw AppError.forbiddenOrigin();
    }
    if (originHost.toLowerCase() !== host.toLowerCase()) {
      throw AppError.forbiddenOrigin();
    }
    return;
  }

  // Fallback para clientes que enviam Referer sem Origin
  const referer = request.headers.get("referer");
  if (referer) {
    let refererHost: string;
    try {
      refererHost = new URL(referer).host;
    } catch {
      throw AppError.forbiddenOrigin();
    }
    if (refererHost.toLowerCase() !== host.toLowerCase()) {
      throw AppError.forbiddenOrigin();
    }
  }
}
