import type { InterpretIntentResult } from "../domain/interpretation";

interface CacheEntry {
  value: InterpretIntentResult;
  expiresAt: number;
}

/**
 * Cache LRU simples em memória (por instância) + single-flight contra chamadas duplicadas.
 * Guarda exclusivamente respostas válidas da Gemini (nunca fallback), sem adicionar Redis.
 */
export class MemoryInterpretationCache {
  private readonly store = new Map<string, CacheEntry>();
  private readonly inFlight = new Map<string, Promise<InterpretIntentResult>>();

  constructor(
    private readonly options: {
      ttlMs?: number;
      maxEntries?: number;
      now?: () => number;
    } = {}
  ) {}

  private get ttlMs(): number {
    return this.options.ttlMs ?? 15 * 60 * 1000;
  }

  private get maxEntries(): number {
    return this.options.maxEntries ?? 500;
  }

  private now(): number {
    return (this.options.now ?? Date.now)();
  }

  get(key: string): InterpretIntentResult | null {
    const entry = this.store.get(key);
    if (!entry) return null;
    if (this.now() >= entry.expiresAt) {
      this.store.delete(key);
      return null;
    }
    // Promove para o fim (LRU)
    this.store.delete(key);
    this.store.set(key, entry);
    return entry.value;
  }

  set(key: string, value: InterpretIntentResult): void {
    if (value.source !== "ai") return;
    if (this.store.has(key)) {
      this.store.delete(key);
    } else if (this.store.size >= this.maxEntries) {
      const oldestKey = this.store.keys().next().value;
      if (oldestKey !== undefined) {
        this.store.delete(oldestKey);
      }
    }
    this.store.set(key, {
      value,
      expiresAt: this.now() + this.ttlMs,
    });
  }

  runSingleFlight(
    flightKey: string,
    factory: () => Promise<InterpretIntentResult>
  ): Promise<InterpretIntentResult> {
    const existing = this.inFlight.get(flightKey);
    if (existing) {
      return existing;
    }

    const promise = factory().finally(() => {
      this.inFlight.delete(flightKey);
    });
    this.inFlight.set(flightKey, promise);
    return promise;
  }

  clear(): void {
    this.store.clear();
    this.inFlight.clear();
  }
}
