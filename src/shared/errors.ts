export type ErrorCode =
  | "VALIDATION_ERROR"
  | "UNAUTHENTICATED"
  | "FORBIDDEN_ORIGIN"
  | "NOT_FOUND"
  | "CONFLICT"
  | "RATE_LIMITED"
  | "INTERNAL_ERROR";

export class AppError extends Error {
  readonly code: ErrorCode;
  readonly status: number;
  readonly details?: unknown;
  readonly retryAfterSeconds?: number;

  constructor(options: {
    code: ErrorCode;
    message: string;
    status: number;
    details?: unknown;
    retryAfterSeconds?: number;
  }) {
    super(options.message);
    this.name = "AppError";
    this.code = options.code;
    this.status = options.status;
    this.details = options.details;
    this.retryAfterSeconds = options.retryAfterSeconds;
  }

  static validation(message: string, details?: unknown): AppError {
    return new AppError({
      code: "VALIDATION_ERROR",
      message,
      status: 400,
      details,
    });
  }

  static unauthenticated(message = "Sessão não autenticada."): AppError {
    return new AppError({
      code: "UNAUTHENTICATED",
      message,
      status: 401,
    });
  }

  static forbiddenOrigin(message = "Origem da requisição não permitida."): AppError {
    return new AppError({
      code: "FORBIDDEN_ORIGIN",
      message,
      status: 403,
    });
  }

  static notFound(message = "Recurso não encontrado."): AppError {
    return new AppError({
      code: "NOT_FOUND",
      message,
      status: 404,
    });
  }

  static conflict(message: string): AppError {
    return new AppError({
      code: "CONFLICT",
      message,
      status: 409,
    });
  }

  static rateLimited(message: string, retryAfterSeconds: number): AppError {
    return new AppError({
      code: "RATE_LIMITED",
      message,
      status: 429,
      retryAfterSeconds: Math.max(1, Math.ceil(retryAfterSeconds)),
    });
  }

  static internal(message = "Erro interno inesperado."): AppError {
    return new AppError({
      code: "INTERNAL_ERROR",
      message,
      status: 500,
    });
  }
}
