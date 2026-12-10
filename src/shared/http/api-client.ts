"use client";

export interface ApiErrorPayload {
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

export class ApiClientError extends Error {
  readonly status: number;
  readonly code: string;
  readonly retryAfterSeconds?: number;

  constructor(options: {
    status: number;
    code: string;
    message: string;
    retryAfterSeconds?: number;
  }) {
    super(options.message);
    this.name = "ApiClientError";
    this.status = options.status;
    this.code = options.code;
    this.retryAfterSeconds = options.retryAfterSeconds;
  }
}

let sessionReady = false;
let sessionPromise: Promise<void> | null = null;

export function hasActiveClientSession(): boolean {
  return sessionReady;
}

/**
 * Single-flight no client: garante que múltiplas ações simultâneas criem no máximo
 * 1 sessão anônima por aba via POST /api/session.
 */
export async function ensureClientSession(force = false): Promise<void> {
  if (sessionReady && !force) return;
  if (sessionPromise && !force) return sessionPromise;

  sessionPromise = fetch("/api/session", {
    method: "POST",
    credentials: "same-origin",
  })
    .then(async (res) => {
      if (!res.ok) {
        let message = "Não foi possível iniciar a sessão.";
        try {
          const data = (await res.json()) as Partial<ApiErrorPayload>;
          if (data.error?.message) message = data.error.message;
        } catch {
          // ignora
        }
        throw new ApiClientError({
          status: res.status,
          code: "UNAUTHENTICATED",
          message,
        });
      }
      sessionReady = true;
    })
    .finally(() => {
      sessionPromise = null;
    });

  return sessionPromise;
}

export async function apiRequest<T>(
  path: string,
  options: {
    method: "POST" | "DELETE";
    body?: unknown;
    requiresSession?: boolean;
  }
): Promise<T> {
  const requiresSession = options.requiresSession ?? true;
  if (requiresSession) {
    await ensureClientSession();
  }

  const perform = async () =>
    fetch(path, {
      method: options.method,
      credentials: "same-origin",
      headers:
        options.body !== undefined
          ? { "Content-Type": "application/json" }
          : undefined,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });

  let response = await perform();

  // Se a sessão expirou entre chamadas, recria uma vez e repete
  if (response.status === 401 && requiresSession) {
    sessionReady = false;
    await ensureClientSession(true);
    response = await perform();
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const contentType = response.headers.get("content-type") ?? "";
  const isJson = contentType.includes("application/json");
  const payload = isJson ? await response.json() : null;

  if (!response.ok) {
    const errPayload = payload as Partial<ApiErrorPayload> | null;
    const retryAfterHeader = response.headers.get("retry-after");
    const retryAfterSeconds = retryAfterHeader ? Number(retryAfterHeader) : undefined;
    throw new ApiClientError({
      status: response.status,
      code: errPayload?.error?.code ?? "INTERNAL_ERROR",
      message:
        errPayload?.error?.message ?? "Não foi possível concluir a operação.",
      retryAfterSeconds: Number.isFinite(retryAfterSeconds)
        ? retryAfterSeconds
        : undefined,
    });
  }

  return payload as T;
}
