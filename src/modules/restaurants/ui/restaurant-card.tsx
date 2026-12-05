import Link from "next/link";
import { CalendarCheck, Gift, MapPin, Sparkles } from "lucide-react";
import type { Restaurant } from "../domain/restaurant";
import {
  AMBIENCE_LABELS,
  CUISINE_LABELS,
  formatPriceLevel,
} from "../domain/vocabulary";
import { formatTicketRange } from "@/shared/utils";
import { SafeImage } from "@/shared/ui/safe-image";
import { FavoriteButton } from "@/modules/interactions/ui/favorite-button";

interface RestaurantCardProps {
  restaurant: Restaurant;
  reasons?: readonly string[];
  isFavorite?: boolean;
  refreshOnRemove?: boolean;
}

export function RestaurantCard({
  restaurant,
  reasons,
  isFavorite = false,
  refreshOnRemove = false,
}: RestaurantCardProps) {
  return (
    <article className="group flex flex-col overflow-hidden rounded-3xl border border-border bg-surface shadow-xs transition-all hover:-translate-y-0.5 hover:shadow-md">
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-sand">
        <Link
          href={`/restaurants/${restaurant.slug}`}
          className="block h-full w-full"
        >
          <SafeImage
            src={restaurant.imageUrl}
            alt={`Foto ilustrativa de ${restaurant.name} em ${restaurant.neighborhood}`}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            fallbackLabel={CUISINE_LABELS[restaurant.cuisine]}
            className="object-cover transition-transform duration-500 group-hover:scale-105"
          />
        </Link>

        <div className="pointer-events-none absolute left-3 top-3 flex flex-wrap gap-1.5">
          <span className="rounded-full bg-ink/75 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-xs">
            Fictício
          </span>
          {restaurant.benefitAvailable ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-coral px-2.5 py-1 text-[11px] font-semibold text-white shadow-xs">
              <Gift className="h-3 w-3" aria-hidden="true" />
              Benefício
            </span>
          ) : null}
        </div>

        <div className="absolute right-3 top-3">
          <FavoriteButton
            restaurantId={restaurant.id}
            restaurantName={restaurant.name}
            initialIsFavorite={isFavorite}
            refreshOnRemove={refreshOnRemove}
          />
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="flex items-center gap-1 text-xs font-medium text-ink-muted">
              <MapPin className="h-3.5 w-3.5 text-coral-text" aria-hidden="true" />
              {restaurant.neighborhood} · {CUISINE_LABELS[restaurant.cuisine]}
            </p>
            <h3 className="mt-1 font-editorial text-xl font-semibold text-ink">
              <Link
                href={`/restaurants/${restaurant.slug}`}
                className="hover:text-coral-text"
              >
                {restaurant.name}
              </Link>
            </h3>
          </div>
          <span
            aria-label={`Faixa de preço ${restaurant.priceLevel} de 4`}
            className="shrink-0 rounded-full bg-sand px-2.5 py-1 text-xs font-semibold text-ink"
          >
            {formatPriceLevel(restaurant.priceLevel)}
          </span>
        </div>

        <p className="mt-2 text-xs text-ink-subtle">
          {formatTicketRange(
            restaurant.averageTicketMin,
            restaurant.averageTicketMax
          )}
        </p>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {restaurant.ambienceTags.slice(0, 3).map((tag) => (
            <span
              key={tag}
              className="rounded-full border border-border bg-cream px-2.5 py-0.5 text-[11px] font-medium text-ink-muted"
            >
              {AMBIENCE_LABELS[tag]}
            </span>
          ))}
        </div>

        {reasons && reasons.length > 0 ? (
          <div className="mt-4 rounded-2xl bg-cream px-3.5 py-2.5">
            <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-coral-text">
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              Por que combina
            </p>
            <p className="mt-1 text-xs leading-relaxed text-ink">
              {reasons.join(" · ")}
            </p>
          </div>
        ) : null}

        <div className="mt-auto flex items-center justify-between gap-2 pt-4 text-xs text-ink-muted">
          {restaurant.reservationAvailable ? (
            <span className="inline-flex items-center gap-1 font-medium text-sage-text">
              <CalendarCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Reserva demonstrativa
            </span>
          ) : (
            <span>
              {restaurant.remoteQueueAvailable
                ? "Fila remota demonstrativa"
                : "Atendimento por ordem de chegada"}
            </span>
          )}

          <Link
            href={`/restaurants/${restaurant.slug}`}
            className="font-semibold text-coral-text hover:underline"
          >
            Ver detalhes
          </Link>
        </div>
      </div>
    </article>
  );
}
