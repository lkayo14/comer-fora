"use client";

import { useEffect, useRef } from "react";
import type { SearchFilters } from "@/modules/discovery/domain/search-filters";
import { apiRequest } from "@/shared/http/api-client";

interface TrackEventProps {
  type: "search_results_shown" | "restaurant_viewed";
  restaurantId?: string;
  normalizedFilters?: SearchFilters;
  resultsCount?: number;
}

/**
 * Registra eventos de visualização/exibição de forma silenciosa (não bloqueia a UI).
 */
export function TrackEvent({
  type,
  restaurantId,
  normalizedFilters,
  resultsCount,
}: TrackEventProps) {
  const sentKeyRef = useRef<string | null>(null);
  const key = JSON.stringify({ type, restaurantId, normalizedFilters, resultsCount });

  useEffect(() => {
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
    }).catch(() => {
      // Telemetria jamais interrompe a experiência do usuário
    });
  }, [key, normalizedFilters, restaurantId, resultsCount, type]);

  return null;
}
