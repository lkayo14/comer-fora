import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight, Database } from "lucide-react";
import { isSupabaseConfigured } from "@/infrastructure/env";
import { getOptionalUser } from "@/infrastructure/supabase/auth";
import { createRequestContainer } from "@/server/container";
import { SearchBox } from "@/modules/discovery/ui/search-box";
import { MoodExplorer } from "@/modules/discovery/ui/mood-explorer";
import { RestaurantCard } from "@/modules/restaurants/ui/restaurant-card";
import { RestaurantGridSkeleton } from "@/shared/ui/skeleton";

async function FeaturedExperiences() {
  if (!isSupabaseConfigured()) {
    return (
      <div className="rounded-3xl border border-border bg-surface p-6 text-sm text-ink-muted">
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
    getOptionalUser(container.supabase),
  ]);

  const favoriteIds = user
    ? new Set(await container.interactions.listFavoriteRestaurantIds(user.userId))
    : new Set<string>();

  // Seleciona 4 experiências variadas (com benefício e ocasiões distintas)
  const featuredSlugs = [
    "osteria-lume-jardins",
    "chapa-e-brasa-vila-madalena",
    "cafe-alpendre-vila-madalena",
    "terraco-ipe-itaim",
  ];
  const bySlug = new Map(restaurants.map((r) => [r.slug, r]));
  const featured = featuredSlugs
    .map((slug) => bySlug.get(slug))
    .filter((item): item is NonNullable<typeof item> => Boolean(item));
  const list = featured.length >= 4 ? featured : restaurants.slice(0, 4);

  if (list.length === 0) {
    return (
      <div className="rounded-3xl border border-border bg-surface p-6 text-sm text-ink-muted">
        Nenhum estabelecimento encontrado no catálogo. Execute o seed em{" "}
        <code>supabase/seed.sql</code>.
      </div>
    );
  }

  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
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
    <div className="mx-auto max-w-6xl space-y-14 px-4 pb-8 pt-8 sm:px-6 sm:pt-12 lg:px-8">
      {/* Primeira dobra: proposta de valor + busca inteligente */}
      <section className="mx-auto max-w-3xl text-center">
        <p className="inline-flex items-center gap-2 rounded-full border border-coral/25 bg-coral-soft px-3.5 py-1 text-xs font-semibold text-coral-text">
          Descoberta por ocasião · São Paulo, SP
        </p>

        <h1 className="mt-4 font-editorial text-4xl font-semibold tracking-tight text-ink sm:text-5xl lg:text-6xl">
          Qual é o rolê de hoje?
        </h1>

        <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-ink-muted sm:text-lg">
          Encontre lugares que combinam com seu momento, sua companhia e a
          experiência que você quer viver.
        </p>

        <div className="mt-7 text-left">
          <SearchBox />
        </div>
      </section>

      {/* Moods e Experiências em 2 níveis */}
      <MoodExplorer />

      {/* Pequena seleção de experiências */}
      <section aria-labelledby="featured-heading" className="space-y-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2
              id="featured-heading"
              className="font-editorial text-2xl font-semibold tracking-tight text-ink sm:text-3xl"
            >
              Pra começar bem
            </h2>
            <p className="mt-1 text-sm text-ink-muted">
              Uma seleção curada do catálogo demonstrativo com diferentes climas
              e benefícios.
            </p>
          </div>
          <Link
            href="/explore"
            className="inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-coral-text hover:underline"
          >
            Explorar todo o catálogo
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <Suspense fallback={<RestaurantGridSkeleton count={4} />}>
          <FeaturedExperiences />
        </Suspense>
      </section>
    </div>
  );
}
