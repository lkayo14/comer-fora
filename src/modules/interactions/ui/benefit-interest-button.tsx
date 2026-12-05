"use client";

import { CheckCircle2, Gift, Loader2 } from "lucide-react";
import { useState } from "react";
import { apiRequest, ApiClientError } from "@/shared/http/api-client";
import { useToast } from "@/shared/ui/toast";

interface BenefitInterestButtonProps {
  restaurantId: string;
  benefitTitle: string;
  benefitDescription: string;
  initialHasInterest: boolean;
}

export function BenefitInterestButton({
  restaurantId,
  benefitTitle,
  benefitDescription,
  initialHasInterest,
}: BenefitInterestButtonProps) {
  const [saved, setSaved] = useState(initialHasInterest);
  const [busy, setBusy] = useState(false);
  const { showToast } = useToast();

  async function handleSave() {
    if (busy || saved) return;
    setBusy(true);
    try {
      await apiRequest("/api/benefit-interests", {
        method: "POST",
        body: { restaurantId },
      });
      setSaved(true);
      showToast("Interesse no benefício demonstrativo registrado.");
    } catch (err) {
      const msg =
        err instanceof ApiClientError
          ? err.message
          : "Não foi possível registrar o interesse no benefício.";
      showToast(msg, "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-3xl border border-coral/20 bg-coral-soft/60 p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-coral-text">
          <Gift className="h-4 w-4" aria-hidden="true" />
          Benefício demonstrativo
        </div>
        <span className="rounded-full bg-surface px-2.5 py-0.5 text-[11px] font-semibold text-ink-muted">
          Demonstrativo
        </span>
      </div>

      <h3 className="mt-2 font-editorial text-lg font-semibold text-ink">
        {benefitTitle}
      </h3>
      <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
        {benefitDescription}
      </p>

      <div className="mt-4">
        {saved ? (
          <div
            role="status"
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-sage-soft px-4 text-sm font-semibold text-sage-text"
          >
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            Interesse registrado
          </div>
        ) : (
          <button
            type="button"
            onClick={handleSave}
            disabled={busy}
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-coral px-5 text-sm font-semibold text-white transition-colors hover:bg-coral-hover disabled:opacity-60"
          >
            {busy ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Registrando...
              </>
            ) : (
              "Tenho interesse neste benefício"
            )}
          </button>
        )}
      </div>

      <p className="mt-3 text-xs text-ink-subtle">
        Benefício ilustrativo deste protótipo; não gera cupom nem pode ser
        resgatado.
      </p>
    </div>
  );
}
