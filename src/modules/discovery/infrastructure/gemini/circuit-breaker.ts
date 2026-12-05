import type { AiErrorCode } from "../../domain/interpretation";

export interface CircuitBreakerState {
  openUntil: number;
  reason: AiErrorCode | null;
  loggedForCurrentWindow: boolean;
}

/**
 * Circuit breaker leve em memória (por instância serverless).
 * Evita martelar a Gemini API quando há cota diária esgotada ou erro de configuração.
 */
export class AiCircuitBreaker {
  private state: CircuitBreakerState = {
    openUntil: 0,
    reason: null,
    loggedForCurrentWindow: false,
  };

  constructor(private readonly now: () => number = () => Date.now()) {}

  isOpen(): boolean {
    if (this.state.openUntil === 0) return false;
    if (this.now() >= this.state.openUntil) {
      this.reset();
      return false;
    }
    return true;
  }

  getReason(): AiErrorCode | null {
    return this.isOpen() ? this.state.reason : null;
  }

  trip(reason: AiErrorCode, cooldownMs: number): boolean {
    const wasOpen = this.isOpen();
    this.state = {
      openUntil: this.now() + cooldownMs,
      reason,
      loggedForCurrentWindow: wasOpen ? this.state.loggedForCurrentWindow : false,
    };

    if (!this.state.loggedForCurrentWindow) {
      this.state.loggedForCurrentWindow = true;
      return true; // indica ao chamador que pode emitir 1 único log de alerta
    }
    return false;
  }

  reset(): void {
    this.state = {
      openUntil: 0,
      reason: null,
      loggedForCurrentWindow: false,
    };
  }
}
