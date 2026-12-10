"use client";

import { useEffect, useRef } from "react";
import type { SearchFilters } from "@/modules/discovery/domain/search-filters";
import { apiRequest, hasActiveClientSession } from "@/shared/http/api-client";

interface TrackEventProps {
  type: "search_results_shown" | "restaurant_viewed";
  restaurantId?: string;
  normalizedFilters?: SearchFilters;
  resultsCount?: number;
  /** Derivado no Server Component via getOptionalUser() (sem expor cookies httpOnly). */
  hasSession: boolean;
  /**
   * Permite criar sessão anônima apenas em descobertas intencionais (Moods,
   * experiências, busca ou filtros ativos). Em aberturas passivas (/explore vazio
   * ou /restaurants/[slug] direto sem sessão), permanece false.
   */
  allowSessionCreation?: boolean;
  debounceMs?: number;
}

/**
 * Registra eventos de visualização/exibição de forma silenciosa (não bloqueia a UI).
 * - Deduplica por chave canônica para evitar chamadas duplicadas.
 * - Aplica debounce (600 ms padrão em `search_results_shown`) para absorver cliques rápidos.
 * - Nunca cria sessões anônimas em aberturas passivas de páginas.
 */
export function TrackEvent({
  type,
  restaurantId,
  normalizedFilters,
  resultsCount,
  hasSession,
  allowSessionCreation = false,
  debounceMs,
}: TrackEventProps) {
  const sentKeyRef = useRef<string | null>(null);
  const key = JSON.stringify({
    type,
    restaurantId: restaurantId ?? null,
    normalizedFilters: normalizedFilters ?? null,
    resultsCount: resultsCount ?? null,
  });

  const effectiveDebounceMs =
    debounceMs ?? (type === "search_results_shown" ? 600 : 0);

  useEffect(() => {
    const canTrack =
      hasSession || hasActiveClientSession() || Boolean(allowSessionCreation);
    if (!canTrack) return;
    if (sentKeyRef.current === key) return;

    const send = () => {
      if (sentKeyRef.current === key) return;
      sentKeyRef.current = key;

      void apiRequest("/api/events", {
        method: "POST",
        body: {
          type,
          restaurantId: restaurantId ?? null,
          normalizedFilters: normalizedFilters ?? null,
          resultsCount: resultsCount ?? null,
        },
        requiresSession: true,
      }).catch(() => {
        // Permite tentar novamente se a rede falhar; telemetria jamais interrompe a UI
        if (sentKeyRef.current === key) {
          sentKeyRef.current = null;
        }
      });
    };

    if (effectiveDebounceMs <= 0) {
      send();
      return;
    }

    const timer = window.setTimeout(send, effectiveDebounceMs);
    return () => {
      window.clearTimeout(timer);
    };
  }, [
    allowSessionCreation,
    effectiveDebounceMs,
    hasSession,
    key,
    normalizedFilters,
    restaurantId,
    resultsCount,
    type,
  ]);

  return null;
}
