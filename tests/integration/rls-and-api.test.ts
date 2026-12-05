import { existsSync } from "node:fs";
import path from "node:path";
import dotenv from "dotenv";
import { createClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";
import type { Database } from "@/infrastructure/supabase/database.types";

const envLocalPath = path.resolve(process.cwd(), ".env.local");
if (existsSync(envLocalPath)) {
  dotenv.config({ path: envLocalPath, quiet: true });
}

const shouldRun =
  process.env.RUN_INTEGRATION === "1" &&
  Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL) &&
  Boolean(process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);

describe.skipIf(!shouldRun)(
  "Integração essencial — RLS e persistência no Supabase Cloud",
  () => {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;

    function createAnonClient() {
      return createClient<Database>(url, key, {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      });
    }

    it("permite leitura pública de restaurants e bloqueia escrita por anon", async () => {
      const anon = createAnonClient();
      const { data: list, error: readErr } = await anon
        .from("restaurants")
        .select("id, slug")
        .limit(5);

      expect(readErr).toBeNull();
      expect((list ?? []).length).toBeGreaterThan(0);

      const { error: writeErr } = await anon.from("restaurants").insert({
        id: "99999999-9999-4999-8999-999999999999",
        slug: "teste-rls-proibido",
        name: "Teste Proibido",
        description: "Nao deve ser inserido",
        cuisine: "cafe",
        neighborhood: "Pinheiros",
        occasions: ["coffee"],
        ambience_tags: ["quiet"],
        price_level: 1,
        average_ticket_min: 30,
        average_ticket_max: 50,
        image_url: "https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb",
      });
      expect(writeErr).not.toBeNull();
    });

    it("isola favoritos, eventos e ai_interpretations entre dois usuários anônimos e valida triggers", async () => {
      const clientA = createAnonClient();
      const clientB = createAnonClient();

      const authA = await clientA.auth.signInAnonymously();
      const authB = await clientB.auth.signInAnonymously();
      expect(authA.error).toBeNull();
      expect(authB.error).toBeNull();

      const userA = authA.data.user!.id;
      const userB = authB.data.user!.id;
      expect(userA).not.toBe(userB);

      const { data: firstRestaurant } = await clientA
        .from("restaurants")
        .select("id")
        .limit(1)
        .single();
      const restaurantId = firstRestaurant!.id;

      // Usuário A adiciona favorito
      const { error: favErr } = await clientA.from("favorites").insert({
        user_id: userA,
        restaurant_id: restaurantId,
      });
      expect(favErr).toBeNull();

      // Trigger deve ter gravado favorite_added para A
      const { data: eventsA } = await clientA
        .from("user_events")
        .select("event_type")
        .eq("user_id", userA)
        .eq("event_type", "favorite_added");
      expect((eventsA ?? []).length).toBeGreaterThanOrEqual(1);

      // Usuário B NÃO vê favoritos de A
      const { data: bSeesA } = await clientB
        .from("favorites")
        .select("id")
        .eq("user_id", userA);
      expect(bSeesA ?? []).toHaveLength(0);

      // Usuário B NÃO consegue inserir favorito em nome de A
      const { error: spoofErr } = await clientB.from("favorites").insert({
        user_id: userA,
        restaurant_id: restaurantId,
      });
      expect(spoofErr).not.toBeNull();

      // Usuário B NÃO consegue apagar favorito de A
      await clientB
        .from("favorites")
        .delete()
        .eq("user_id", userA)
        .eq("restaurant_id", restaurantId);
      const { data: stillExists } = await clientA
        .from("favorites")
        .select("id")
        .eq("user_id", userA)
        .eq("restaurant_id", restaurantId);
      expect(stillExists ?? []).toHaveLength(1);

      // Client NÃO pode forjar favorite_added diretamente em user_events
      const { error: forgedEventErr } = await clientA.from("user_events").insert({
        user_id: userA,
        restaurant_id: restaurantId,
        event_type: "favorite_added",
      });
      expect(forgedEventErr).not.toBeNull();

      // Usuário A grava telemetria em ai_interpretations e NÃO consegue apagá-la (proteção da cota)
      const { data: aiRow, error: aiInsertErr } = await clientA
        .from("ai_interpretations")
        .insert({
          user_id: userA,
          model: "gemini-3.5-flash-lite",
          prompt_version: "interpret-v1",
          source: "ai",
          status: "supported",
          gemini_called: true,
          cache_hit: false,
          attempts: 1,
          latency_ms: 420,
          input_chars: 25,
        })
        .select("id")
        .single();
      expect(aiInsertErr).toBeNull();

      await clientA.from("ai_interpretations").delete().eq("id", aiRow!.id);
      const { data: aiStillThere } = await clientA
        .from("ai_interpretations")
        .select("id")
        .eq("id", aiRow!.id);
      expect(aiStillThere ?? []).toHaveLength(1);

      // Limpeza do favorito de A
      await clientA
        .from("favorites")
        .delete()
        .eq("user_id", userA)
        .eq("restaurant_id", restaurantId);
    });
  }
);
