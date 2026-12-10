import Link from "next/link";
import { ArrowRight, CalendarCheck, Gift, MapPin, Sparkles } from "lucide-react";
import type { Restaurant } from "../domain/restaurant";
import {
  CUISINE_LABELS,
  formatPriceLevel,
  OCCASION_LABELS,
} from "../domain/vocabulary";
import { formatTicketRange } from "@/shared/utils";
import { SafeImage } from "@/shared/ui/safe-image";
import { FavoriteButton } from "@/modules/interactions/ui/favorite-button";

interface RestaurantCardProps {
  restaurant: Restaurant;
  reasons?: readonly string[];
  isFavorite?: boolean;
  refreshOnRemove?: boolean;
  priority?: boolean;
}

export function RestaurantCard({
  restaurant,
  reasons,
  isFavorite = false,
  refreshOnRemove = false,
  priority = false,
}: RestaurantCardProps) {
  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
      {/* Fotografia limpa com mínimo ruído visual */}
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-sand">
        <Link
          href={`/restaurants/${restaurant.slug}`}
          className="block h-full w-full"
        >
          <SafeImage
            src={restaurant.imageUrl}
            alt={`Foto ilustrativa de ${restaurant.name} em ${restaurant.neighborhood}`}
            fill
            priority={priority}
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
            fallbackLabel={CUISINE_LABELS[restaurant.cuisine]}
            className="object-cover transition-transform duration-300 group-hover:scale-105"
          />
        </Link>

        <span className="pointer-events-none absolute bottom-2.5 left-2.5 rounded-full bg-black/65 px-2.5 py-0.5 text-[10px] font-semibold tracking-wide text-white backdrop-blur-xs">
          Fictício
        </span>

        <div className="absolute right-2.5 top-2.5">
          <FavoriteButton
            restaurantId={restaurant.id}
            restaurantName={restaurant.name}
            initialIsFavorite={isFavorite}
            refreshOnRemove={refreshOnRemove}
          />
        </div>
      </div>

      {/* Hierarquia clara: Nome + Preço → Culinária/Bairro → Tags → Benefício → Rodapé */}
      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="min-w-0 truncate text-base font-bold text-ink">
            <Link
              href={`/restaurants/${restaurant.slug}`}
              className="transition-colors hover:text-coral-text"
            >
              {restaurant.name}
            </Link>
          </h3>
          <span
            aria-label={`Faixa de preço ${restaurant.priceLevel} de 4`}
            className="shrink-0 rounded-md bg-sand px-2 py-0.5 text-xs font-bold text-ink-muted"
          >
            {formatPriceLevel(restaurant.priceLevel)}
          </span>
        </div>

        <p className="mt-1 flex items-center gap-1 truncate text-xs font-medium text-ink-muted">
          <MapPin
            className="h-3.5 w-3.5 shrink-0 text-coral-text"
            aria-hidden="true"
          />
          <span className="truncate">
            {CUISINE_LABELS[restaurant.cuisine]} · {restaurant.neighborhood}
          </span>
        </p>

        <p className="mt-1 text-xs text-ink-subtle">
          {formatTicketRange(
            restaurant.averageTicketMin,
            restaurant.averageTicketMax
          )}
        </p>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {restaurant.occasions.slice(0, 2).map((occ) => (
            <span
              key={occ}
              className="rounded-full bg-sand px-2.5 py-0.5 text-[11px] font-medium text-ink-muted"
            >
              {OCCASION_LABELS[occ]}
            </span>
          ))}
        </div>

        {restaurant.benefitAvailable ? (
          <div className="mt-3 flex items-center gap-2 rounded-xl bg-coral-soft px-3 py-2 text-xs font-semibold text-coral-text">
            <Gift className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">
              {restaurant.demoBenefitTitle ?? "Benefício demonstrativo"}
            </span>
          </div>
        ) : null}

        {reasons && reasons.length > 0 ? (
          <div className="mt-3 rounded-xl bg-cream px-3 py-2">
            <p className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-coral-text">
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              Por que combina
            </p>
            <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-ink-muted">
              {reasons.join(" · ")}
            </p>
          </div>
        ) : null}

        <div className="mt-auto pt-4">
          <div className="flex items-center justify-between gap-2 border-t border-border/60 pt-3 text-xs">
            {restaurant.reservationAvailable ? (
              <span className="inline-flex items-center gap-1 truncate font-medium text-sage-text">
                <CalendarCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">Reserva demo</span>
              </span>
            ) : (
              <span className="truncate text-ink-subtle">
                {restaurant.remoteQueueAvailable ? "Fila remota demo" : "Sem reserva"}
              </span>
            )}

            <Link
              href={`/restaurants/${restaurant.slug}`}
              className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap font-semibold text-coral-text hover:text-coral"
            >
              Detalhes
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
