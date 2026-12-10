import Link from "next/link";
import { Suspense } from "react";
import { Compass, Heart } from "lucide-react";
import { isSupabaseConfigured } from "@/infrastructure/env";
import { getOptionalUser } from "@/infrastructure/supabase/auth";
import { createRequestContainer } from "@/server/container";
import { RestaurantCard } from "@/modules/restaurants/ui/restaurant-card";
import { RestaurantGridSkeleton } from "@/shared/ui/skeleton";

async function FavoritesList() {
  if (!isSupabaseConfigured()) {
    return (
      <div className="rounded-3xl border border-border bg-surface p-8 text-center text-sm text-ink-muted">
        Configure as variáveis do Supabase em <code>.env.local</code> para
        persistir seus favoritos.
      </div>
    );
  }

  const container = await createRequestContainer();
  const user = await getOptionalUser(container.supabase, {
    hasAuthCookie: container.hasAuthCookie,
  });
  const favorites = user ? await container.listFavorites.execute(user.userId) : [];

  if (favorites.length === 0) {
    return (
      <div className="rounded-3xl border border-border bg-surface p-10 text-center sm:p-14">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-coral-soft text-coral-text">
          <Heart className="h-7 w-7" aria-hidden="true" />
        </div>
        <h2 className="mt-4 font-editorial text-2xl font-semibold text-ink">
          Nenhum favorito ainda
        </h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-ink-muted">
          Toque no coração em qualquer restaurante para guardar suas ideias de
          rolê neste navegador.
        </p>
        <div className="mt-6">
          <Link
            href="/explore"
            className="inline-flex min-h-11 items-center gap-2 rounded-full bg-coral px-6 text-sm font-semibold text-white hover:bg-coral-hover"
          >
            <Compass className="h-4 w-4" aria-hidden="true" />
            Explorar experiências
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {favorites.map((restaurant) => (
        <RestaurantCard
          key={restaurant.id}
          restaurant={restaurant}
          isFavorite
          refreshOnRemove
        />
      ))}
    </div>
  );
}

export default function FavoritesPage() {
  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 pb-8 pt-6 sm:px-6 sm:pt-10 lg:px-8">
      <div>
        <h1 className="font-editorial text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
          Seus favoritos
        </h1>
        <p className="mt-1 text-sm text-ink-muted">
          Estabelecimentos salvos na sua sessão anônima atual.
        </p>
      </div>

      <Suspense fallback={<RestaurantGridSkeleton count={3} />}>
        <FavoritesList />
      </Suspense>
    </div>
  );
}
