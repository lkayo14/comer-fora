import { Info } from "lucide-react";

export function PrototypeFooterNotice() {
  return (
    <footer className="mt-16 border-t border-border bg-surface pb-24 pt-8 md:pb-8">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
        <div className="flex max-w-2xl items-start gap-2.5">
          <Info
            className="mt-0.5 h-4 w-4 shrink-0 text-coral-text"
            aria-hidden="true"
          />
          <p className="text-xs leading-relaxed text-ink-muted">
            <strong className="font-semibold text-ink">
              Protótipo independente para avaliação técnica.
            </strong>{" "}
            Não é um produto oficial do iFood e não tem integração com os
            sistemas do iFood. Estabelecimentos, preços, benefícios e
            disponibilidades de reserva são fictícios.
          </p>
        </div>
        <p className="shrink-0 text-xs text-ink-subtle">
          São Paulo, SP · Fotos via Unsplash
        </p>
      </div>
    </footer>
  );
}
