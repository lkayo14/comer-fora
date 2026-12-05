import { NextResponse, type NextRequest } from "next/server";
import { requireUser } from "@/infrastructure/supabase/auth";
import { createRequestContainer } from "@/server/container";
import { assertSameOrigin } from "@/shared/http/same-origin";
import { withErrorHandling } from "@/shared/http/route-handler";

export const DELETE = withErrorHandling<{ restaurantId: string }>(
  async (request: NextRequest, context) => {
    assertSameOrigin(request);
    const container = await createRequestContainer();
    const user = await requireUser(container.supabase);
    const { restaurantId } = await context.params;

    await container.toggleFavorite.remove(user.userId, restaurantId);
    return new NextResponse(null, { status: 204 });
  }
);
