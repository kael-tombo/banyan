import type Redis from "ioredis";

/**
 * Sliding-window rate limiter (US-007).
 *
 * With REDIS_URL the window lives in Redis, so limits are shared by every web
 * replica and survive restarts — brute-force protection holds when Banyan
 * scales. The check-and-record is one Lua script, so concurrent requests can
 * never both take the last slot.
 *
 * Without REDIS_URL, or if Redis errors, the per-process limiter below is
 * used. Requests are never unlimited: a Redis outage degrades protection to
 * per-process, it does not remove it (and does not lock everyone out).
 */

export type RateResult = { ok: boolean; retryAfterMs: number };

// ───────────── In-process limiter (fallback and tests) ─────────────
type Bucket = { hits: number[] };
const buckets = new Map<string, Bucket>();

export function rateLimitMemory(key: string, limit: number, windowMs: number, now: number = Date.now()): RateResult {
  const bucket = buckets.get(key) ?? { hits: [] };
  bucket.hits = bucket.hits.filter((t) => now - t < windowMs);
  if (bucket.hits.length >= limit) {
    buckets.set(key, bucket);
    return { ok: false, retryAfterMs: windowMs - (now - bucket.hits[0]) };
  }
  bucket.hits.push(now);
  buckets.set(key, bucket);
  if (buckets.size > 10_000) {
    for (const [k, b] of buckets) if (b.hits.every((t) => now - t >= windowMs)) buckets.delete(k);
  }
  return { ok: true, retryAfterMs: 0 };
}

// ───────────── Redis limiter ─────────────
/**
 * KEYS[1] window key · ARGV: now, windowMs, limit, member
 * Returns {allowed (1|0), retryAfterMs}.
 */
const SLIDING_WINDOW_LUA = `
local key = KEYS[1]
local now = tonumber(ARGV[1])
local window = tonumber(ARGV[2])
local limit = tonumber(ARGV[3])
redis.call('ZREMRANGEBYSCORE', key, 0, now - window)
local count = redis.call('ZCARD', key)
if count >= limit then
  local oldest = redis.call('ZRANGE', key, 0, 0, 'WITHSCORES')
  local retry = window
  if oldest[2] then retry = window - (now - tonumber(oldest[2])) end
  return {0, retry}
end
redis.call('ZADD', key, now, ARGV[4])
redis.call('PEXPIRE', key, window)
return {1, 0}
`;

let clientPromise: Promise<Redis> | null = null;
/** While the connection is being (re)established, use the in-process limiter. */
let redisUnavailableUntil = 0;
const CONNECT_WAIT_MS = 1_500;
/** After a slow-but-live connect, try the shared window again almost at once. */
const RETRY_SOON_MS = 250;
/** After a real failure, stay on the per-process limiter for a moment. */
const DEGRADED_FOR_MS = 5_000;

async function redisClient(): Promise<Redis> {
  if (!clientPromise) {
    clientPromise = (async () => {
      const { default: IORedis } = await import("ioredis");
      const { redisConnectionOptions } = await import("@/lib/queue/redis");
      // Fail fast: a slow or absent Redis must not hold a request hostage.
      const client = new IORedis({
        ...redisConnectionOptions(),
        maxRetriesPerRequest: 1,
        // A process that just booted has not finished connecting yet. Without
        // the offline queue every request in that window threw "Stream isn't
        // writeable" and silently fell back to per-process limits, which is
        // exactly the shared-limit guarantee this limiter exists to keep.
        // Commands now wait for the connection below, bounded by CONNECT_WAIT_MS.
        enableOfflineQueue: true,
        lazyConnect: true,
        commandTimeout: 500,
        // Container DNS and TCP can be slow for a second or two at start; a 1 s
        // connect timeout turned that into a spurious "unavailable" at boot.
        connectTimeout: 3_000,
      });
      // ioredis re-emits 'error' on every failed reconnect; without a listener
      // Node would throw an unhandled 'error' event.
      client.on("error", () => {
        redisUnavailableUntil = Date.now() + DEGRADED_FOR_MS;
      });
      client.on("ready", () => {
        redisUnavailableUntil = 0;
      });
      return client;
    })();
  }
  return clientPromise;
}

function waitForReady(redis: Redis, timeoutMs: number): Promise<void> {
  if (redis.status === "ready") return Promise.resolve();
  return new Promise<void>((resolve, reject) => {
    const cleanup = () => {
      clearTimeout(timer);
      redis.off("ready", onReady);
      redis.off("error", onError);
    };
    const onReady = () => {
      cleanup();
      resolve();
    };
    const onError = (err: Error) => {
      cleanup();
      reject(err);
    };
    const timer = setTimeout(() => {
      cleanup();
      reject(new Error(`Redis did not connect within ${timeoutMs} ms`));
    }, timeoutMs);
    redis.once("ready", onReady);
    redis.once("error", onError);
  });
}

async function ensureConnected(redis: Redis): Promise<void> {
  if (redis.status === "ready") return;
  const ready = waitForReady(redis, CONNECT_WAIT_MS);
  // lazyConnect opens the connection on the first command; start it here so the
  // wait above has something to wait for.
  if (redis.status === "wait" || redis.status === "end") void redis.connect().catch(() => {});
  await ready;
}

let warnedAt = 0;

export async function rateLimit(key: string, limit: number, windowMs: number): Promise<RateResult> {
  if (!process.env.REDIS_URL) return rateLimitMemory(key, limit, windowMs);
  // A known outage must not add CONNECT_WAIT_MS to every auth request.
  if (Date.now() < redisUnavailableUntil) return rateLimitMemory(key, limit, windowMs);
  try {
    const redis = await redisClient();
    await ensureConnected(redis);
    const now = Date.now();
    const member = `${now}-${Math.random().toString(36).slice(2, 10)}`;
    const [allowed, retry] = (await redis.eval(SLIDING_WINDOW_LUA, 1, `ratelimit:${key}`, now, windowMs, limit, member)) as [number, number];
    return allowed === 1 ? { ok: true, retryAfterMs: 0 } : { ok: false, retryAfterMs: Math.max(1, Number(retry)) };
  } catch (err) {
    const stillConnecting = (err as Error).message.includes("did not connect within");
    // A connection that is still being established is not an outage: back off
    // just long enough for the next request to find it ready, and stay quiet.
    // A real failure gets a longer degraded window and one warning a minute.
    redisUnavailableUntil = Date.now() + (stillConnecting ? RETRY_SOON_MS : DEGRADED_FOR_MS);
    if (!stillConnecting && Date.now() - warnedAt > 60_000) {
      warnedAt = Date.now();
      console.warn(`[ratelimit] Redis unavailable, using the per-process limiter: ${(err as Error).message}`);
    }
    return rateLimitMemory(key, limit, windowMs);
  }
}
