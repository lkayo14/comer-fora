import type { ProviderInterpretationOutput } from "./interpretation";

export interface IntentInterpreter {
  readonly modelName: string;
  readonly promptVersion: string;
  interpret(
    sanitizedQuery: string,
    signal: AbortSignal
  ): Promise<ProviderInterpretationOutput>;
}
