/**
 * Credit batches — US-061. Pure and unit-tested.
 *
 * Every grant is a batch with its own expiry, or none. Credits are taken from
 * the batch that expires soonest, so nothing lapses while later credits are
 * spent. What the batches hold always adds up to the available balance.
 */

export type Batch = { id: string; remaining: number; expiresAt: Date | null; createdAt: Date };
export type Draw = { batchId: string; amount: number };

/** Soonest expiry first; credits without one last; then oldest first. */
export function inSpendingOrder<T extends Batch>(batches: T[]): T[] {
  const at = (b: Batch) => b.expiresAt?.getTime() ?? Infinity;
  return [...batches].sort((a, b) => (at(a) === at(b) ? a.createdAt.getTime() - b.createdAt.getTime() : at(a) < at(b) ? -1 : 1));
}

/** Where `amount` credits come from, or null when the batches do not hold that many. */
export function draw(batches: Batch[], amount: number): Draw[] | null {
  const draws: Draw[] = [];
  let left = amount;
  for (const b of inSpendingOrder(batches)) {
    if (left <= 0) break;
    const take = Math.min(b.remaining, left);
    if (take > 0) draws.push({ batchId: b.id, amount: take });
    left -= take;
  }
  return left > 0 ? null : draws;
}

/** Return the unused part of a hold. What was spent is taken to be what expired soonest, so the longest-lasting credits come back. */
export function giveBack(draws: Draw[], amount: number): Draw[] {
  const back: Draw[] = [];
  let left = amount;
  for (const d of [...draws].reverse()) {
    if (left <= 0) break;
    const take = Math.min(d.amount, left);
    back.push({ batchId: d.batchId, amount: take });
    left -= take;
  }
  return back;
}

export function parseDraws(raw: string | null | undefined): Draw[] {
  try {
    const v: unknown = JSON.parse(raw || "[]");
    return Array.isArray(v) ? v.filter((d): d is Draw => typeof d?.batchId === "string" && Number.isInteger(d?.amount) && d.amount > 0) : [];
  } catch {
    return [];
  }
}

/** The calendar month (UTC) the free allowance covers, and when it ends. */
export function monthOf(now: Date): { key: string; endsAt: Date } {
  return { key: now.toISOString().slice(0, 7), endsAt: new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1)) };
}
