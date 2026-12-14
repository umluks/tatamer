import crypto from "crypto";

const globalForAuth = globalThis as unknown as {
  __tatamerDevJwtSecret?: string;
  __tatamerRevokedJtis?: Map<string, number>;
};

const revokedJtis: Map<string, number> =
  globalForAuth.__tatamerRevokedJtis || new Map<string, number>();
globalForAuth.__tatamerRevokedJtis = revokedJtis;

function getSigningSecret(): string {
  const envSecret = process.env.JWT_SECRET?.trim();
  if (envSecret && envSecret.length >= 16) {
    return envSecret;
  }

  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "Variável JWT_SECRET ausente ou insegura (< 16 caracteres) em ambiente de produção."
    );
  }

  if (!globalForAuth.__tatamerDevJwtSecret) {
    globalForAuth.__tatamerDevJwtSecret =
      envSecret || `tatamer-dev-${crypto.randomBytes(16).toString("hex")}`;
  }
  return globalForAuth.__tatamerDevJwtSecret;
}

export interface AdminSessionData {
  id: string;
  email: string;
  fullName: string;
  role: "super_admin";
  avatarUrl?: string | null;
  jti?: string;
  exp: number;
}

export interface TenantAdminSessionData {
  id: string;
  email: string;
  fullName: string;
  tenantId: string;
  slug: string;
  role: "super_admin" | "tenant_admin" | "teacher";
  jti?: string;
  exp: number;
}

export interface StudentSessionData {
  studentId: string;
  userId: string;
  tenantId: string;
  slug: string;
  fullName: string;
  role: "student";
  jti?: string;
  exp: number;
}

export interface GuardianSessionData {
  guardianId: string;
  userId: string;
  tenantId: string;
  slug: string;
  fullName: string;
  role: "guardian";
  jti?: string;
  exp: number;
}

function cleanupExpiredRevocations(nowSec: number) {
  if (revokedJtis.size > 5000) {
    for (const [jti, exp] of revokedJtis.entries()) {
      if (exp < nowSec) {
        revokedJtis.delete(jti);
      }
    }
  }
}

function signHmacPayload(payload: object): string {
  const secret = getSigningSecret();
  const jti = crypto.randomUUID();
  const encodedPayload = Buffer.from(JSON.stringify({ ...payload, jti })).toString("base64url");
  const signature = crypto
    .createHmac("sha256", secret)
    .update(encodedPayload)
    .digest("base64url");
  return `${encodedPayload}.${signature}`;
}

function verifyHmacPayload<T extends { exp: number; jti?: string }>(token: string): T | null {
  try {
    const secret = getSigningSecret();
    const parts = token.split(".");
    if (parts.length !== 2) return null;
    const [encodedPayload, signature] = parts;
    if (!encodedPayload || !signature) return null;

    const expectedSignature = crypto
      .createHmac("sha256", secret)
      .update(encodedPayload)
      .digest("base64url");
    if (signature.length !== expectedSignature.length) return null;
    if (!crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expectedSignature))) {
      return null;
    }

    const payload: T = JSON.parse(Buffer.from(encodedPayload, "base64url").toString("utf-8"));
    const nowSec = Math.floor(Date.now() / 1000);
    if (!payload.exp || payload.exp < nowSec) {
      return null;
    }

    if (payload.jti && revokedJtis.has(payload.jti)) {
      return null;
    }

    return payload;
  } catch {
    return null;
  }
}

/**
 * Revoga um token de sessão no servidor até sua data de expiração.
 */
export function revokeSessionToken(token?: string | null): void {
  if (!token) return;
  try {
    const [encodedPayload] = token.split(".");
    if (!encodedPayload) return;
    const payload = JSON.parse(Buffer.from(encodedPayload, "base64url").toString("utf-8")) as {
      jti?: string;
      exp?: number;
    };
    const nowSec = Math.floor(Date.now() / 1000);
    cleanupExpiredRevocations(nowSec);
    if (payload.jti) {
      revokedJtis.set(payload.jti, payload.exp || nowSec + 86400);
    }
  } catch {
    // ignore malformed token on logout
  }
}

