import Link from "next/link";
import { notFound } from "next/navigation";
import { cache, Suspense } from "react";
import {
  ArrowLeft,
  Baby,
  CalendarCheck,
  Clock,
  MapPin,
  Wallet,
} from "lucide-react";
import { isSupabaseConfigured } from "@/infrastructure/env";
import { getOptionalUser } from "@/infrastructure/supabase/auth";
import { createRequestContainer } from "@/server/container";
import type { Restaurant } from "@/modules/restaurants/domain/restaurant";
import { getCachedPublicCatalog } from "@/modules/restaurants/infrastructure/cached-catalog";
import {
  AMBIENCE_LABELS,
  CUISINE_LABELS,
  formatPriceLevel,
  OCCASION_LABELS,
} from "@/modules/restaurants/domain/vocabulary";
import { RestaurantGallery } from "@/modules/restaurants/ui/restaurant-gallery";
import { FavoriteButton } from "@/modules/interactions/ui/favorite-button";
import { BenefitInterestButton } from "@/modules/interactions/ui/benefit-interest-button";
import { ReservationIntentDialog } from "@/modules/interactions/ui/reservation-intent-dialog";
import { TrackEvent } from "@/modules/interactions/ui/track-event";
import { formatTicketRange } from "@/shared/utils";
import { Skeleton } from "@/shared/ui/skeleton";

interface RestaurantPageProps {
  params: Promise<{ slug: string }>;
}

const SLUG_REGEX = /^[a-z0-9-]{2,80}$/;

/**
 * Deduplicação estritamente por request (React.cache — nunca compartilhada entre usuários):
 * permite isolar FavoriteButton e a coluna lateral em `<Suspense>` próprios sem
 * duplicar a leitura autenticada de `getRestaurantUserState()`.
 */
const loadRequestUserRestaurantState = cache(async (restaurantId: string) => {
  const container = await createRequestContainer();
  const user = await getOptionalUser(container.supabase, {
    hasAuthCookie: container.hasAuthCookie,
  });

  if (!user) {
    return {
      hasSession: false,
      userState: {
        isFavorite: false,
        hasBenefitInterest: false,
        latestReservationIntent: null,
      },
    };
  }

  const userState = await container.interactions.getRestaurantUserState(
    user.userId,
    restaurantId
  );

  return {
    hasSession: true,
    userState,
  };
});

async function RestaurantFavoriteAction({
  restaurantId,
  restaurantName,
}: {
  restaurantId: string;
  restaurantName: string;
}) {
  const { userState } = await loadRequestUserRestaurantState(restaurantId);
  return (
    <FavoriteButton
      restaurantId={restaurantId}
      restaurantName={restaurantName}
      initialIsFavorite={userState.isFavorite}
      variant="pill"
    />
  );
}

async function RestaurantPersonalizedSidebar({
  restaurant,
}: {
  restaurant: Restaurant;
}) {
  const { hasSession, userState } = await loadRequestUserRestaurantState(
    restaurant.id
  );

  return (
    <>
      {restaurant.benefitAvailable &&
      restaurant.demoBenefitTitle &&
      restaurant.demoBenefitDescription ? (
        <BenefitInterestButton
          restaurantId={restaurant.id}
          benefitTitle={restaurant.demoBenefitTitle}
          benefitDescription={restaurant.demoBenefitDescription}
          initialHasInterest={userState.hasBenefitInterest}
        />
      ) : (
        <div className="rounded-3xl border border-border bg-surface p-5 text-sm text-ink-muted">
          <p className="font-semibold text-ink">
            Sem benefício demonstrativo ativo
          </p>
          <p className="mt-1 text-xs leading-relaxed">
            Este estabelecimento fictício não possui benefício cadastrado no
            momento.
          </p>
        </div>
      )}

      <div className="space-y-4 rounded-3xl border border-border bg-surface p-5">
        <div>
          <h2 className="font-editorial text-lg font-semibold text-ink">
            Planejar visita
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-ink-muted">
            {restaurant.reservationAvailable
              ? "Registre uma intenção demonstrativa de reserva para testar o fluxo completo do protótipo."
              : "Este local funciona sem reserva antecipada no catálogo demonstrativo."}
          </p>
        </div>

        {restaurant.reservationAvailable ? (
          <ReservationIntentDialog
            restaurantId={restaurant.id}
            restaurantName={restaurant.name}
            initialIntent={userState.latestReservationIntent}
          />
        ) : null}
      </div>

      {/* Abertura direta sem sessão NÃO cria conta anônima; registra apenas se o usuário já possui sessão */}
      <TrackEvent
        type="restaurant_viewed"
        restaurantId={restaurant.id}
        hasSession={hasSession}
        allowSessionCreation={false}
      />
    </>
  );
}

