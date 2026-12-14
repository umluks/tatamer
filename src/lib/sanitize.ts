/**
 * Utilitários de Sanitização e Segurança de Dados da Plataforma TATAMER.
 * Previne ataques de injeção (XSS, SQLi), sanitiza inputs de formulários
 * e limpa objetos de resposta para evitar vazamento de credenciais.
 */

/**
 * Remove tags HTML, scripts maliciosos e caracteres invisíveis de controle.
 */
export function sanitizeString(value?: string | null): string {
  if (!value || typeof value !== "string") return "";
  return value
    .replace(/<[^>]*>/g, "") // Remove tags HTML
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, "") // Remove caracteres de controle ASCII
    .trim();
}

/**
 * Normaliza e valida endereço de e-mail.
 */
export function sanitizeEmail(email?: string | null): string {
  if (!email || typeof email !== "string") return "";
  return email
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9._%+-@]/g, "");
}

/**
 * Higieniza CPF mantendo estritamente dígitos numéricos.
 */
export function sanitizeCpf(cpf?: string | null): string | null {
  if (!cpf || typeof cpf !== "string") return null;
  const digits = cpf.replace(/\D/g, "");
  return digits.length > 0 ? digits : null;
}

/**
 * Higieniza número de telefone mantendo dígitos ou formato E.164.
 */
export function sanitizePhone(phone?: string | null): string | null {
  if (!phone || typeof phone !== "string") return null;
  const cleaned = phone.replace(/[^\d+()-\s]/g, "").trim();
  return cleaned.length > 0 ? cleaned : null;
}

/**
 * Sanitiza slugs de academias e entidades para prevenir navegações arbitrárias.
 */
export function sanitizeSlug(slug?: string | null): string {
  if (!slug || typeof slug !== "string") return "";
  return slug
    .toLowerCase()
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9-]/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * Remove campos sensíveis (como password_hash, tokens, segredos) de objetos antes do envio ao cliente.
 */
const DEFAULT_SENSITIVE_KEYS = new Set([
  "password_hash",
  "password",
  "service_role_key",
  "secret",
  "jwt_secret",
  "vapid_private_key",
]);

export function stripSensitiveFields<T extends Record<string, any>>(
  data: T,
  additionalSensitiveKeys: string[] = []
): Partial<T> {
  if (!data || typeof data !== "object") return data;

  const sensitive = new Set([...DEFAULT_SENSITIVE_KEYS, ...additionalSensitiveKeys]);

  if (Array.isArray(data)) {
    return data.map((item) => stripSensitiveFields(item, additionalSensitiveKeys)) as any;
  }

  const sanitized: Record<string, any> = {};
  for (const [key, val] of Object.entries(data)) {
    if (sensitive.has(key.toLowerCase())) {
      continue;
    }
    if (val && typeof val === "object" && !(val instanceof Date)) {
      sanitized[key] = stripSensitiveFields(val, additionalSensitiveKeys);
    } else {
      sanitized[key] = val;
    }
  }

  return sanitized as Partial<T>;
}

/**
 * Escapa caracteres especiais HTML para evitar injeção em templates de e-mail.
 */
export function escapeHtml(value?: string | null): string {
  if (!value || typeof value !== "string") return "";
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Valida URL externa contra SSRF (bloqueia localhost, IPs privados e protocolos não HTTP/HTTPS).
 */
export function isSafeExternalHttpUrl(rawUrl?: string | null): boolean {
  if (!rawUrl || typeof rawUrl !== "string") return false;
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host === "localhost" ||
      host === "127.0.0.1" ||
      host === "0.0.0.0" ||
      host === "::1" ||
      host === "[::1]" ||
      host.endsWith(".local") ||
      host.endsWith(".internal")
    ) {
      return false;
    }
    // Bloqueia faixas IPv4 privadas e link-local (10.x, 172.16-31.x, 192.168.x, 169.254.x)
    const ipv4 = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
    if (ipv4) {
      const a = Number(ipv4[1]);
      const b = Number(ipv4[2]);
      if (
        a === 10 ||
        a === 127 ||
        a === 0 ||
        (a === 169 && b === 254) ||
        (a === 172 && b >= 16 && b <= 31) ||
        (a === 192 && b === 168)
      ) {
        return false;
      }
    }
    return true;
  } catch {
    return false;
  }
}
