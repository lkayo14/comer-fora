import type { AiErrorCode } from "../domain/interpretation";

export interface ClassifiedAiError {
  code: AiErrorCode;
  retryable: boolean;
  shouldTripCircuit: boolean;
  circuitCooldownMs?: number;
  retryAfterMs?: number;
  httpStatus?: number;
}

export interface ResilientCallClock {
  now(): number;
  sleep(ms: number): Promise<void>;
  random(): number;
}

export const defaultClock: ResilientCallClock = {
  now: () => Date.now(),
  sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
  random: () => Math.random(),
};

export interface ResilientCallOptions {
  timeoutMs: number;
  maxRetries: number;
  classifyError: (err: unknown) => ClassifiedAiError;
  clock?: ResilientCallClock;
}

export type ResilientCallOutcome<T> =
  | { ok: true; value: T; attempts: number }
  | { ok: false; error: ClassifiedAiError; attempts: number };

const MIN_USEFUL_RETRY_BUDGET_MS = 1_500;
const BASE_BACKOFF_MS = 300;
const MAX_JITTER_MS = 250;

export async function runResilientCall<T>(
  operation: (signal: AbortSignal) => Promise<T>,
  options: ResilientCallOptions
): Promise<ResilientCallOutcome<T>> {
  const clock = options.clock ?? defaultClock;
  const maxAttempts = 1 + Math.max(0, options.maxRetries);
  const deadline = clock.now() + options.timeoutMs;

  let attempts = 0;
  let lastError: ClassifiedAiError = {
    code: "unknown",
    retryable: false,
    shouldTripCircuit: false,
  };

  while (attempts < maxAttempts) {
    const remainingMs = deadline - clock.now();
    if (remainingMs <= 0) {
      return {
        ok: false,
        error: { code: "timeout", retryable: false, shouldTripCircuit: false },
        attempts,
      };
    }

    attempts += 1;
    const controller = new AbortController();
    let timedOut = false;

    const timer = setTimeout(() => {
      timedOut = true;
      controller.abort(new Error("AI_TIMEOUT"));
    }, remainingMs);

    try {
      const value = await operation(controller.signal);
      clearTimeout(timer);
      return { ok: true, value, attempts };
    } catch (err) {
      clearTimeout(timer);

      const classified: ClassifiedAiError =
        timedOut || controller.signal.aborted
          ? { code: "timeout", retryable: false, shouldTripCircuit: false }
          : options.classifyError(err);

      lastError = classified;

      if (!classified.retryable || attempts >= maxAttempts) {
        return { ok: false, error: classified, attempts };
      }

      const backoffMs =
        classified.retryAfterMs !== undefined
          ? classified.retryAfterMs
          : BASE_BACKOFF_MS * Math.pow(2, attempts - 1) +
            Math.floor(clock.random() * MAX_JITTER_MS);

      const remainingAfterAttempt = deadline - clock.now();
      if (backoffMs + MIN_USEFUL_RETRY_BUDGET_MS > remainingAfterAttempt) {
        return { ok: false, error: classified, attempts };
      }

      await clock.sleep(backoffMs);
    }
  }

  return { ok: false, error: lastError, attempts };
}
