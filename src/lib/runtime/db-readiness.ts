/**
 * Database readiness — for processes that must not consume work before
 * Postgres can answer.
 *
 * Postgres reports `the database system is starting up` (57P03) and
 * `the database system is not yet accepting connections` while it replays WAL
 * after a host restart, and its container healthcheck can read as healthy
 * before queries succeed. The worker used to start its queue consumer and
 * repeatable sweep in that window: every boot that raced recovery burned one
 * sweep occurrence as a permanently failed job (19 of them had accumulated).
 *
 * Sweep work is idempotent, so the correct response to these errors is to wait
 * and retry, never to dead-letter. Errors that will not fix themselves — a bad
 * password, a missing database — still fail immediately, because retrying them
 * only hides the real problem.
 */

/** Prisma, libpq and Node conditions that mean "not ready yet", not "broken". */
const TRANSIENT_DB_CODES = new Set([
  "P1001", // can't reach the database server
  "P1002", // reached the server but it timed out
  "P1017", // server closed the connection
  "P2024", // pool timeout
  "08003", // connection_does_not_exist
  "08006", // connection_failure
  "57P01", // admin shutdown
  "57P02", // crash shutdown
  "57P03", // cannot connect now (starting up)
  "40001", // serialization failure
  "40P01", // deadlock detected
  "ECONNREFUSED",
  "ECONNRESET",
  "ETIMEDOUT",
  "EPIPE",
]);

const TRANSIENT_DB_MESSAGES = [
  "database system is starting up",
  "database system is not yet accepting connections",
  "consistent recovery state has not been yet reached",
  "database system is in recovery mode",
  "terminating connection due to administrator command",
  "the database system is shutting down",
  "server closed the connection unexpectedly",
  "connection refused",
  "connection reset by peer",
  "timeout expired",
  "timed out",
];

function collectParts(err: unknown): { codes: string[]; text: string } {
  const codes: string[] = [];
  const messages: string[] = [];
  const seen = new Set<unknown>();
  let current: unknown = err;
  for (let depth = 0; depth < 4; depth += 1) {
    if (current === null || current === undefined) break;
    if (typeof current === "string") {
      messages.push(current);
      break;
    }
    if (typeof current !== "object" || seen.has(current)) break;
    seen.add(current);
    const record = current as { code?: unknown; message?: unknown; cause?: unknown; meta?: unknown };
    if (typeof record.code === "string") codes.push(record.code);
    if (typeof record.message === "string") messages.push(record.message);
    current = record.cause;
  }
  return { codes, text: messages.join(" | ").toLowerCase() };
}

/** True when the failure is a database that is starting, restarting or briefly unreachable. */
export function isTransientDbError(err: unknown): boolean {
  const { codes, text } = collectParts(err);
  if (codes.some((code) => TRANSIENT_DB_CODES.has(code))) return true;
  return TRANSIENT_DB_MESSAGES.some((message) => text.includes(message));
}

export type WaitForDatabaseOptions = {
  /** Total budget. Defaults to two minutes: a WAL replay on a cold host can take a while. */
  timeoutMs?: number;
  initialDelayMs?: number;
  maxDelayMs?: number;
  /** Injectable for tests; defaults to a `SELECT 1` through the app's Prisma client. */
  probe?: () => Promise<unknown>;
  sleep?: (ms: number) => Promise<void>;
  now?: () => number;
  onWait?: (info: { attempt: number; error: string; nextDelayMs: number }) => void;
};

/** Probe until the database answers, backing off. Non-transient errors throw at once. */
export async function waitForDatabase(options: WaitForDatabaseOptions = {}): Promise<{ attempts: number; waitedMs: number }> {
  const timeoutMs = options.timeoutMs ?? 120_000;
  const maxDelayMs = options.maxDelayMs ?? 5_000;
  const sleep = options.sleep ?? ((ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms)));
  const now = options.now ?? Date.now;
  let delay = options.initialDelayMs ?? 500;
  const probe =
    options.probe ??
    (async () => {
      const { prisma } = await import("@/lib/db");
      await prisma.$queryRaw`SELECT 1`;
    });

  const startedAt = now();
  let attempt = 0;
  for (;;) {
    attempt += 1;
    try {
      await probe();
      return { attempts: attempt, waitedMs: now() - startedAt };
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      if (!isTransientDbError(err) || now() - startedAt + delay > timeoutMs) throw err;
      options.onWait?.({ attempt, error: message, nextDelayMs: delay });
      await sleep(delay);
      delay = Math.min(delay * 2, maxDelayMs);
    }
  }
}

export type WithTransientDbRetryOptions = {
  attempts?: number;
  initialDelayMs?: number;
  maxDelayMs?: number;
  sleep?: (ms: number) => Promise<void>;
  onRetry?: (info: { attempt: number; error: string; nextDelayMs: number }) => void;
  /** Return false to stop retrying for this error even if it looks transient. */
  shouldRetry?: (err: unknown) => boolean;
};

/**
 * Run `fn`, retrying only transient database failures.
 *
 * Used inside a queue job so a database that blips mid-sweep costs a few
 * seconds, not a dead-lettered occurrence.
 */
export async function withTransientDbRetry<T>(
  fn: () => Promise<T>,
  options: WithTransientDbRetryOptions = {},
): Promise<T> {
  const attempts = options.attempts ?? 4;
  const maxDelayMs = options.maxDelayMs ?? 5_000;
  const sleep = options.sleep ?? ((ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms)));
  let delay = options.initialDelayMs ?? 1_000;
  for (let attempt = 1; ; attempt += 1) {
    try {
      return await fn();
    } catch (err) {
      const retryable = options.shouldRetry ? options.shouldRetry(err) : isTransientDbError(err);
      if (!retryable || attempt >= attempts) throw err;
      const message = err instanceof Error ? err.message : String(err);
      options.onRetry?.({ attempt, error: message, nextDelayMs: delay });
      await sleep(delay);
      delay = Math.min(delay * 2, maxDelayMs);
    }
  }
}
