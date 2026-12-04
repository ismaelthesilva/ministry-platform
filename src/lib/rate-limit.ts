/**
 * STOPGAP rate limiter: counts attempts in this process's memory.
 *
 * It only works for a single server instance. On Vercel every serverless
 * instance has its own counter and counters reset on a cold start, so an
 * attacker can get past it. A production limiter needs a shared store, for
 * example Upstash Redis (`@upstash/ratelimit`) or a database table with
 * (key, windowStart, count) and an atomic upsert.
 */
type Bucket = { count: number; resetAt: number };
const buckets = new Map<string, Bucket>();
const MAX_KEYS = 5000;

export function rateLimit(
  key: string,
  limit: number,
  windowMs: number,
  now = Date.now()
): { ok: boolean; retryAfterSec: number } {
  const b = buckets.get(key);
  if (!b || b.resetAt <= now) {
    if (buckets.size >= MAX_KEYS) {
      for (const [k, v] of buckets) if (v.resetAt <= now) buckets.delete(k);
      if (buckets.size >= MAX_KEYS) buckets.clear();
    }
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true, retryAfterSec: 0 };
  }
  b.count += 1;
  return b.count <= limit
    ? { ok: true, retryAfterSec: 0 }
    : { ok: false, retryAfterSec: Math.ceil((b.resetAt - now) / 1000) };
}

export const resetRateLimits = () => buckets.clear();

/** First address in x-forwarded-for, or "unknown". */
export function clientIp(headers: Headers): string {
  return (
    headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    headers.get("x-real-ip") ||
    "unknown"
  );
}
