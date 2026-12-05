import { NextResponse, type NextRequest } from "next/server";
import { requireUser } from "@/infrastructure/supabase/auth";
import { createRequestContainer } from "@/server/container";
import { assertSameOrigin } from "@/shared/http/same-origin";
import { parseJsonBody, withErrorHandling } from "@/shared/http/route-handler";

export const POST = withErrorHandling(async (request: NextRequest) => {
  assertSameOrigin(request);
  const container = await createRequestContainer();
  const user = await requireUser(container.supabase);
  const rawBody = await parseJsonBody(request);

  const intent = await container.createReservationIntent.execute(
    user.userId,
    rawBody
  );

  return NextResponse.json({ intent }, { status: 201 });
});