function SidebarSkeleton() {
  return (
    <div className="space-y-4" aria-hidden="true">
      <Skeleton className="h-44 w-full rounded-3xl" />
      <Skeleton className="h-36 w-full rounded-3xl" />
    </div>
  );
}

async function RestaurantDetailContent({
  paramsPromise,
}: {
  paramsPromise: Promise<{ slug: string }>;
}) {
  const { slug } = await paramsPromise;
  if (!SLUG_REGEX.test(slug)) {
    notFound();
  }

  if (!isSupabaseConfigured()) {
    return (
      <div className="rounded-3xl border border-border bg-surface p-8 text-sm text-ink-muted">
        Configure as variáveis do Supabase em <code>.env.local</code> para
        visualizar os detalhes deste estabelecimento.
      </div>
    );
  }

  // Conteúdo público vem direto do catálogo cacheado (sem esperar cookies ou estado por usuário)
  const catalog = await getCachedPublicCatalog();
  const restaurant = catalog.find((item) => item.slug === slug) ?? null;
  if (!restaurant) {
    notFound();
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/explore"
          className="inline-flex min-h-10 items-center gap-2 rounded-full border border-border bg-surface px-4 text-xs font-semibold text-ink-muted transition-colors hover:bg-sand hover:text-ink"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Voltar para explorar
        </Link>

        <Suspense fallback={<Skeleton className="h-11 w-32 rounded-full" />}>
          <RestaurantFavoriteAction
            restaurantId={restaurant.id}
            restaurantName={restaurant.name}
          />
        </Suspense>
      </div>

      <RestaurantGallery
        name={restaurant.name}
        cuisineLabel={CUISINE_LABELS[restaurant.cuisine]}
        galleryUrls={restaurant.galleryUrls}
      />

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Coluna principal de informações públicas */}
        <div className="space-y-8 lg:col-span-7 xl:col-span-8">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-sand px-3 py-1 text-xs font-semibold text-ink-muted">
                Estabelecimento fictício
              </span>
              <span className="rounded-full bg-coral-soft px-3 py-1 text-xs font-semibold text-coral-text">
                {CUISINE_LABELS[restaurant.cuisine]}
              </span>
              <span className="rounded-full border border-border bg-surface px-3 py-1 text-xs font-semibold text-ink">
                {formatPriceLevel(restaurant.priceLevel)}
              </span>
            </div>

            <h1 className="mt-3 font-editorial text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
              {restaurant.name}
            </h1>

            <p className="mt-2 flex items-center gap-1.5 text-sm font-medium text-ink-muted">
              <MapPin className="h-4 w-4 text-coral-text" aria-hidden="true" />
              {restaurant.neighborhood} · {restaurant.city}
            </p>

            <p className="mt-5 text-base leading-relaxed text-ink">
              {restaurant.description}
            </p>
          </div>

          {/* Fatos rápidos */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="flex items-start gap-3 rounded-2xl border border-border bg-surface p-4">
              <Wallet className="mt-0.5 h-5 w-5 text-coral-text" aria-hidden="true" />
              <div>
                <p className="text-xs font-medium text-ink-muted">
                  Ticket médio demonstrativo
                </p>
                <p className="mt-0.5 text-sm font-semibold text-ink">
                  {formatTicketRange(
                    restaurant.averageTicketMin,
                    restaurant.averageTicketMax
                  )}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-2xl border border-border bg-surface p-4">
              <CalendarCheck
                className="mt-0.5 h-5 w-5 text-coral-text"
                aria-hidden="true"
              />
              <div>
                <p className="text-xs font-medium text-ink-muted">
                  Disponibilidade demonstrativa
                </p>
                <p className="mt-0.5 text-sm font-semibold text-ink">
                  {restaurant.reservationAvailable
                    ? "Aceita intenção de reserva"
                    : "Sem reserva antecipada"}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-2xl border border-border bg-surface p-4">
              <Clock className="mt-0.5 h-5 w-5 text-coral-text" aria-hidden="true" />
              <div>
                <p className="text-xs font-medium text-ink-muted">Fila remota</p>
                <p className="mt-0.5 text-sm font-semibold text-ink">
                  {restaurant.remoteQueueAvailable
                    ? "Disponível (demonstrativo)"
                    : "Não disponível"}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-2xl border border-border bg-surface p-4">
              <Baby className="mt-0.5 h-5 w-5 text-coral-text" aria-hidden="true" />
              <div>
                <p className="text-xs font-medium text-ink-muted">
                  Perfil familiar
                </p>
                <p className="mt-0.5 text-sm font-semibold text-ink">
                  {restaurant.familyFriendly
                    ? "Preparado para famílias"
                    : "Mais indicado para adultos"}
                </p>
              </div>
            </div>
          </div>

          {/* Ocasiões compatíveis */}
          <div className="space-y-3">
            <h2 className="font-editorial text-xl font-semibold text-ink">
              Ocasiões que combinam
            </h2>
            <div className="flex flex-wrap gap-2">
              {restaurant.occasions.map((occ) => (
                <Link
                  key={occ}
                  href={`/explore?occasion=${occ}&source=mood`}
                  className="rounded-full border border-coral/25 bg-coral-soft px-3.5 py-1.5 text-xs font-semibold text-coral-text hover:bg-coral hover:text-white"
                >
                  {OCCASION_LABELS[occ]}
                </Link>
              ))}
            </div>
          </div>

          {/* Tags de ambiente */}
          <div className="space-y-3">
            <h2 className="font-editorial text-xl font-semibold text-ink">
              Clima e ambiente
            </h2>
            <div className="flex flex-wrap gap-2">
              {restaurant.ambienceTags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full border border-border bg-surface px-3.5 py-1.5 text-xs font-medium text-ink-muted"
                >
                  {AMBIENCE_LABELS[tag]}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Coluna lateral sticky: ações personalizadas em Suspense próprio */}
        <aside className="space-y-4 lg:sticky lg:top-24 lg:col-span-5 lg:self-start xl:col-span-4">
          <Suspense fallback={<SidebarSkeleton />}>
            <RestaurantPersonalizedSidebar restaurant={restaurant} />
          </Suspense>
        </aside>
      </div>
    </div>
  );
}

export default function RestaurantDetailPage({ params }: RestaurantPageProps) {
  return (
    <div className="mx-auto max-w-7xl px-4 pb-8 pt-6 sm:px-6 sm:pt-8 lg:px-8">
      <Suspense
        fallback={
          <div className="space-y-6">
            <Skeleton className="h-10 w-44 rounded-full" />
            <Skeleton className="h-80 w-full rounded-3xl" />
            <div className="grid gap-6 lg:grid-cols-12">
              <Skeleton className="h-64 rounded-3xl lg:col-span-8" />
              <Skeleton className="h-64 rounded-3xl lg:col-span-4" />
            </div>
          </div>
        }
      >
        <RestaurantDetailContent paramsPromise={params} />
      </Suspense>
    </div>
  );
}
