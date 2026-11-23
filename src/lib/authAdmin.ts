import crypto from "crypto";

const SECRET = process.env.JWT_SECRET || "fightcore-super-secret-admin-session-key";

export interface AdminSessionData {
  id: string;
  email: string;
  fullName: string;
  role: "super_admin";
  avatarUrl?: string | null;
  exp: number;
}

/**
 * Cria um token de sessão assinado com HMAC SHA-256
 */
export function signAdminToken(payload: Omit<AdminSessionData, "exp">, expiresInHours = 24): string {
  const exp = Math.floor(Date.now() / 1000) + expiresInHours * 3600;
  const session: AdminSessionData = { ...payload, exp };
  const encodedPayload = Buffer.from(JSON.stringify(session)).toString("base64url");
  const signature = crypto.createHmac("sha256", SECRET).update(encodedPayload).digest("base64url");
  return `${encodedPayload}.${signature}`;
}

/**
 * Gera hash criptográfico seguro (scrypt com salt aleatório) para senhas
 */
export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derivedKey = crypto.scryptSync(password, salt, 64).toString("hex");
  return `scrypt:${salt}:${derivedKey}`;
}

/**
 * Valida a senha contra o hash armazenado
 */
export function verifyPassword(password: string, storedHash: string): boolean {
  try {
    if (!storedHash) return false;
    if (storedHash.startsWith("scrypt:")) {
      const parts = storedHash.split(":");
      if (parts.length !== 3) return false;
      const [, salt, expectedKey] = parts;
      const derivedKey = crypto.scryptSync(password, salt, 64).toString("hex");
      return crypto.timingSafeEqual(Buffer.from(derivedKey), Buffer.from(expectedKey));
    }
    // Suporte a hash simples sha256
    if (storedHash.startsWith("sha256:")) {
      const parts = storedHash.split(":");
      if (parts.length !== 3) return false;
      const [, salt, expectedKey] = parts;
      const computed = crypto.createHash("sha256").update(salt + password).digest("hex");
      return crypto.timingSafeEqual(Buffer.from(computed), Buffer.from(expectedKey));
    }
    return false;
  } catch {
    return false;
  }
}

/**
 * Valida e decodifica o token de sessão do Administrador Geral
 */
export function verifyAdminToken(token: string): AdminSessionData | null {
  try {
    const [encodedPayload, signature] = token.split(".");
    if (!encodedPayload || !signature) return null;

    const expectedSignature = crypto.createHmac("sha256", SECRET).update(encodedPayload).digest("base64url");
    if (!crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expectedSignature))) {
      return null;
    }

    const payload: AdminSessionData = JSON.parse(Buffer.from(encodedPayload, "base64url").toString("utf-8"));
    if (payload.exp < Math.floor(Date.now() / 1000)) {
      return null; // Token expirado
    }

    return payload;
  } catch {
    return null;
  }
}
