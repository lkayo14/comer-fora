"use client";

import { CalendarClock, CheckCircle2, Loader2, Users, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { apiRequest, ApiClientError } from "@/shared/http/api-client";
import { useToast } from "@/shared/ui/toast";
import { addDaysToIsoDate, getTodayInSaoPaulo } from "@/shared/utils";
import {
  RESERVATION_PERIOD_LABELS,
  type ReservationIntent,
  type ReservationPeriod,
} from "../domain/interaction";

interface ReservationIntentDialogProps {
  restaurantId: string;
  restaurantName: string;
  initialIntent: ReservationIntent | null;
}

export function ReservationIntentDialog({
  restaurantId,
  restaurantName,
  initialIntent,
}: ReservationIntentDialogProps) {
  const [open, setOpen] = useState(false);
  const [latestIntent, setLatestIntent] = useState<ReservationIntent | null>(
    initialIntent
  );
  const minDate = getTodayInSaoPaulo();
  const maxDate = addDaysToIsoDate(minDate, 30);

  const [partySize, setPartySize] = useState(2);
  const [desiredDate, setDesiredDate] = useState(minDate);
  const [period, setPeriod] = useState<ReservationPeriod>("dinner");
  const [busy, setBusy] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const { showToast } = useToast();
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!open) return;
    closeButtonRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setErrorMessage(null);

    try {
      const response = await apiRequest<{ intent: ReservationIntent }>(
        "/api/reservation-intents",
        {
          method: "POST",
          body: {
            restaurantId,
            partySize,
            desiredDate,
            period,
          },
        }
      );
      setLatestIntent(response.intent);
      setOpen(false);
      showToast("Intenção de reserva demonstrativa registrada.");
    } catch (err) {
      const msg =
        err instanceof ApiClientError
          ? err.message
          : "Não foi possível registrar a intenção de reserva.";
      setErrorMessage(msg);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3">
      {latestIntent ? (
        <div
          role="status"
          className="rounded-2xl border border-sage-text/20 bg-sage-soft p-4 text-sm text-sage-text"
        >
          <div className="flex items-center gap-2 font-semibold">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            Intenção registrada
          </div>
          <p className="mt-1 text-xs leading-relaxed text-sage-text/90">
            {latestIntent.partySize}{" "}
            {latestIntent.partySize === 1 ? "pessoa" : "pessoas"} ·{" "}
            {RESERVATION_PERIOD_LABELS[latestIntent.period]} ·{" "}
            {latestIntent.desiredDate.split("-").reverse().join("/")}
          </p>
        </div>
      ) : null}

      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full border border-ink bg-ink px-5 text-sm font-semibold text-white transition-colors hover:bg-ink/90"
      >
        <CalendarClock className="h-4 w-4" aria-hidden="true" />
        {latestIntent
          ? "Registrar nova intenção de reserva"
          : "Tenho interesse em reservar"}
      </button>

      {open ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="reservation-dialog-title"
          className="fixed inset-0 z-50 flex items-end justify-center bg-ink/50 p-0 backdrop-blur-xs sm:items-center sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setOpen(false);
          }}
        >
          <div className="w-full max-w-md rounded-t-3xl border border-border bg-surface p-6 shadow-2xl sm:rounded-3xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="text-xs font-semibold uppercase tracking-wide text-coral-text">
                  Ação demonstrativa
                </span>
                <h2
                  id="reservation-dialog-title"
                  className="mt-1 font-editorial text-xl font-semibold text-ink"
                >
                  Intenção de reserva · {restaurantName}
                </h2>
              </div>
              <button
                ref={closeButtonRef}
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Fechar janela de reserva"
                className="flex h-10 w-10 items-center justify-center rounded-full text-ink-muted hover:bg-sand hover:text-ink"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 rounded-2xl border border-amber-text/20 bg-amber-soft p-3.5 text-xs leading-relaxed text-amber-text">
              Isso registra apenas uma intenção de reserva demonstrativa.
              Nenhuma reserva é feita e o estabelecimento não é notificado.
            </div>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="reservation-party-size"
                  className="flex items-center gap-1.5 text-sm font-medium text-ink"
                >
                  <Users className="h-4 w-4 text-ink-muted" aria-hidden="true" />
                  Quantidade de pessoas
                </label>
                <input
                  id="reservation-party-size"
                  type="number"
                  min={1}
                  max={20}
                  required
                  value={partySize}
                  onChange={(e) => setPartySize(Number(e.target.value))}
                  className="mt-1.5 min-h-11 w-full rounded-2xl border border-border bg-cream px-4 text-sm text-ink"
                />
              </div>

              <div>
                <label
                  htmlFor="reservation-date"
                  className="block text-sm font-medium text-ink"
                >
                  Data desejada
                </label>
                <input
                  id="reservation-date"
                  type="date"
                  min={minDate}
                  max={maxDate}
                  required
                  value={desiredDate}
                  onChange={(e) => setDesiredDate(e.target.value)}
                  className="mt-1.5 min-h-11 w-full rounded-2xl border border-border bg-cream px-4 text-sm text-ink"
                />
              </div>

              <fieldset>
                <legend className="text-sm font-medium text-ink">Período</legend>
                <div className="mt-1.5 grid grid-cols-2 gap-2">
                  {(["lunch", "dinner"] as const).map((option) => (
                    <button
                      key={option}
                      type="button"
                      aria-pressed={period === option}
                      onClick={() => setPeriod(option)}
                      className={`min-h-11 rounded-2xl border text-sm font-semibold transition-colors ${
                        period === option
                          ? "border-coral bg-coral-soft text-coral-text"
                          : "border-border bg-cream text-ink-muted hover:text-ink"
                      }`}
                    >
                      {RESERVATION_PERIOD_LABELS[option]}
                    </button>
                  ))}
                </div>
              </fieldset>

              {errorMessage ? (
                <p role="alert" className="text-xs font-medium text-coral-text">
                  {errorMessage}
                </p>
              ) : null}

              <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="min-h-11 rounded-full border border-border px-5 text-sm font-medium text-ink-muted hover:bg-sand hover:text-ink"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-coral px-6 text-sm font-semibold text-white hover:bg-coral-hover disabled:opacity-60"
                >
                  {busy ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      Registrando...
                    </>
                  ) : (
                    "Registrar intenção"
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
