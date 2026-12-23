/**
 * ==============================================================================
 * TATAMER — LGPD / PII GUARDRAIL PARA PROMPTS DE IA
 * ==============================================================================
 * Remove ou mascara dados pessoais identificáveis (CPF, e-mail, telefone) e
 * reduz exposição de nomes completos e fichas médicas antes de chamadas LLM.
 */

const CPF_FORMATTED_REGEX = /\b\d{3}\.\d{3}\.\d{3}-\d{2}\b/g;
const CPF_NUMERIC_REGEX = /\b\d{11}\b/g;
const EMAIL_REGEX = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi;
const PHONE_BR_REGEX = /(?:\+?55\s?)?(?:\(?\d{2}\)?\s?)(?:9\s?)?\d{4}[-\s]?\d{4}\b/g;

/**
 * Redige CPFs (com ou sem pontuação), e-mails e telefones de textos livres antes do envio a provedores externos.
 */
export function sanitizePromptText(input: string): string {
  if (!input) return "";
  return input
    .replace(CPF_FORMATTED_REGEX, "[CPF_OCULTO]")
    .replace(EMAIL_REGEX, "[EMAIL_OCULTO]")
    .replace(CPF_NUMERIC_REGEX, "[CPF_OCULTO]")
    .replace(PHONE_BR_REGEX, "[TELEFONE_OCULTO]");
}

/**
 * Extrai apenas o primeiro nome (ou fallback neutro) para evitar envio de nome completo.
 */
export function getFirstNameOrAlias(fullName?: string | null, fallback = "Atleta"): string {
  const clean = String(fullName || "")
    .replace(/[^\p{L}\s-]/gu, " ")
    .trim();
  if (!clean) return fallback;
  const first = clean.split(/\s+/)[0];
  return first ? first.slice(0, 32) : fallback;
}

/**
 * Converte observações médicas sensíveis em sinalização pedagógica genérica (LGPD).
 */
export function summarizeMedicalFlag(medicalNotes?: string | null): string | null {
  const clean = String(medicalNotes || "").trim();
  if (!clean) return null;
  return "Possui observações médicas registradas na academia (priorizar progressão segura, aquecimento gradual e supervisão do instrutor).";
}
