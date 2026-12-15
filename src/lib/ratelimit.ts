/**
 * Minimal in-process sliding-window rate limiter.
 * Suitable for a single-node MVP; for multi-node deployments replace with a
 * shared store (e.g. Redis). Clear limitation, documented in README.
 */
type Bucket = { hits: number[]; windowMs: number };

const buckets = new Map<string, Bucket>();

export function rateLimit(key: string, limit: number, windowMs: number): { ok: boolean; retryAfterMs: number } {
  const now = Date.now();
  const bucket = buckets.get(key) ?? { hits: [], windowMs };
  bucket.windowMs = windowMs;
  bucket.hits = bucket.hits.filter((t) => now - t < windowMs);
  if (bucket.hits.length >= limit) {
    buckets.set(key, bucket);
    const oldest = bucket.hits[0];
    return { ok: false, retryAfterMs: windowMs - (now - oldest) };
  }
  bucket.hits.push(now);
  buckets.set(key, bucket);
  if (buckets.size > 10_000) {
    // Crude sweep to avoid unbounded growth. Each bucket must be judged
    // against its own window, not the caller's: a short-window caller would
    // otherwise evict a still-blocked long-window bucket and let that
    // visitor back in early. Only fully expired buckets are removed, so
    // over 10_000 unexpired buckets are kept until their own windows pass
    // rather than released early — correctness over a hard size cap.
    for (const [k, b] of buckets) {
      if (b.hits.every((t) => now - t >= b.windowMs)) buckets.delete(k);
    }
  }
  return { ok: true, retryAfterMs: 0 };
}
