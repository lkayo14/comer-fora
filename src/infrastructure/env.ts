import "server-only";
import { z } from "zod";

const serverEnvSchema = z.object({
  GEMINI_API_KEY: z.string().trim().min(1).optional(),
  GEMINI_MODEL: z.string().trim().min(1).default("gemini-3.5-flash-lite"),
  NEXT_PUBLIC_SUPABASE_URL: z.string().trim().url().optional(),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z.string().trim().min(1).optional(),
  AI_MAX_INPUT_CHARS: z.coerce.number().int().min(50).max(500).default(300),
  AI_MAX_OUTPUT_TOKENS: z.coerce.number().int().min(128).max(512).default(256),
  AI_RATE_PER_MINUTE: z.coerce.number().int().min(1).max(60).default(8),
  AI_RATE_PER_DAY: z.coerce.number().int().min(5).max(500).default(60),
  AI_TIMEOUT_MS: z.coerce.number().int().min(2000).max(12000).default(8000),
  AI_MAX_RETRIES: z.coerce.number().int().min(0).max(2).default(1),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

let cachedEnv: ServerEnv | null = null;

export function getServerEnv(): ServerEnv {
  if (cachedEnv) return cachedEnv;

  const parsed = serverEnvSchema.safeParse({
    GEMINI_API_KEY: process.env.GEMINI_API_KEY || undefined,
    GEMINI_MODEL: process.env.GEMINI_MODEL || undefined,
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL || undefined,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || undefined,
    AI_MAX_INPUT_CHARS: process.env.AI_MAX_INPUT_CHARS || undefined,
    AI_MAX_OUTPUT_TOKENS: process.env.AI_MAX_OUTPUT_TOKENS || undefined,
    AI_RATE_PER_MINUTE: process.env.AI_RATE_PER_MINUTE || undefined,
    AI_RATE_PER_DAY: process.env.AI_RATE_PER_DAY || undefined,
    AI_TIMEOUT_MS: process.env.AI_TIMEOUT_MS || undefined,
    AI_MAX_RETRIES: process.env.AI_MAX_RETRIES || undefined,
  });

  if (!parsed.success) {
    throw new Error("Configuração inválida de variáveis de ambiente no servidor.");
  }

  cachedEnv = parsed.data;
  return cachedEnv;
}

export function isSupabaseConfigured(): boolean {
  const env = getServerEnv();
  return Boolean(
    env.NEXT_PUBLIC_SUPABASE_URL && env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  );
}