/**
 * Cria um token de sessão assinado com HMAC SHA-256 para Super Admin.
 */
export function signAdminToken(
  payload: Omit<AdminSessionData, "exp" | "jti">,
  expiresInHours = 24
): string {
  const exp = Math.floor(Date.now() / 1000) + expiresInHours * 3600;
  return signHmacPayload({ ...payload, exp });
}

/**
 * Cria um token de sessão assinado com HMAC SHA-256 para Admin/Professor da Academia.
 */
export function signTenantAdminToken(
  payload: Omit<TenantAdminSessionData, "exp" | "jti" | "role"> & {
    role?: "super_admin" | "tenant_admin" | "teacher";
  },
  expiresInHours = 24
): string {
  const exp = Math.floor(Date.now() / 1000) + expiresInHours * 3600;
  return signHmacPayload({ ...payload, role: payload.role || "tenant_admin", exp });
}

/**
 * Cria um token de sessão assinado com HMAC SHA-256 para Aluno no Portal.
 */
export function signStudentToken(
  payload: Omit<StudentSessionData, "exp" | "jti">,
  expiresInHours = 24
): string {
  const exp = Math.floor(Date.now() / 1000) + expiresInHours * 3600;
  return signHmacPayload({ ...payload, exp });
}

/**
 * Cria um token de sessão assinado com HMAC SHA-256 para Responsável Legal.
 */
export function signGuardianToken(
  payload: Omit<GuardianSessionData, "exp" | "jti">,
  expiresInHours = 24
): string {
  const exp = Math.floor(Date.now() / 1000) + expiresInHours * 3600;
  return signHmacPayload({ ...payload, exp });
}

/**
 * Gera senha provisória criptograficamente aleatória para novos cadastros.
 */
export function generateTempPassword(length = 12): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#";
  const bytes = crypto.randomBytes(length);
  let out = "";
  for (let i = 0; i < length; i++) {
    out += chars[bytes[i] % chars.length];
  }
  return out;
}

/**
 * Gera hash criptográfico seguro (scrypt com salt aleatório) para senhas.
 */
export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derivedKey = crypto.scryptSync(password, salt, 64).toString("hex");
  return `scrypt:${salt}:${derivedKey}`;
}

/**
 * Valida a senha contra o hash armazenado.
 */
export function verifyPassword(password: string, storedHash: string): boolean {
  try {
    if (!storedHash) return false;
    if (storedHash.startsWith("scrypt:")) {
      const parts = storedHash.split(":");
      if (parts.length !== 3) return false;
      const [, salt, expectedKey] = parts;
      const derivedKey = crypto.scryptSync(password, salt, 64).toString("hex");
      if (derivedKey.length !== expectedKey.length) return false;
      return crypto.timingSafeEqual(Buffer.from(derivedKey), Buffer.from(expectedKey));
    }
    if (storedHash.startsWith("sha256:")) {
      const parts = storedHash.split(":");
      if (parts.length !== 3) return false;
      const [, salt, expectedKey] = parts;
      const computed = crypto.createHash("sha256").update(salt + password).digest("hex");
      if (computed.length !== expectedKey.length) return false;
      return crypto.timingSafeEqual(Buffer.from(computed), Buffer.from(expectedKey));
    }
    return false;
  } catch {
    return false;
  }
}

export function verifyAdminToken(token: string): AdminSessionData | null {
  return verifyHmacPayload<AdminSessionData>(token);
}

export function verifyTenantAdminToken(token: string): TenantAdminSessionData | null {
  return verifyHmacPayload<TenantAdminSessionData>(token);
}

export function verifyStudentToken(token: string): StudentSessionData | null {
  return verifyHmacPayload<StudentSessionData>(token);
}

export function verifyGuardianToken(token: string): GuardianSessionData | null {
  return verifyHmacPayload<GuardianSessionData>(token);
}
