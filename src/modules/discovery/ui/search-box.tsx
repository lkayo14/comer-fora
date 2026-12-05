"use client";

import { AlertTriangle, ArrowRight, Info, Loader2, Search, Sparkles } from "lucide-react";
import { useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { apiRequest, ApiClientError } from "@/shared/http/api-client";
import {
  CLARIFY_HINT_MESSAGES,
  STATIC_NOTICE_MESSAGES,
  type InterpretIntentResult,
} from "../domain/interpretation";
import { EXAMPLE_QUERIES } from "../domain/moods";
import { serializeFiltersToQueryString } from "../domain/search-filters";

const MAX_QUERY_CHARS = 300;

interface SearchFeedback {
  tone: "info" | "warning" | "error";
  title: string;
  message: string;
}

export function SearchBox({ compact = false }: { compact?: boolean }) {
  const [query, setQuery] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<SearchFeedback | null>(null);
  const inputId = useId();
  const inFlightRef = useRef(false);
  const router = useRouter();

  async function submitText(textToSubmit: string) {
    // Bloqueio rigoroso contra submissões duplicadas enquanto uma requisição está em andamento
    if (inFlightRef.current) return;

    const trimmed = textToSubmit.replace(/\s+/g, " ").trim();
    if (trimmed.length === 0) {
      setFeedback({
        tone: "info",
        title: "Conte o que você procura",
        message:
          "Descreva a ocasião, companhia ou clima que deseja viver — ou escolha um Mood abaixo.",
      });
      return;
    }

    if (trimmed.length > MAX_QUERY_CHARS) {
      setFeedback({
        tone: "error",
        title: "Texto muito longo",
        message: `Use até ${MAX_QUERY_CHARS} caracteres para descrever o rolê.`,
      });
      return;
    }

    inFlightRef.current = true;
    setSubmitting(true);
    setFeedback(null);

    try {
      const result = await apiRequest<InterpretIntentResult>("/api/ai/interpret", {
        method: "POST",
        body: { query: trimmed },
      });

      if (result.status === "supported" && result.filters) {
        const qs = serializeFiltersToQueryString(result.filters, {
          source: result.source,
        });
        router.push(`/explore${qs}`);
        return;
      }

      if (result.status === "unsupported") {
        setFeedback({
          tone: "info",
          title: "Foco em restaurantes e experiências",
          message: STATIC_NOTICE_MESSAGES.unsupported_scope,
        });
        return;
      }

      if (result.status === "needs_clarification") {
        const message = result.clarifyHint
          ? CLARIFY_HINT_MESSAGES[result.clarifyHint]
          : STATIC_NOTICE_MESSAGES.needs_clarification;
        setFeedback({
          tone: "info",
          title: "Preciso de um pouco mais de contexto",
          message,
        });
        return;
      }

      // Nível 3: manual_selection
      setFeedback({
        tone: "warning",
        title: "Vamos escolher pelos Moods e filtros",
        message: STATIC_NOTICE_MESSAGES.ai_unavailable_manual,
      });
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 429) {
        const waitHint = err.retryAfterSeconds
          ? ` Tente novamente em cerca de ${err.retryAfterSeconds} s.`
          : "";
        setFeedback({
          tone: "warning",
          title: "Muitas buscas seguidas",
          message: `${err.message}${waitHint}`,
        });
      } else {
        setFeedback({
          tone: "error",
          title: "Não foi possível interpretar agora",
          message:
            err instanceof ApiClientError
              ? err.message
              : "Tente novamente em instantes ou explore pelos Moods abaixo.",
        });
      }
    } finally {
      inFlightRef.current = false;
      setSubmitting(false);
    }
  }

  function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    void submitText(query);
  }

  return (
    <div className="w-full">
      <form
        onSubmit={handleFormSubmit}
        role="search"
        aria-label="Busca inteligente por ocasião e experiência"
        className="relative"
      >
        <label htmlFor={inputId} className="sr-only">
          Descreva o que você está procurando
        </label>

        <div className="flex flex-col gap-2 rounded-3xl border border-border bg-surface p-2 shadow-sm transition-shadow focus-within:border-coral/50 focus-within:shadow-md sm:flex-row sm:items-center">
          <div className="flex flex-1 items-center gap-3 px-3 py-1.5">
            <Search
              className="h-5 w-5 shrink-0 text-coral-text"
              aria-hidden="true"
            />
            <input
              id={inputId}
              type="text"
              value={query}
              maxLength={MAX_QUERY_CHARS}
              disabled={submitting}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Descreva o que você está procurando..."
              className="w-full bg-transparent text-base text-ink placeholder:text-ink-subtle focus:outline-none disabled:opacity-60"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-2xl bg-coral px-5 text-sm font-semibold text-white transition-colors hover:bg-coral-hover disabled:cursor-not-allowed disabled:opacity-70"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Interpretando...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                Descobrir
              </>
            )}
          </button>
        </div>

        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 px-2 text-xs text-ink-subtle">
          <span>
            Evite incluir dados pessoais (e-mail, telefone ou CPF).
          </span>
          <span aria-live="polite">
            {query.length}/{MAX_QUERY_CHARS}
          </span>
        </div>
      </form>

      {submitting ? (
        <p
          role="status"
          aria-live="polite"
          className="mt-3 flex items-center gap-2 px-2 text-xs font-medium text-coral-text"
        >
          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          Interpretando sua ocasião em filtros estruturados...
        </p>
      ) : null}

      {feedback ? (
        <div
          role={feedback.tone === "error" ? "alert" : "status"}
          aria-live="polite"
          className={`mt-4 flex flex-col gap-3 rounded-2xl border p-4 text-sm sm:flex-row sm:items-center sm:justify-between ${
            feedback.tone === "warning"
              ? "border-amber-text/20 bg-amber-soft text-amber-text"
              : feedback.tone === "error"
                ? "border-coral/30 bg-coral-soft text-coral-text"
                : "border-border bg-surface text-ink"
          }`}
        >
          <div className="flex items-start gap-3">
            {feedback.tone === "info" ? (
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-coral-text" aria-hidden="true" />
            ) : (
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            )}
            <div>
              <p className="font-semibold">{feedback.title}</p>
              <p className="mt-0.5 text-xs leading-relaxed opacity-90">
                {feedback.message}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => router.push("/explore?source=manual")}
            className="inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 rounded-full border border-current/25 bg-surface/80 px-4 text-xs font-semibold text-ink hover:bg-surface"
          >
            Explorar manualmente
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      ) : null}

      {!compact ? (
        <div className="mt-4">
          <p className="px-1 text-xs font-medium text-ink-muted">
            Exemplos para testar:
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {EXAMPLE_QUERIES.map((example) => (
              <button
                key={example}
                type="button"
                disabled={submitting}
                onClick={() => {
                  setQuery(example);
                  void submitText(example);
                }}
                className="min-h-9 rounded-full border border-border bg-surface/90 px-3.5 py-1.5 text-left text-xs font-medium text-ink-muted transition-colors hover:border-coral/40 hover:bg-coral-soft/50 hover:text-ink disabled:opacity-50"
              >
                “{example}”
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
