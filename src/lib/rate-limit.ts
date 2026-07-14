// In-memory, per-instance fixed-window rate limiter. Good enough to blunt
// casual abuse/brute-force on a single-instance deploy; it does not share
// state across serverless instances. For real multi-instance production
// scale, swap this for a durable store (e.g. Upstash Redis) — see README.
const buckets = new Map<string, { count: number; resetAt: number }>();

export function rateLimit(key: string, limit: number, windowMs: number) {
  const now = Date.now();
  const bucket = buckets.get(key);

  if (!bucket || now > bucket.resetAt) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (bucket.count >= limit) {
    return false;
  }
  bucket.count += 1;
  return true;
}
