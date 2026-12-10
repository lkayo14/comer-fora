"use client";

import { Loader2, SlidersHorizontal, X } from "lucide-react";
import { useOptimistic, useState, useTransition } from "react";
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
  type ExploreSource,
  type SearchFilters,
  type SortOrder,
} from "../domain/search-filters";
import { cn } from "@/shared/utils";

interface FilterBarProps {
  filters: SearchFilters;
  sort: SortOrder;
  source: ExploreSource | null;
}

const BUDGET_PRESETS = [60, 100, 150, 220, 350] as const;

/**
 * Barra "Entendemos assim" + painel manual de ajustes.
 * Toda alteração navega apenas via querystring — ZERO chamadas de IA.
 * Usa `useOptimistic` + `useTransition` para feedback visual no próximo frame,
 * preservando `router.push(..., { scroll: false })` para filtros (botão Voltar intacto)
 * e `router.replace(..., { scroll: false })` apenas para ordenação (`sort`).
 */
export function FilterBar({ filters, sort, source }: FilterBarProps) {
  const [panelOpen, setPanelOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [optimisticState, setOptimisticState] = useOptimistic(
    { filters, sort },
    (_current, next: { filters: SearchFilters; sort: SortOrder }) => next
  );
  const router = useRouter();

  const activeFilters = optimisticState.filters;
  const activeSort = optimisticState.sort;

  function navigateWith(
    nextFilters: SearchFilters,
    nextSort: SortOrder = activeSort,
    navigationMode: "push" | "replace" = "push"
  ) {
    const qs = serializeFiltersToQueryString(nextFilters, {
      sort: nextSort,
      source: source === "fallback" ? "fallback" : null,
    });
    const targetUrl = `/explore${qs}`;
    startTransition(() => {
      setOptimisticState({ filters: nextFilters, sort: nextSort });
      if (navigationMode === "replace") {
        router.replace(targetUrl, { scroll: false });
      } else {
        router.push(targetUrl, { scroll: false });
      }
    });
  }

  const chips: Array<{ key: string; label: string; onRemove: () => void }> = [];

  if (activeFilters.q) {
    chips.push({
      key: `q-${activeFilters.q}`,
      label: `Nome: "${activeFilters.q}"`,
      onRemove: () => navigateWith(normalizeFilters({ ...activeFilters, q: null })),
    });
  }

  if (activeFilters.occasion) {
    chips.push({
      key: `occ-${activeFilters.occasion}`,
      label: `Ocasião: ${OCCASION_LABELS[activeFilters.occasion]}`,
      onRemove: () => navigateWith(normalizeFilters({ ...activeFilters, occasion: null })),
    });
  }

  for (const tag of activeFilters.ambience) {
    chips.push({
      key: `amb-${tag}`,
      label: `Clima: ${AMBIENCE_LABELS[tag]}`,
      onRemove: () =>
        navigateWith(
          normalizeFilters({
            ...activeFilters,
            ambience: activeFilters.ambience.filter((t) => t !== tag),
          })
        ),
    });
  }

  for (const cuisine of activeFilters.cuisines) {
    chips.push({
      key: `cui-${cuisine}`,
      label: CUISINE_LABELS[cuisine],
      onRemove: () =>
        navigateWith(
          normalizeFilters({
            ...activeFilters,
            cuisines: activeFilters.cuisines.filter((c) => c !== cuisine),
          })
        ),
    });
  }

  for (const cuisine of activeFilters.excludedCuisines) {
    chips.push({
      key: `exc-cui-${cuisine}`,
      label: `Sem ${CUISINE_LABELS[cuisine]}`,
      onRemove: () =>
        navigateWith(
          normalizeFilters({
            ...activeFilters,
            excludedCuisines: activeFilters.excludedCuisines.filter(
              (c) => c !== cuisine
            ),
          })
        ),
    });
  }

  for (const hood of activeFilters.neighborhoods) {
    chips.push({
      key: `hood-${hood}`,
      label: `Bairro: ${hood}`,
      onRemove: () =>
        navigateWith(
          normalizeFilters({
            ...activeFilters,
            neighborhoods: activeFilters.neighborhoods.filter((n) => n !== hood),
          })
        ),
    });
  }

  if (activeFilters.budgetMaxPerPerson !== null) {
    chips.push({
      key: "budget",
      label: `Até R$ ${activeFilters.budgetMaxPerPerson}/pessoa`,
      onRemove: () =>
        navigateWith(normalizeFilters({ ...activeFilters, budgetMaxPerPerson: null })),
    });
  }

  if (activeFilters.partySize !== null) {
    chips.push({
      key: "party",
      label: `${activeFilters.partySize} ${activeFilters.partySize === 1 ? "pessoa" : "pessoas"}`,
      onRemove: () =>
        navigateWith(normalizeFilters({ ...activeFilters, partySize: null })),
    });
  }

  if (activeFilters.when) {
    chips.push({
      key: "when",
      label: WHEN_LABELS[activeFilters.when],
      onRemove: () => navigateWith(normalizeFilters({ ...activeFilters, when: null })),
    });
  }

  if (activeFilters.requirements.benefit) {
    chips.push({
      key: "req-benefit",
      label: "Com benefício",
      onRemove: () =>
        navigateWith(
          normalizeFilters({
            ...activeFilters,
            requirements: { ...activeFilters.requirements, benefit: false },
          })
        ),
    });
  }

  if (activeFilters.requirements.reservation) {
    chips.push({
      key: "req-reservation",
      label: "Com reserva",
      onRemove: () =>
        navigateWith(
          normalizeFilters({
            ...activeFilters,
            requirements: { ...activeFilters.requirements, reservation: false },
          })
        ),
    });
  }

  if (activeFilters.requirements.familyFriendly) {
    chips.push({
      key: "req-family",
      label: "Para famílias",
      onRemove: () =>
        navigateWith(
          normalizeFilters({
            ...activeFilters,
            requirements: { ...activeFilters.requirements, familyFriendly: false },
          })
        ),
    });
  }

  if (activeFilters.preferences.benefit) {
    chips.push({
      key: "pref-benefit",
      label: "Preferência: benefício",
      onRemove: () =>
        navigateWith(
          normalizeFilters({
            ...activeFilters,
            preferences: { ...activeFilters.preferences, benefit: false },
          })
        ),
    });
  }

  if (activeFilters.preferences.reservation) {
    chips.push({
      key: "pref-reservation",
      label: "Preferência: reserva",
      onRemove: () =>
        navigateWith(
          normalizeFilters({
            ...activeFilters,
            preferences: { ...activeFilters.preferences, reservation: false },
          })
        ),
    });
  }

  if (activeFilters.preferences.familyFriendly) {
    chips.push({
      key: "pref-family",
      label: "Preferência: famílias",
      onRemove: () =>
        navigateWith(
          normalizeFilters({
            ...activeFilters,
            preferences: { ...activeFilters.preferences, familyFriendly: false },
          })
        ),
    });
  }

  function toggleNeighborhood(hood: Neighborhood) {
    const exists = activeFilters.neighborhoods.includes(hood);
    const next = exists
      ? activeFilters.neighborhoods.filter((n) => n !== hood)
      : [...activeFilters.neighborhoods, hood];
    navigateWith(normalizeFilters({ ...activeFilters, neighborhoods: next }));
  }

  function toggleOccasion(occ: Occasion) {
    navigateWith(
      normalizeFilters({
        ...activeFilters,
        occasion: activeFilters.occasion === occ ? null : occ,
      })
    );
  }

  function toggleCuisine(cuisine: Cuisine) {
    const exists = activeFilters.cuisines.includes(cuisine);
    const next = exists
      ? activeFilters.cuisines.filter((c) => c !== cuisine)
      : [...activeFilters.cuisines, cuisine];
    navigateWith(normalizeFilters({ ...activeFilters, cuisines: next }));
  }

  return (
    <div
      data-pending={isPending ? "true" : "false"}
      className="space-y-4 rounded-3xl border border-border bg-surface p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
            {chips.length > 0 ? "Entendemos assim:" : "Todos os lugares:"}
          </span>

          {isPending ? (
            <span
              role="status"
              aria-live="polite"
              className="inline-flex items-center gap-1 text-xs font-medium text-coral-text"
            >
              <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
              Atualizando...
            </span>
          ) : null}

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
            value={activeSort}
            onChange={(e) =>
              navigateWith(activeFilters, e.target.value as SortOrder, "replace")
            }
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
          aria-pressed={activeFilters.cuisines.length === 0}
          onClick={() =>
            navigateWith(normalizeFilters({ ...activeFilters, cuisines: [] }))
          }
          className={cn(
            "min-h-9 shrink-0 rounded-full border px-3.5 text-xs font-semibold transition-colors",
            activeFilters.cuisines.length === 0
              ? "border-ink bg-ink text-white"
              : "border-border bg-cream text-ink-muted hover:text-ink"
          )}
        >
          Todas as comidas
        </button>
        {CUISINES.map((cuisine) => {
          const active = activeFilters.cuisines.includes(cuisine);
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
                const active = activeFilters.occasion === occ;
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
                const active = activeFilters.cuisines.includes(cuisine);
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
                const active = activeFilters.neighborhoods.includes(hood);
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
                const active = activeFilters.budgetMaxPerPerson === amount;
                return (
                  <button
                    key={amount}
                    type="button"
                    aria-pressed={active}
                    onClick={() =>
                      navigateWith(
                        normalizeFilters({
                          ...activeFilters,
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
                aria-pressed={activeFilters.requirements.benefit}
                onClick={() =>
                  navigateWith(
                    normalizeFilters({
                      ...activeFilters,
                      requirements: {
                        ...activeFilters.requirements,
                        benefit: !activeFilters.requirements.benefit,
                      },
                    })
                  )
                }
                className={cn(
                  "min-h-9 rounded-full border px-3.5 text-xs font-medium",
                  activeFilters.requirements.benefit
                    ? "border-coral bg-coral text-white"
                    : "border-border bg-cream text-ink-muted hover:text-ink"
                )}
              >
                Apenas com benefício demonstrativo
              </button>

              <button
                type="button"
                aria-pressed={activeFilters.requirements.reservation}
                onClick={() =>
                  navigateWith(
                    normalizeFilters({
                      ...activeFilters,
                      requirements: {
                        ...activeFilters.requirements,
                        reservation: !activeFilters.requirements.reservation,
                      },
                    })
                  )
                }
                className={cn(
                  "min-h-9 rounded-full border px-3.5 text-xs font-medium",
                  activeFilters.requirements.reservation
                    ? "border-coral bg-coral text-white"
                    : "border-border bg-cream text-ink-muted hover:text-ink"
                )}
              >
                Aceita intenção de reserva
              </button>

              <button
                type="button"
                aria-pressed={activeFilters.requirements.familyFriendly}
                onClick={() =>
                  navigateWith(
                    normalizeFilters({
                      ...activeFilters,
                      requirements: {
                        ...activeFilters.requirements,
                        familyFriendly: !activeFilters.requirements.familyFriendly,
                      },
                    })
                  )
                }
                className={cn(
                  "min-h-9 rounded-full border px-3.5 text-xs font-medium",
                  activeFilters.requirements.familyFriendly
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
