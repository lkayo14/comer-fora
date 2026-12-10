import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight, Database } from "lucide-react";
import { isSupabaseConfigured } from "@/infrastructure/env";
import { getOptionalUser } from "@/infrastructure/supabase/auth";
import { createRequestContainer } from "@/server/container";
import { SearchBox } from "@/modules/discovery/ui/search-box";
import { MoodExplorer } from "@/modules/discovery/ui/mood-explorer";
import {
  CUISINE_LABELS,
  CUISINES,
} from "@/modules/restaurants/domain/vocabulary";
import { RestaurantCard } from "@/modules/restaurants/ui/restaurant-card";
import { RestaurantGridSkeleton } from "@/shared/ui/skeleton";

async function FeaturedExperiences() {
  if (!isSupabaseConfigured()) {
    return (
      <div className="rounded-2xl border border-border bg-surface p-6 text-sm text-ink-muted">
        <p className="flex items-center gap-2 font-semibold text-ink">
          <Database className="h-4 w-4 text-coral-text" aria-hidden="true" />
          Catálogo aguardando conexão com o Supabase Cloud
        </p>
        <p className="mt-1 text-xs leading-relaxed">
          Configure <code>NEXT_PUBLIC_SUPABASE_URL</code> e{" "}
          <code>NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY</code> em{" "}
          <code>.env.local</code> e aplique as migrations + seed para carregar
          os estabelecimentos demonstrativos.
        </p>
      </div>
    );
  }

  const container = await createRequestContainer();
  const [restaurants, user] = await Promise.all([
    container.restaurants.findAll(),
    getOptionalUser(container.supabase, {
      hasAuthCookie: container.hasAuthCookie,
    }),
  ]);

  const favoriteIds = user
    ? new Set(await container.interactions.listFavoriteRestaurantIds(user.userId))
    : new Set<string>();

  // 4 destaques variados sem repetir nenhuma foto dos Moods nem das experiências de Date a dois
  const featuredSlugs = [
    "brasa-lenta-pinheiros",
    "chapa-e-brasa-vila-madalena",
    "cafe-alpendre-vila-madalena",
    "taqueria-sol-vila-madalena",
  ];
  const bySlug = new Map(restaurants.map((r) => [r.slug, r]));
  const featured = featuredSlugs
    .map((slug) => bySlug.get(slug))
    .filter((item): item is NonNullable<typeof item> => Boolean(item));
  const list = featured.length >= 4 ? featured : restaurants.slice(0, 4);

  if (list.length === 0) {
    return (
      <div className="rounded-2xl border border-border bg-surface p-6 text-sm text-ink-muted">
        Nenhum estabelecimento encontrado no catálogo. Execute o seed em{" "}
        <code>supabase/seed.sql</code>.
      </div>
    );
  }

  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
      {list.map((restaurant) => (
        <RestaurantCard
          key={restaurant.id}
          restaurant={restaurant}
          isFavorite={favoriteIds.has(restaurant.id)}
        />
      ))}
    </div>
  );
}

export default function HomePage() {
  return (
    <div className="mx-auto max-w-7xl space-y-10 px-4 pb-8 pt-6 sm:space-y-12 sm:px-6 sm:pt-10 lg:px-8">
      {/* Primeira dobra enxuta e orientada à ação: Headline + Busca inteligente */}
      <section className="mx-auto max-w-2xl text-center">
        <h1 className="text-3xl font-extrabold tracking-tight text-ink sm:text-5xl">
          Qual é o rolê de hoje?
        </h1>

        <p className="mt-2.5 text-sm leading-relaxed text-ink-muted sm:mt-3 sm:text-base">
          Encontre lugares que combinam com o momento que você quer viver.
        </p>

        <div className="mt-5 sm:mt-6">
          <SearchBox />
        </div>
      </section>

      {/* Moods fotográficos + Experiências do Mood selecionado */}
      <MoodExplorer />

      {/* Destaques do catálogo demonstrativo */}
      <section aria-labelledby="featured-heading" className="space-y-5">
        <div className="flex items-end justify-between gap-4">
          <h2
            id="featured-heading"
            className="text-xl font-bold tracking-tight text-ink sm:text-2xl"
          >
            Destaques para começar
          </h2>
          <Link
            href="/explore"
            className="inline-flex min-h-9 shrink-0 items-center gap-1 text-xs font-semibold text-coral-text transition-colors hover:text-coral sm:text-sm"
          >
            Ver todos
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        <Suspense fallback={<RestaurantGridSkeleton count={4} />}>
          <FeaturedExperiences />
        </Suspense>
      </section>

      {/* Acesso rápido clássico por tipo de comida (abaixo dos destaques, sem competir com os Moods) */}
      <section aria-labelledby="cuisines-heading" className="space-y-4">
        <div className="flex items-end justify-between gap-4">
          <h2
            id="cuisines-heading"
            className="text-lg font-bold tracking-tight text-ink sm:text-xl"
          >
            Ou explore por tipo de comida
          </h2>
        </div>
        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
          {CUISINES.map((cuisine) => (
            <Link
              key={cuisine}
              href={`/explore?cuisine=${cuisine}`}
              prefetch={false}
              className="inline-flex min-h-10 shrink-0 items-center rounded-full border border-border bg-surface px-4 text-xs font-semibold text-ink-muted transition-colors hover:border-coral/40 hover:bg-coral-soft hover:text-coral-text"
            >
              {CUISINE_LABELS[cuisine]}
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
