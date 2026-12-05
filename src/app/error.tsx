"use client";

import { AlertTriangle, RotateCcw } from "lucide-react";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-lg flex-col items-center justify-center px-4 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-coral-soft text-coral-text">
        <AlertTriangle className="h-7 w-7" aria-hidden="true" />
      </div>
      <h1 className="mt-4 font-editorial text-2xl font-semibold text-ink">
        Algo saiu do esperado
      </h1>
      <p className="mt-2 text-sm text-ink-muted">
        Não foi possível carregar esta página agora. Tente novamente em
        instantes.
      </p>
      <button
        type="button"
        onClick={reset}
        className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-full bg-coral px-6 text-sm font-semibold text-white hover:bg-coral-hover"
      >
        <RotateCcw className="h-4 w-4" aria-hidden="true" />
        Tentar novamente
      </button>
    </div>
  );
}
