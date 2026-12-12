/**
 * src/lib/rateLimit.ts
 *
 * Simple in-memory per-IP rate limiter for login attempts.
 * Window: 60 seconds, max 10 attempts per IP.
 */

interface Bucket {
  count: number;
  resetAt: number;
}

const WINDOW_MS = 60_000;
const MAX_ATTEMPTS = 10;

declare global {
  // eslint-disable-next-line no-var
  var __loginRateLimitMap: Map<string, Bucket> | undefined;
}

const buckets: Map<string, Bucket> =
  global.__loginRateLimitMap ?? new Map<string, Bucket>();

if (process.env.NODE_ENV !== "production") {
  global.__loginRateLimitMap = buckets;
}

export function checkLoginRateLimit(ip: string): {
  allowed: boolean;
  retryAfterSeconds: number;
} {
  const now = Date.now();
  const existing = buckets.get(ip);

  if (!existing || now > existing.resetAt) {
    buckets.set(ip, { count: 1, resetAt: now + WINDOW_MS });
    return { allowed: true, retryAfterSeconds: 0 };
  }

  if (existing.count >= MAX_ATTEMPTS) {
    const retryAfterSeconds = Math.ceil((existing.resetAt - now) / 1000);
    return { allowed: false, retryAfterSeconds };
  }

  existing.count += 1;
  return { allowed: true, retryAfterSeconds: 0 };
}
