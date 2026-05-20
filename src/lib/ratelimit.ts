// Simple in-memory rate limiter. Single-process only — fine for local-only dev.
// Window-based counters keyed by bucket name.
const buckets = new Map<string, { count: number; resetAt: number }>();

export type RateLimitResult = {
  ok: boolean;
  remaining: number;
  retryAfterSec: number;
};

export function checkRateLimit(
  bucket: string,
  maxPerWindow: number,
  windowMs: number,
): RateLimitResult {
  const now = Date.now();
  const cur = buckets.get(bucket);
  if (!cur || cur.resetAt <= now) {
    buckets.set(bucket, { count: 1, resetAt: now + windowMs });
    return { ok: true, remaining: maxPerWindow - 1, retryAfterSec: 0 };
  }
  if (cur.count >= maxPerWindow) {
    return {
      ok: false,
      remaining: 0,
      retryAfterSec: Math.max(1, Math.ceil((cur.resetAt - now) / 1000)),
    };
  }
  cur.count += 1;
  return { ok: true, remaining: maxPerWindow - cur.count, retryAfterSec: 0 };
}
