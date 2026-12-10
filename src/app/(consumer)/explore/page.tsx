import Link from "next/link";
import { Suspense } from "react";
import { Database } from "lucide-react";
import { isSupabaseConfigured } from "@/infrastructure/env";
import { getOptionalUser } from "@/infrastructure/supabase/auth";
import { createRequestContainer } from "@/server/container";
import { OCCASION_LABELS } from "@/modules/restaurants/domain/vocabulary";
import {
  getExperiencesForMood,
} from "@/modules/discovery/domain/moods";
import {
  hasAnyDiscoverySignal,
  parseFiltersFromSearchParams,
} from "@/modules/discovery/domain/search-filters";
import { SearchBox } from "@/modules/discovery/ui/search-box";
import { FilterBar } from "@/modules/discovery/ui/filter-bar";
import { InterpretationNotice } from "@/modules/discovery/ui/interpretation-notice";
import { EmptyResults } from "@/modules/discovery/ui/empty-results";
import { RestaurantCard } from "@/modules/restaurants/ui/restaurant-card";
import { TrackEvent } from "@/modules/interactions/ui/track-event";
import { RestaurantGridSkeleton } from "@/shared/ui/skeleton";
import { cn } from "@/shared/utils";

interface ExplorePageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

async function ExploreResults({
  searchParamsPromise,
}: {
  searchParamsPromise: Promise<Record<string, string | string[] | undefined>>;
}) {
  if (!isSupabaseConfigured()) {
    return (
      <div className="rounded-3xl border border-border bg-surface p-6 text-sm text-ink-muted">
        <p className="flex items-center gap-2 font-semibold text-ink">
          <Database className="h-4 w-4 text-coral-text" aria-hidden="true" />
          Supabase não configurado
        </p>
        <p className="mt-1 text-xs">
          Preencha <code>NEXT_PUBLIC_SUPABASE_URL</code> e{" "}
          <code>NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY</code> em{" "}
          <code>.env.local</code>.
        </p>
      </div>
    );
  }

  const rawParams = await searchParamsPromise;
  const queryState = parseFiltersFromSearchParams(rawParams);

  const container = await createRequestContainer();
  const [searchResult, user] = await Promise.all([
    container.searchRestaurants.execute({
      filters: queryState.filters,
      experienceSlug: queryState.experienceSlug,
      sort: queryState.sort,
    }),
    getOptionalUser(container.supabase, {
      hasAuthCookie: container.hasAuthCookie,
    }),
  ]);

  const favoriteIds = user
    ? new Set(await container.interactions.listFavoriteRestaurantIds(user.userId))
    : new Set<string>();

  const moodExperiences = searchResult.appliedFilters.occasion
    ? getExperiencesForMood(searchResult.appliedFilters.occasion)
    : [];

  // Descoberta intencional (Mood, experiência, busca ou filtros ativos) preserva a métrica principal;
  // abertura passiva de `/explore` vazio sem sessão NÃO cria conta anônima.
  const isIntentionalDiscovery = Boolean(
    queryState.source ||
      queryState.experienceSlug ||
      hasAnyDiscoverySignal(searchResult.appliedFilters)
  );

  return (
    <div className="space-y-6">
      <InterpretationNotice
        source={queryState.source}
        when={searchResult.appliedFilters.when}
      />

      <FilterBar
        filters={searchResult.appliedFilters}
        sort={queryState.sort}
        source={queryState.source}
      />

      {moodExperiences.length > 0 ? (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-ink-muted">
            Experiências em{" "}
            {OCCASION_LABELS[searchResult.appliedFilters.occasion!]}:
          </span>
          {moodExperiences.map((exp) => {
            const active = searchResult.activeExperienceSlug === exp.slug;
            return (
              <Link
                key={exp.slug}
                href={`/explore?experience=${exp.slug}&source=mood`}
                className={cn(
                  "inline-flex min-h-9 items-center rounded-full border px-3.5 text-xs font-medium transition-colors",
                  active
                    ? "border-coral bg-coral text-white"
                    : "border-border bg-surface text-ink-muted hover:border-coral/40 hover:text-ink"
                )}
              >
                {exp.title}
              </Link>
            );
          })}
        </div>
      ) : null}

      <div className="flex items-baseline justify-between gap-2">
        <p className="text-sm font-medium text-ink-muted">
          {searchResult.results.length === 0
            ? "Nenhum estabelecimento encontrado"
            : searchResult.results.length === 1
              ? "1 estabelecimento compatível"
              : `${searchResult.results.length} estabelecimentos compatíveis`}
          {searchResult.activeExperienceTitle
            ? ` · ${searchResult.activeExperienceTitle}`
            : ""}
        </p>
      </div>

      {searchResult.results.length === 0 ? (
        <EmptyResults
          relaxations={searchResult.relaxations}
          namedMismatches={searchResult.namedMismatches}
        />
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {searchResult.results.map(({ restaurant, reasons }, index) => (
            <RestaurantCard
              key={restaurant.id}
              restaurant={restaurant}
              reasons={reasons}
              isFavorite={favoriteIds.has(restaurant.id)}
              priority={index < 3}
            />
          ))}
        </div>
      )}

      <TrackEvent
        type="search_results_shown"
        normalizedFilters={searchResult.appliedFilters}
        resultsCount={searchResult.results.length}
        hasSession={Boolean(user)}
        allowSessionCreation={isIntentionalDiscovery}
      />
    </div>
  );
}

export default function ExplorePage({ searchParams }: ExplorePageProps) {
  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 pb-8 pt-6 sm:px-6 sm:pt-10 lg:px-8">
      <div className="space-y-4">
        <h1 className="font-editorial text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
          Explorar experiências
        </h1>
        <div className="max-w-3xl">
          <SearchBox compact />
        </div>
      </div>

      <Suspense fallback={<RestaurantGridSkeleton count={6} />}>
        <ExploreResults searchParamsPromise={searchParams} />
      </Suspense>
    </div>
  );
}
