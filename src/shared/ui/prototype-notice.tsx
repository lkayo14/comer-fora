import { Info } from "lucide-react";

export function PrototypeFooterNotice() {
  return (
    <footer className="mt-16 border-t border-border bg-sand/60 pb-24 pt-8 md:pb-10">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div className="max-w-2xl space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-1 text-xs font-semibold text-ink-muted">
              <Info className="h-3.5 w-3.5 text-coral-text" aria-hidden="true" />
              Protótipo independente · Dados demonstrativos
            </div>
            <p className="text-xs leading-relaxed text-ink-muted">
              Protótipo independente para avaliação técnica. Não é um produto
              oficial do iFood e não tem integração com os sistemas do iFood.
              Estabelecimentos, preços, benefícios e disponibilidades de reserva
              são fictícios.
            </p>
          </div>
          <p className="text-xs text-ink-subtle">
            São Paulo, SP · Fotos ilustrativas via Unsplash
          </p>
        </div>
      </div>
    </footer>
  );
}
