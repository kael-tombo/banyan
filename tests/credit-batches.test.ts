import { describe, expect, it } from "vitest";
import { draw, giveBack, inSpendingOrder, monthOf, parseDraws, type Batch } from "@/lib/credits/batches";

const b = (id: string, remaining: number, expires: string | null, created = "2026-12-01"): Batch => ({ id, remaining, expiresAt: expires ? new Date(expires) : null, createdAt: new Date(created) });

describe("credit batches (US-061)", () => {
  const batches = [b("forever", 50, null), b("jan", 10, "2027-01-31"), b("dec", 3, "2026-12-31"), b("jan-old", 5, "2027-01-31", "2026-11-01")];

  it("spends what expires soonest first, and credits without an expiry last", () => {
    expect(inSpendingOrder(batches).map((x) => x.id)).toEqual(["dec", "jan-old", "jan", "forever"]);
    expect(draw(batches, 10)).toEqual([{ batchId: "dec", amount: 3 }, { batchId: "jan-old", amount: 5 }, { batchId: "jan", amount: 2 }]);
  });

  it("refuses more than the batches hold", () => {
    expect(draw(batches, 68)).not.toBeNull();
    expect(draw(batches, 69)).toBeNull();
  });

  it("returns an unused hold to the longest-lasting batch it came from", () => {
    const draws = [{ batchId: "dec", amount: 3 }, { batchId: "jan", amount: 4 }];
    expect(giveBack(draws, 5)).toEqual([{ batchId: "jan", amount: 4 }, { batchId: "dec", amount: 1 }]);
    expect(giveBack(draws, 0)).toEqual([]);
  });

  it("reads stored draws defensively", () => {
    expect(parseDraws('[{"batchId":"a","amount":2}]')).toEqual([{ batchId: "a", amount: 2 }]);
    expect(parseDraws(null)).toEqual([]);
    expect(parseDraws('[{"amount":2},null,{"batchId":"a","amount":-1}]')).toEqual([]);
    expect(parseDraws("nope")).toEqual([]);
  });

  it("ends the month at the first of the next, across a year", () => {
    expect(monthOf(new Date("2026-12-31T23:59:59Z"))).toEqual({ key: "2026-12", endsAt: new Date("2027-01-01T00:00:00Z") });
  });
});
