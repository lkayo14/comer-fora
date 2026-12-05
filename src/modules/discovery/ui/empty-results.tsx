import Link from "next/link";
import { Compass, RotateCcw } from "lucide-react";
import type { FilterRelaxation } from "../domain/relaxation";
import { serializeFiltersToQueryString } from "../domain/search-filters";

interface EmptyResultsProps {
  relaxations: readonly FilterRelaxation[];
}

export function EmptyResults({ relaxations }: EmptyResultsProps) {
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
