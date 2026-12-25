import { afterEach, describe, it, expect, vi } from "vitest";
import { rateLimit } from "@/lib/ratelimit";

describe("rateLimit", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("allows up to the limit then blocks with a retry hint", () => {
    const key = `test-${Math.random()}`;
    expect(rateLimit(key, 2, 1000).ok).toBe(true);
    expect(rateLimit(key, 2, 1000).ok).toBe(true);
    const blocked = rateLimit(key, 2, 1000);
    expect(blocked.ok).toBe(false);
    expect(blocked.retryAfterMs).toBeGreaterThan(0);
  });

  it("keeps a long-window block during heavy short-window traffic until its own window ends", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-01T00:00:00.000Z"));

    const run = Math.random().toString(36).slice(2);
    const longWindowMs = 3_600_000; // 1 hour
    const shortWindowMs = 60_000; // 1 minute
    const victim = `victim-${run}`;

    // Block the victim under a long window.
    expect(rateLimit(victim, 2, longWindowMs).ok).toBe(true);
    expect(rateLimit(victim, 2, longWindowMs).ok).toBe(true);
    expect(rateLimit(victim, 2, longWindowMs).ok).toBe(false);

    // Move past the short window but stay well inside the victim's window.
    vi.advanceTimersByTime(shortWindowMs + 1_000);

    // Heavy traffic from many other visitors on the short window. This pushes
    // the in-process bucket count past the cleanup threshold, which runs a
    // sweep on allowed requests.
    for (let i = 0; i < 10_000; i++) {
      expect(rateLimit(`other-${run}-${i}`, 30, shortWindowMs).ok).toBe(true);
    }

    // The victim must still be blocked: their own window has not ended.
    const stillBlocked = rateLimit(victim, 2, longWindowMs);
    expect(stillBlocked.ok).toBe(false);
    expect(stillBlocked.retryAfterMs).toBeGreaterThan(0);

    // Once the victim's own window ends, they are allowed again.
    vi.advanceTimersByTime(longWindowMs);
    expect(rateLimit(victim, 2, longWindowMs).ok).toBe(true);
  });

  it("tracks buckets independently by key", () => {
    const a = `a-${Math.random()}`;
    const b = `b-${Math.random()}`;
    expect(rateLimit(a, 1, 1000).ok).toBe(true);
    expect(rateLimit(a, 1, 1000).ok).toBe(false);
    expect(rateLimit(b, 1, 1000).ok).toBe(true);
  });
});
