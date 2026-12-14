import { NextRequest } from "next/server";

interface RateLimitBucket {
  timestamps: number[];
}

const globalForRateLimit = globalThis as unknown as {
  __tatamerRateLimitStore?: Map<string, RateLimitBucket>;
  __tatamerRateLimitLastCleanup?: number;
};

const store: Map<string, RateLimitBucket> =
  globalForRateLimit.__tatamerRateLimitStore || new Map<string, RateLimitBucket>();
globalForRateLimit.__tatamerRateLimitStore = store;

/**
 * Extrai o IP do cliente considerando proxies reversos confiáveis.
 */
export function getClientIp(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = req.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "unknown";
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

/**
 * Limitador de taxa por janela deslizante em memória.
 */
export function checkRateLimit(
  key: string,
  maxRequests = 10,
  windowMs = 60_000
): RateLimitResult {
  const now = Date.now();
  const cutoff = now - windowMs;

  // Limpeza periódica para evitar crescimento ilimitado em memória
  const lastCleanup = globalForRateLimit.__tatamerRateLimitLastCleanup || 0;
  if (now - lastCleanup > 5 * 60_000) {
    for (const [k, bucket] of store.entries()) {
      const active = bucket.timestamps.filter((t) => t > cutoff);
      if (active.length === 0) {
        store.delete(k);
      } else {
        bucket.timestamps = active;
      }
    }
    globalForRateLimit.__tatamerRateLimitLastCleanup = now;
  }

  const bucket = store.get(key) || { timestamps: [] };
  bucket.timestamps = bucket.timestamps.filter((t) => t > cutoff);

  if (bucket.timestamps.length >= maxRequests) {
    const oldest = bucket.timestamps[0] || now;
    const retryAfterSeconds = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
    store.set(key, bucket);
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds,
    };
  }

  bucket.timestamps.push(now);
  store.set(key, bucket);
  return {
    allowed: true,
    remaining: Math.max(0, maxRequests - bucket.timestamps.length),
    retryAfterSeconds: 0,
  };
}
