import Link from "next/link";
import { Compass } from "lucide-react";

export default function RestaurantNotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-20 text-center">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-coral-soft text-coral-text">
        <Compass className="h-7 w-7" aria-hidden="true" />
      </div>
      <h1 className="mt-4 font-editorial text-3xl font-semibold text-ink">
        Estabelecimento não encontrado
      </h1>
      <p className="mt-2 text-sm text-ink-muted">
        Esse endereço não existe no catálogo demonstrativo. Explore outras
        experiências disponíveis em São Paulo.
      </p>
      <div className="mt-6">
        <Link
          href="/explore"
          className="inline-flex min-h-11 items-center rounded-full bg-coral px-6 text-sm font-semibold text-white hover:bg-coral-hover"
        >
          Explorar restaurantes
        </Link>
      </div>
    </div>
  );
}
