import { describe, it, expect } from "vitest";
import {
  isTransientDbError,
  waitForDatabase,
  withTransientDbRetry,
} from "@/lib/runtime/db-readiness";

/**
 * The worker must survive a Postgres that is still recovering. These tests pin
 * the two halves of that behaviour: which errors mean "not ready yet", and that
 * waiting/retrying happens without real timers.
 */

const startingUp = () =>
  new Error(
    'Invalid `prisma.publication.findMany()` invocation:\n\nError querying the database: FATAL: the database system is starting up',
  );

describe("isTransientDbError", () => {
  it("recognises a database that is still starting up", () => {
    expect(isTransientDbError(startingUp())).toBe(true);
    expect(
      isTransientDbError(
        new Error("FATAL: the database system is not yet accepting connections\nDETAIL: Consistent recovery state has not been yet reached."),
      ),
    ).toBe(true);
  });

  it("recognises Prisma and libpq codes, including through a cause chain", () => {
    expect(isTransientDbError(Object.assign(new Error("Can't reach database server"), { code: "P1001" }))).toBe(true);
    expect(isTransientDbError(Object.assign(new Error("terminating connection"), { code: "57P01" }))).toBe(true);
    expect(isTransientDbError(new Error("wrapped", { cause: { code: "ECONNREFUSED" } }))).toBe(true);
  });

  it("does not retry errors that will not fix themselves", () => {
    expect(isTransientDbError(new Error("Unique constraint failed on the fields: (`email`)"))).toBe(false);
    expect(isTransientDbError(Object.assign(new Error("password authentication failed"), { code: "28P01" }))).toBe(false);
    expect(isTransientDbError(Object.assign(new Error("The table `public.User` does not exist"), { code: "P2021" }))).toBe(false);
    expect(isTransientDbError(undefined)).toBe(false);
    expect(isTransientDbError("random string")).toBe(false);
  });
});

describe("waitForDatabase", () => {
  it("waits through a starting database and reports how long it took", async () => {
    const waits: number[] = [];
    let clock = 0;
    let calls = 0;
    const result = await waitForDatabase({
      probe: async () => {
        calls += 1;
        if (calls < 3) throw startingUp();
      },
      sleep: async (ms) => {
        waits.push(ms);
        clock += ms;
      },
      now: () => clock,
      initialDelayMs: 500,
      maxDelayMs: 2_000,
    });
    expect(calls).toBe(3);
    expect(result.attempts).toBe(3);
    expect(waits).toEqual([500, 1_000]);
    expect(result.waitedMs).toBe(1_500);
  });

  it("fails immediately on an error retrying cannot fix", async () => {
    let calls = 0;
    await expect(
      waitForDatabase({
        probe: async () => {
          calls += 1;
          throw new Error("password authentication failed for user \"banyan\"");
        },
        sleep: async () => {},
      }),
    ).rejects.toThrow(/password authentication failed/);
    expect(calls).toBe(1);
  });

  it("gives up once the budget is spent instead of waiting forever", async () => {
    let clock = 0;
    await expect(
      waitForDatabase({
        probe: async () => {
          throw startingUp();
        },
        sleep: async (ms) => {
          clock += ms;
        },
        now: () => clock,
        initialDelayMs: 1_000,
        maxDelayMs: 1_000,
        timeoutMs: 3_000,
      }),
    ).rejects.toThrow(/starting up/);
  });
});

describe("withTransientDbRetry", () => {
  it("retries a transient failure and returns the successful result", async () => {
    let calls = 0;
    const result = await withTransientDbRetry(
      async () => {
        calls += 1;
        if (calls === 1) throw startingUp();
        return { attempted: 2 };
      },
      { sleep: async () => {}, initialDelayMs: 1 },
    );
    expect(result).toEqual({ attempted: 2 });
    expect(calls).toBe(2);
  });

  it("rethrows a non-transient failure without retrying", async () => {
    let calls = 0;
    await expect(
      withTransientDbRetry(
        async () => {
          calls += 1;
          throw new Error("Unique constraint failed");
        },
        { sleep: async () => {} },
      ),
    ).rejects.toThrow(/Unique constraint/);
    expect(calls).toBe(1);
  });

  it("stops after the attempt budget and rethrows the last error", async () => {
    let calls = 0;
    await expect(
      withTransientDbRetry(
        async () => {
          calls += 1;
          throw startingUp();
        },
        { attempts: 3, sleep: async () => {} },
      ),
    ).rejects.toThrow(/starting up/);
    expect(calls).toBe(3);
  });
});
