import Link from "next/link";
import { AlertCircle, ArrowRight, Compass, RotateCcw } from "lucide-react";
import { CUISINE_LABELS } from "@/modules/restaurants/domain/vocabulary";
import type { NamedRestaurantMismatch } from "../application/search-restaurants";
import type { FilterRelaxation } from "../domain/relaxation";
import { serializeFiltersToQueryString } from "../domain/search-filters";

interface EmptyResultsProps {
  relaxations: readonly FilterRelaxation[];
  namedMismatches?: readonly NamedRestaurantMismatch[];
}

export function EmptyResults({
  relaxations,
  namedMismatches = [],
}: EmptyResultsProps) {
  return (
    <div className="rounded-3xl border border-border bg-surface p-8 text-center sm:p-12">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-coral-soft text-coral-text">
        <Compass className="h-7 w-7" aria-hidden="true" />
      </div>

      <h2 className="mt-4 font-editorial text-2xl font-semibold text-ink">
        Nenhum lugar combinou com todos os filtros ao mesmo tempo
      </h2>
      <p className="mx-auto mt-2 max-w-md text-sm text-ink-muted">
        Tente flexibilizar um critério, ampliar o orçamento ou abrir a busca
        para outros bairros de São Paulo.
      </p>

      {namedMismatches.length > 0 ? (
        <div
          role="region"
          aria-label="Incompatibilidades do estabelecimento pesquisado"
          className="mx-auto mt-6 max-w-xl space-y-3 rounded-2xl border border-amber-text/20 bg-amber-soft/60 p-4 text-left sm:p-5"
        >
          <div className="flex items-start gap-2.5 text-amber-text">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <p className="text-xs font-semibold leading-relaxed sm:text-sm">
              {namedMismatches.length === 1
                ? "Encontramos este estabelecimento no catálogo, mas ele não atende aos critérios exigidos:"
                : "Encontramos estes estabelecimentos no catálogo, mas eles não atendem aos critérios exigidos:"}
            </p>
          </div>

          <ul className="space-y-3">
            {namedMismatches.map(({ restaurant, unmetRequirements }) => (
              <li
                key={restaurant.id}
                className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-3.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="space-y-1">
                  <p className="text-sm font-bold text-ink">{restaurant.name}</p>
                  <p className="text-xs text-ink-muted">
                    {CUISINE_LABELS[restaurant.cuisine]} · {restaurant.neighborhood}
                  </p>
                  <ul className="mt-1.5 list-disc space-y-0.5 pl-4 text-xs text-amber-text">
                    {unmetRequirements.map((reason) => (
                      <li key={reason}>{reason}</li>
                    ))}
                  </ul>
                </div>

                <Link
                  href={`/restaurants/${restaurant.slug}`}
                  className="inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 rounded-full border border-border bg-cream px-4 text-xs font-semibold text-ink transition-colors hover:bg-sand"
                >
                  Ver página mesmo assim
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {relaxations.length > 0 ? (
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
          {relaxations.map((item) => (
            <Link
              key={item.id}
              href={`/explore${serializeFiltersToQueryString(item.nextFilters)}`}
              className="inline-flex min-h-11 items-center gap-2 rounded-full border border-coral/30 bg-coral-soft px-4 text-sm font-semibold text-coral-text transition-colors hover:bg-coral hover:text-white"
            >
              {item.label}
              <span className="rounded-full bg-surface/80 px-2 py-0.5 text-xs text-ink">
                {item.expectedCount}
              </span>
            </Link>
          ))}
        </div>
      ) : null}

      <div className="mt-6">
        <Link
          href="/explore"
          className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border bg-cream px-5 text-sm font-semibold text-ink hover:bg-sand"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          Ver todos os estabelecimentos
        </Link>
      </div>
    </div>
  );
}
