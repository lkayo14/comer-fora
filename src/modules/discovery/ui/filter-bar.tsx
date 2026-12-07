"use client";

import { SlidersHorizontal, X } from "lucide-react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  AMBIENCE_LABELS,
  CUISINE_LABELS,
  CUISINES,
  NEIGHBORHOODS,
  OCCASION_LABELS,
  OCCASIONS,
  WHEN_LABELS,
  type Cuisine,
  type Neighborhood,
  type Occasion,
} from "@/modules/restaurants/domain/vocabulary";
import {
  createEmptyFilters,
  normalizeFilters,
  serializeFiltersToQueryString,
  type SearchFilters,
  type SortOrder,
} from "../domain/search-filters";
import { cn } from "@/shared/utils";

interface FilterBarProps {
  filters: SearchFilters;
  sort: SortOrder;
  source: "ai" | "fallback" | "manual" | "mood" | null;
}

const BUDGET_PRESETS = [60, 100, 150, 220, 350] as const;

/**
 * Barra "Entendemos assim" + painel manual de ajustes.
 * Toda alteração navega apenas via querystring — ZERO chamadas de IA.
 */
export function FilterBar({ filters, sort, source }: FilterBarProps) {
  const [panelOpen, setPanelOpen] = useState(false);
  const router = useRouter();

  function navigateWith(nextFilters: SearchFilters, nextSort: SortOrder = sort) {
    const qs = serializeFiltersToQueryString(nextFilters, {
      sort: nextSort,
      source: source === "fallback" ? "fallback" : null,
    });
    router.push(`/explore${qs}`);
  }

  const chips: Array<{ key: string; label: string; onRemove: () => void }> = [];

  if (filters.occasion) {
    chips.push({
      key: `occ-${filters.occasion}`,
      label: `Ocasião: ${OCCASION_LABELS[filters.occasion]}`,
      onRemove: () => navigateWith(normalizeFilters({ ...filters, occasion: null })),
    });
  }

  for (const tag of filters.ambience) {
    chips.push({
      key: `amb-${tag}`,
      label: `Clima: ${AMBIENCE_LABELS[tag]}`,
      onRemove: () =>
        navigateWith(
          normalizeFilters({
            ...filters,
            ambience: filters.ambience.filter((t) => t !== tag),
          })
        ),
    });
  }

  for (const cuisine of filters.cuisines) {
    chips.push({
      key: `cui-${cuisine}`,
      label: CUISINE_LABELS[cuisine],
      onRemove: () =>
        navigateWith(
          normalizeFilters({
            ...filters,
            cuisines: filters.cuisines.filter((c) => c !== cuisine),
          })
        ),
    });
  }

  for (const hood of filters.neighborhoods) {
    chips.push({
      key: `hood-${hood}`,
      label: `Bairro: ${hood}`,
      onRemove: () =>
        navigateWith(
          normalizeFilters({
            ...filters,
            neighborhoods: filters.neighborhoods.filter((n) => n !== hood),
          })
        ),
    });
  }

  if (filters.budgetMaxPerPerson !== null) {
    chips.push({
      key: "budget",
      label: `Até R$ ${filters.budgetMaxPerPerson}/pessoa`,
      onRemove: () =>
        navigateWith(normalizeFilters({ ...filters, budgetMaxPerPerson: null })),
    });
  }

  if (filters.partySize !== null) {
    chips.push({
      key: "party",
      label: `${filters.partySize} ${filters.partySize === 1 ? "pessoa" : "pessoas"}`,
      onRemove: () =>
        navigateWith(normalizeFilters({ ...filters, partySize: null })),
    });
  }

  if (filters.when) {
    chips.push({
      key: "when",
      label: WHEN_LABELS[filters.when],
      onRemove: () => navigateWith(normalizeFilters({ ...filters, when: null })),
    });
  }

  if (filters.requirements.benefit) {
    chips.push({
      key: "req-benefit",
      label: "Com benefício",
      onRemove: () =>
        navigateWith(
          normalizeFilters({
            ...filters,
            requirements: { ...filters.requirements, benefit: false },
          })
        ),
    });
  }

  if (filters.requirements.reservation) {
    chips.push({
      key: "req-reservation",
      label: "Com reserva",
      onRemove: () =>
        navigateWith(
          normalizeFilters({
            ...filters,
            requirements: { ...filters.requirements, reservation: false },
          })
        ),
    });
  }

  if (filters.requirements.familyFriendly) {
    chips.push({
      key: "req-family",
      label: "Para famílias",
      onRemove: () =>
        navigateWith(
          normalizeFilters({
            ...filters,
            requirements: { ...filters.requirements, familyFriendly: false },
          })
        ),
    });
  }

  function toggleNeighborhood(hood: Neighborhood) {
    const exists = filters.neighborhoods.includes(hood);
    const next = exists
      ? filters.neighborhoods.filter((n) => n !== hood)
      : [...filters.neighborhoods, hood];
    navigateWith(normalizeFilters({ ...filters, neighborhoods: next }));
  }

  function toggleOccasion(occ: Occasion) {
    navigateWith(
      normalizeFilters({
        ...filters,
        occasion: filters.occasion === occ ? null : occ,
      })
    );
  }

  function toggleCuisine(cuisine: Cuisine) {
    const exists = filters.cuisines.includes(cuisine);
    const next = exists
      ? filters.cuisines.filter((c) => c !== cuisine)
      : [...filters.cuisines, cuisine];
    navigateWith(normalizeFilters({ ...filters, cuisines: next }));
  }

  return (
    <div className="space-y-4 rounded-3xl border border-border bg-surface p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
            {chips.length > 0 ? "Entendemos assim:" : "Todos os lugares:"}
          </span>

          {chips.map((chip) => (
            <button
              key={chip.key}
              type="button"
              onClick={chip.onRemove}
              aria-label={`Remover filtro ${chip.label}`}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-coral/25 bg-coral-soft px-3 text-xs font-semibold text-coral-text transition-colors hover:bg-coral hover:text-white"
            >
              {chip.label}
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ))}

          {chips.length > 0 ? (
            <button
              type="button"
              onClick={() => navigateWith(createEmptyFilters(), "relevance")}
              className="min-h-9 px-2 text-xs font-medium text-ink-subtle underline hover:text-ink"
            >
              Limpar tudo
            </button>
          ) : null}
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="explore-sort" className="sr-only">
            Ordenar resultados
          </label>
          <select
            id="explore-sort"
            value={sort}
            onChange={(e) => navigateWith(filters, e.target.value as SortOrder)}
            className="min-h-10 rounded-full border border-border bg-cream px-3.5 text-xs font-semibold text-ink"
          >
            <option value="relevance">Mais compatíveis</option>
            <option value="price_asc">Menor ticket médio</option>
            <option value="price_desc">Maior ticket médio</option>
          </select>

          <button
            type="button"
            aria-expanded={panelOpen}
            onClick={() => setPanelOpen((prev) => !prev)}
            className={cn(
              "inline-flex min-h-10 items-center gap-2 rounded-full border px-4 text-xs font-semibold transition-colors",
              panelOpen
                ? "border-ink bg-ink text-white"
                : "border-border bg-cream text-ink hover:bg-sand"
            )}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            Ajustar filtros
          </button>
        </div>
      </div>

      {/* Faixa rápida clássica por tipo de comida (sem chamar IA) */}
      <div
        role="group"
        aria-label="Filtrar por tipo de comida"
        className="no-scrollbar flex items-center gap-2 overflow-x-auto border-t border-border/70 pt-3"
      >
        <button
          type="button"
          aria-pressed={filters.cuisines.length === 0}
          onClick={() => navigateWith(normalizeFilters({ ...filters, cuisines: [] }))}
          className={cn(
            "min-h-9 shrink-0 rounded-full border px-3.5 text-xs font-semibold transition-colors",
            filters.cuisines.length === 0
              ? "border-ink bg-ink text-white"
              : "border-border bg-cream text-ink-muted hover:text-ink"
          )}
        >
          Todas as comidas
        </button>
        {CUISINES.map((cuisine) => {
          const active = filters.cuisines.includes(cuisine);
          return (
            <button
              key={cuisine}
              type="button"
              aria-pressed={active}
              onClick={() => toggleCuisine(cuisine)}
              className={cn(
                "min-h-9 shrink-0 rounded-full border px-3.5 text-xs font-medium transition-colors",
                active
                  ? "border-coral bg-coral text-white"
                  : "border-border bg-cream text-ink-muted hover:border-coral/40 hover:text-ink"
              )}
            >
              {CUISINE_LABELS[cuisine]}
            </button>
          );
        })}
      </div>

      {panelOpen ? (
        <div className="space-y-5 border-t border-border pt-4">
          {/* Ocasiões */}
          <div>
            <p className="text-xs font-semibold text-ink">Ocasião / Mood</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {OCCASIONS.map((occ) => {
                const active = filters.occasion === occ;
                return (
                  <button
                    key={occ}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleOccasion(occ)}
                    className={cn(
                      "min-h-9 rounded-full border px-3.5 text-xs font-medium transition-colors",
                      active
                        ? "border-coral bg-coral text-white"
                        : "border-border bg-cream text-ink-muted hover:text-ink"
                    )}
                  >
                    {OCCASION_LABELS[occ]}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Culinária / Tipo de comida */}
          <div>
            <p className="text-xs font-semibold text-ink">
              Tipo de comida / Culinária
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {CUISINES.map((cuisine) => {
                const active = filters.cuisines.includes(cuisine);
                return (
                  <button
                    key={cuisine}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleCuisine(cuisine)}
                    className={cn(
                      "min-h-9 rounded-full border px-3.5 text-xs font-medium transition-colors",
                      active
                        ? "border-coral bg-coral text-white"
                        : "border-border bg-cream text-ink-muted hover:text-ink"
                    )}
                  >
                    {CUISINE_LABELS[cuisine]}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Bairros */}
          <div>
            <p className="text-xs font-semibold text-ink">Bairros (São Paulo)</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {NEIGHBORHOODS.map((hood) => {
                const active = filters.neighborhoods.includes(hood);
                return (
                  <button
                    key={hood}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleNeighborhood(hood)}
                    className={cn(
                      "min-h-9 rounded-full border px-3.5 text-xs font-medium transition-colors",
                      active
                        ? "border-coral bg-coral text-white"
                        : "border-border bg-cream text-ink-muted hover:text-ink"
                    )}
                  >
                    {hood}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Orçamento */}
          <div>
            <p className="text-xs font-semibold text-ink">
              Orçamento máximo por pessoa
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {BUDGET_PRESETS.map((amount) => {
                const active = filters.budgetMaxPerPerson === amount;
                return (
                  <button
                    key={amount}
                    type="button"
                    aria-pressed={active}
                    onClick={() =>
                      navigateWith(
                        normalizeFilters({
                          ...filters,
                          budgetMaxPerPerson: active ? null : amount,
                        })
                      )
                    }
                    className={cn(
                      "min-h-9 rounded-full border px-3.5 text-xs font-medium transition-colors",
                      active
                        ? "border-coral bg-coral text-white"
                        : "border-border bg-cream text-ink-muted hover:text-ink"
                    )}
                  >
                    Até R$ {amount}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Requisitos */}
          <div>
            <p className="text-xs font-semibold text-ink">Requisitos</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <button
                type="button"
                aria-pressed={filters.requirements.benefit}
                onClick={() =>
                  navigateWith(
                    normalizeFilters({
                      ...filters,
                      requirements: {
                        ...filters.requirements,
                        benefit: !filters.requirements.benefit,
                      },
                    })
                  )
                }
                className={cn(
                  "min-h-9 rounded-full border px-3.5 text-xs font-medium",
                  filters.requirements.benefit
                    ? "border-coral bg-coral text-white"
                    : "border-border bg-cream text-ink-muted hover:text-ink"
                )}
              >
                Apenas com benefício demonstrativo
              </button>

              <button
                type="button"
                aria-pressed={filters.requirements.reservation}
                onClick={() =>
                  navigateWith(
                    normalizeFilters({
                      ...filters,
                      requirements: {
                        ...filters.requirements,
                        reservation: !filters.requirements.reservation,
                      },
                    })
                  )
                }
                className={cn(
                  "min-h-9 rounded-full border px-3.5 text-xs font-medium",
                  filters.requirements.reservation
                    ? "border-coral bg-coral text-white"
                    : "border-border bg-cream text-ink-muted hover:text-ink"
                )}
              >
                Aceita intenção de reserva
              </button>

              <button
                type="button"
                aria-pressed={filters.requirements.familyFriendly}
                onClick={() =>
                  navigateWith(
                    normalizeFilters({
                      ...filters,
                      requirements: {
                        ...filters.requirements,
                        familyFriendly: !filters.requirements.familyFriendly,
                      },
                    })
                  )
                }
                className={cn(
                  "min-h-9 rounded-full border px-3.5 text-xs font-medium",
                  filters.requirements.familyFriendly
                    ? "border-coral bg-coral text-white"
                    : "border-border bg-cream text-ink-muted hover:text-ink"
                )}
              >
                Preparado para famílias
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
