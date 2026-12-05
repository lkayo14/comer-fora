import { createHash } from "node:crypto";
import { z } from "zod";

const CONTROL_CHARS_REGEX = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/;
const EMAIL_REGEX = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
const CPF_REGEX = /\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/g;
const PHONE_REGEX = /(?:\+55\s?)?(?:\(?\d{2}\)?\s?)(?:9\d{4}|\d{4})-?\d{4}\b/g;

export function createInterpretRequestSchema(maxChars: number) {
  return z
    .object({
      query: z
        .string()
        .transform((val) => val.replace(/\s+/g, " ").trim())
        .refine((val) => val.length >= 1, {
          message: "Descreva o tipo de experiência gastronômica que você procura.",
        })
        .refine((val) => val.length <= maxChars, {
          message: `O pedido pode ter no máximo ${maxChars} caracteres.`,
        })
        .refine((val) => !CONTROL_CHARS_REGEX.test(val), {
          message: "A busca contém caracteres inválidos.",
        }),
    })
    .strict();
}

export function redactPii(text: string): string {
  return text
    .replace(EMAIL_REGEX, "[removido]")
    .replace(CPF_REGEX, "[removido]")
    .replace(PHONE_REGEX, "[removido]");
}

export function normalizeForCacheKey(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

export function buildInterpretationCacheKey(params: {
  promptVersion: string;
  model: string;
  sanitizedQuery: string;
}): string {
  const normalized = normalizeForCacheKey(params.sanitizedQuery);
  return createHash("sha256")
    .update(`${params.promptVersion}::${params.model}::${normalized}`)
    .digest("hex");
}
