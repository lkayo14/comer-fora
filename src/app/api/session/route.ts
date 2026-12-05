import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/infrastructure/supabase/server-client";
import { ensureAnonymousSession } from "@/infrastructure/supabase/auth";
import { assertSameOrigin } from "@/shared/http/same-origin";
import { withErrorHandling } from "@/shared/http/route-handler";

/**
 * Único ponto que cria a sessão anônima (Route Handler pode gravar cookies na resposta).
 */
export const POST = withErrorHandling(async (request: NextRequest) => {
  assertSameOrigin(request);
  const supabase = await createSupabaseServerClient();
  const user = await ensureAnonymousSession(supabase);
  return NextResponse.json(
    { isAnonymous: user.isAnonymous },
    { status: 200 }
  );
});
