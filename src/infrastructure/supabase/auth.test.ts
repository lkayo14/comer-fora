import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { AppError } from "@/shared/errors";
import type { AppSupabaseClient } from "./server-client";
import { hasSupabaseAuthCookie } from "./cookie-options";
import {
  ensureAnonymousSession,
  getOptionalUser,
  requireUser,
} from "./auth";

function createMockSupabase(options: {
  claims?: Record<string, unknown> | null;
  claimsError?: Error | null;
  anonUserId?: string;
}) {
  const getClaims = vi.fn(async () => ({
    data: options.claims ? { claims: options.claims } : null,
    error: options.claimsError ?? null,
  }));
  const signInAnonymously = vi.fn(async () => ({
    data: options.anonUserId
      ? { user: { id: options.anonUserId, is_anonymous: true } }
      : { user: null },
    error: options.anonUserId ? null : new Error("anon failed"),
  }));

  return {
    client: {
      auth: {
        getClaims,
        signInAnonymously,
      },
    } as unknown as AppSupabaseClient,
    getClaims,
    signInAnonymously,
  };
}

describe("Fast-path de cookie e autenticação no servidor", () => {
  it("detecta corretamente a presença de cookies de sessão do Supabase (`sb-*`)", () => {
    expect(hasSupabaseAuthCookie([])).toBe(false);
    expect(hasSupabaseAuthCookie([{ name: "_vercel_jwt" }, { name: "theme" }])).toBe(
      false
    );
    expect(
      hasSupabaseAuthCookie([{ name: "sb-edyrypjdcdbkqziglcai-auth-token" }])
    ).toBe(true);
    expect(
      hasSupabaseAuthCookie([
        { name: "other" },
        { name: "sb-edyrypjdcdbkqziglcai-auth-token.0" },
      ])
    ).toBe(true);
  });

  it("getOptionalUser pula getClaims() quando hasAuthCookie é false", async () => {
    const mock = createMockSupabase({
      claims: { sub: "user-123", is_anonymous: true },
    });

    const user = await getOptionalUser(mock.client, { hasAuthCookie: false });
    expect(user).toBeNull();
    expect(mock.getClaims).not.toHaveBeenCalled();
  });

  it("getOptionalUser consulta getClaims() quando hasAuthCookie é true ou omitido", async () => {
    const mock = createMockSupabase({
      claims: { sub: "user-123", is_anonymous: true },
    });

    const user = await getOptionalUser(mock.client, { hasAuthCookie: true });
    expect(user).toEqual({ userId: "user-123", isAnonymous: true });
    expect(mock.getClaims).toHaveBeenCalledTimes(1);
  });

  it("requireUser valida obrigatoriamente via getClaims() e lança 401 quando ausente ou com erro", async () => {
    const missingMock = createMockSupabase({ claims: null });
    await expect(requireUser(missingMock.client)).rejects.toMatchObject({
      code: "UNAUTHENTICATED",
      status: 401,
    });
    expect(missingMock.getClaims).toHaveBeenCalledTimes(1);

    const errorMock = createMockSupabase({
      claims: null,
      claimsError: new Error("invalid jwt"),
    });
    await expect(requireUser(errorMock.client)).rejects.toBeInstanceOf(AppError);
    expect(errorMock.getClaims).toHaveBeenCalledTimes(1);

    const validMock = createMockSupabase({
      claims: { sub: "user-456", is_anonymous: true },
    });
    await expect(requireUser(validMock.client)).resolves.toEqual({
      userId: "user-456",
      isAnonymous: true,
    });
    expect(validMock.getClaims).toHaveBeenCalledTimes(1);
  });

  it("ensureAnonymousSession reaproveita sessão válida ou cria nova quando ausente", async () => {
    const existingMock = createMockSupabase({
      claims: { sub: "existing-user", is_anonymous: true },
    });
    await expect(ensureAnonymousSession(existingMock.client)).resolves.toEqual({
      userId: "existing-user",
      isAnonymous: true,
    });
    expect(existingMock.signInAnonymously).not.toHaveBeenCalled();

    const newMock = createMockSupabase({
      claims: null,
      anonUserId: "new-anon-user",
    });
    await expect(ensureAnonymousSession(newMock.client)).resolves.toEqual({
      userId: "new-anon-user",
      isAnonymous: true,
    });
    expect(newMock.signInAnonymously).toHaveBeenCalledTimes(1);
  });
});
