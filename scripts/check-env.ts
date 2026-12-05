import { existsSync } from "node:fs";
import path from "node:path";
import dotenv from "dotenv";

const envLocalPath = path.resolve(process.cwd(), ".env.local");
if (existsSync(envLocalPath)) {
  dotenv.config({ path: envLocalPath, quiet: true });
}

const REQUIRED_VARS = [
  { name: "GEMINI_API_KEY", scope: "server (segredo)" },
  { name: "GEMINI_MODEL", scope: "server", defaultValue: "gemini-3.5-flash-lite" },
  { name: "NEXT_PUBLIC_SUPABASE_URL", scope: "public" },
  { name: "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", scope: "public (protegida por RLS)" },
] as const;

const FORBIDDEN_VARS = [
  "NEXT_PUBLIC_GEMINI_API_KEY",
  "SUPABASE_SERVICE_ROLE_KEY",
  "NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY",
] as const;

console.log("=== Verificação de variáveis de ambiente (valores nunca são exibidos) ===");
console.log(`.env.local presente: ${existsSync(envLocalPath) ? "SIM" : "NÃO"}`);

let missingRequired = 0;

for (const item of REQUIRED_VARS) {
  const val = process.env[item.name];
  const present = typeof val === "string" && val.trim().length > 0;
  if (!present && !("defaultValue" in item)) {
    missingRequired += 1;
  }
  const status = present
    ? "CONFIGURADA"
    : "defaultValue" in item
      ? `AUSENTE (usará padrão: ${item.defaultValue})`
      : "AUSENTE (obrigatória)";
  console.log(`- ${item.name} [${item.scope}]: ${status}`);
}

let forbiddenFound = 0;
for (const name of FORBIDDEN_VARS) {
  const val = process.env[name];
  if (typeof val === "string" && val.trim().length > 0) {
    forbiddenFound += 1;
    console.error(`! ALERTA DE SEGURANÇA: ${name} NÃO deve estar configurada neste projeto.`);
  }
}

if (forbiddenFound > 0) {
  process.exit(1);
}

if (missingRequired > 0) {
  console.log(`\nFaltam ${missingRequired} variável(is) obrigatória(s). Preencha manualmente em .env.local.`);
  process.exit(2);
}

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
if (supabaseUrl) {
  try {
    const parsedUrl = new URL(supabaseUrl);
    if (parsedUrl.pathname !== "/" && parsedUrl.pathname !== "") {
      console.error(
        `! AVISO DE FORMATO: NEXT_PUBLIC_SUPABASE_URL deve ser apenas a URL base do projeto (sem "${parsedUrl.pathname}" no final).`
      );
      process.exit(1);
    }
  } catch {
    console.error("! AVISO DE FORMATO: NEXT_PUBLIC_SUPABASE_URL não é uma URL válida.");
    process.exit(1);
  }
}

console.log("\nTodas as variáveis obrigatórias estão configuradas.");
