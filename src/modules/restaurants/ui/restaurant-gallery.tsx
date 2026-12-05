import { SafeImage } from "@/shared/ui/safe-image";

interface RestaurantGalleryProps {
  name: string;
  cuisineLabel: string;
  galleryUrls: readonly string[];
}

export function RestaurantGallery({
  name,
  cuisineLabel,
  galleryUrls,
}: RestaurantGalleryProps) {
  const images = galleryUrls.slice(0, 3);

  return (
    <section aria-label={`Galeria de fotos de ${name}`}>
      {/* Mobile: carrossel com scroll-snap */}
      <div className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2 md:hidden">
        {images.map((url, idx) => (
          <div
            key={`${url}-${idx}`}
            className="relative aspect-[16/10] w-[86vw] shrink-0 snap-center overflow-hidden rounded-3xl bg-sand"
          >
            <SafeImage
              src={url}
              alt={`Foto ilustrativa ${idx + 1} de ${name}`}
              fill
              priority={idx === 0}
              sizes="86vw"
              fallbackLabel={cuisineLabel}
              className="object-cover"
            />
          </div>
        ))}
      </div>

      {/* Desktop: mosaico editorial */}
      <div className="hidden gap-3 md:grid md:grid-cols-3">
        <div className="relative aspect-[16/10] overflow-hidden rounded-3xl bg-sand md:col-span-2 md:row-span-2 md:aspect-auto md:min-h-[380px]">
          <SafeImage
            src={images[0] ?? ""}
            alt={`Foto principal ilustrativa de ${name}`}
            fill
            priority
            sizes="(max-width: 1200px) 66vw, 760px"
            fallbackLabel={cuisineLabel}
            className="object-cover"
          />
        </div>
        {images.slice(1).map((url, idx) => (
          <div
            key={`${url}-${idx}`}
            className="relative min-h-[184px] overflow-hidden rounded-3xl bg-sand"
          >
            <SafeImage
              src={url}
              alt={`Foto ilustrativa ${idx + 2} de ${name}`}
              fill
              sizes="(max-width: 1200px) 33vw, 380px"
              fallbackLabel={cuisineLabel}
              className="object-cover"
            />
          </div>
        ))}
      </div>
    </section>
  );
}
