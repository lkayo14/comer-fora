import { NextResponse, type NextRequest } from "next/server";
import { AppError } from "@/shared/errors";

export type RouteContext<P = Record<string, string>> = {
  params: Promise<P>;
};

export function errorToHttpResponse(err: unknown): NextResponse {
  if (err instanceof AppError) {
    const headers: Record<string, string> = {};
    if (err.retryAfterSeconds !== undefined) {
      headers["Retry-After"] = String(err.retryAfterSeconds);
    }

    return NextResponse.json(
      {
        error: {
          code: err.code,
          message: err.message,
          ...(err.details !== undefined ? { details: err.details } : {}),
        },
      },
      { status: err.status, headers }
    );
  }

  // Nunca expor stack traces, segredos ou detalhes internos na resposta
  return NextResponse.json(
    {
      error: {
        code: "INTERNAL_ERROR",
        message: "Ocorreu um erro interno ao processar sua solicitação.",
      },
    },
    { status: 500 }
  );
}

export async function parseJsonBody(request: NextRequest): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw AppError.validation("Corpo da requisição JSON inválido.");
  }
}

export function withErrorHandling<P = Record<string, string>>(
  handler: (
    request: NextRequest,
    context: RouteContext<P>
  ) => Promise<NextResponse>
) {
  return async (
    request: NextRequest,
    context: RouteContext<P>
  ): Promise<NextResponse> => {
    try {
      return await handler(request, context);
    } catch (err) {
      return errorToHttpResponse(err);
    }
  };
}
