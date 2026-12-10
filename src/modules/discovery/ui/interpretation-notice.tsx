import {
  AlertTriangle,
  Clock,
  Search,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import { STATIC_NOTICE_MESSAGES } from "../domain/interpretation";
import type { WhenOption } from "@/modules/restaurants/domain/vocabulary";
import type { ExploreSource } from "../domain/search-filters";

interface InterpretationNoticeProps {
  source: ExploreSource | null;
  when: WhenOption | null;
}

export function InterpretationNotice({
  source,
  when,
}: InterpretationNoticeProps) {
  if (!source && !when) return null;

  return (
    <div className="space-y-2.5">
      {source === "fallback" ? (
        <div
          role="status"
          className="flex items-start gap-3 rounded-2xl border border-amber-text/20 bg-amber-soft px-4 py-3 text-sm text-amber-text"
        >
          <AlertTriangle
            className="mt-0.5 h-4 w-4 shrink-0"
            aria-hidden="true"
          />
          <div>
            <p className="font-semibold">Interpretação simplificada ativa</p>
            <p className="mt-0.5 text-xs leading-relaxed">
              {STATIC_NOTICE_MESSAGES.ai_fallback_simplified}
            </p>
          </div>
        </div>
      ) : null}

      {source === "manual" ? (
        <div
          role="status"
          className="flex items-start gap-3 rounded-2xl border border-border bg-surface px-4 py-3 text-sm text-ink"
        >
          <AlertTriangle
            className="mt-0.5 h-4 w-4 shrink-0 text-amber-text"
            aria-hidden="true"
          />
          <div>
            <p className="font-semibold">Modo de exploração manual</p>
            <p className="mt-0.5 text-xs leading-relaxed text-ink-muted">
              {STATIC_NOTICE_MESSAGES.ai_unavailable_manual}
            </p>
          </div>
        </div>
      ) : null}

      {source === "catalog" ? (
        <div className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3.5 py-1.5 text-xs font-semibold text-ink-muted">
          <Search className="h-3.5 w-3.5 text-coral" aria-hidden="true" />
          Busca direta no catálogo · sem chamada à IA
        </div>
      ) : null}

      {source === "deterministic" ? (
        <div className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3.5 py-1.5 text-xs font-semibold text-ink-muted">
          <SlidersHorizontal
            className="h-3.5 w-3.5 text-coral"
            aria-hidden="true"
          />
          Filtros aplicados diretamente · sem chamada à IA
        </div>
      ) : null}

      {source === "hybrid" ? (
        <div className="inline-flex items-center gap-2 rounded-full bg-coral-soft px-3.5 py-1.5 text-xs font-semibold text-coral-text">
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          Busca híbrida: catálogo + interpretação com IA · ajuste livremente abaixo
        </div>
      ) : null}

      {source === "ai" ? (
        <div className="inline-flex items-center gap-2 rounded-full bg-coral-soft px-3.5 py-1.5 text-xs font-semibold text-coral-text">
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          Filtros interpretados com IA · ajuste livremente abaixo (sem novas chamadas à IA)
        </div>
      ) : null}

      {when ? (
        <p className="flex items-center gap-1.5 text-xs text-ink-subtle">
          <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          Nota demonstrativa: o catálogo fictício não consulta horários reais de
          funcionamento para o período selecionado.
        </p>
      ) : null}
    </div>
  );
}
