/**
 * US-062 acceptance against a real Postgres: with 10 credits available, two
 * concurrent 8-credit reservations — exactly one succeeds, and the cached
 * balance equals the ledger afterwards. Also checks a retried reservation is
 * charged once (US-056).
 *
 *   npx tsx --env-file=.env scripts/credits-concurrency.ts
 *
 * Creates a throwaway workspace and deletes it at the end.
 */
import { prisma } from "@/lib/db";
import { fold } from "@/lib/credits/ledger";
import { getBalance, reserveCredits, refundCredits, finalizeReservation, InsufficientCreditsError, grantCredits, expireDueCredits, creditHoldings, releaseStaleReservations, BudgetExceededError, creditsUsedBy } from "@/lib/credits/service";
import { draftHoldKey, goalDraftPrefix, settleDraftCredit, WORKFLOW_DRAFT_CREDITS } from "@/lib/credits/draft-charge";

async function main() {
  const ws = await prisma.workspace.create({ data: { organization: { create: { name: "credits-concurrency", slug: `credits-concurrency-${Date.now()}` } }, name: "credits-concurrency", slug: `cc-${Date.now()}` } });
  let failures = 0;
  const check = (ok: boolean, label: string) => {
    console.log(`${ok ? "PASS" : "FAIL"}: ${label}`);
    if (!ok) failures++;
  };
  try {
    // Starter grant is 50; spend it down to exactly 10 available.
    await getBalance(ws.id);
    await reserveCredits(ws.id, 40, "setup");
    await finalizeReservation(ws.id, "setup", 40);
    check((await getBalance(ws.id)).available === 10, "10 credits available before the race");

    const results = await Promise.allSettled([reserveCredits(ws.id, 8, "race-a"), reserveCredits(ws.id, 8, "race-b")]);
    const won = results.filter((r) => r.status === "fulfilled").length;
    const lostShort = results.filter((r) => r.status === "rejected" && r.reason instanceof InsufficientCreditsError).length;
    check(won === 1 && lostShort === 1, "two concurrent 8-credit reservations: exactly one succeeds");

    const again = await reserveCredits(ws.id, 8, results[0].status === "fulfilled" ? "race-a" : "race-b");
    check(again.reused === true, "retrying the winning reservation reuses it instead of charging again");

    const entries = await prisma.creditEntry.findMany({ where: { workspaceId: ws.id }, select: { kind: true, amount: true } });
    const ledger = fold(entries);
    const cached = await getBalance(ws.id);
    check(ledger.available === cached.available && ledger.reserved === cached.reserved, `cached balance equals the ledger (${cached.available} available, ${cached.reserved} held)`);
    check(cached.available === 2 && cached.reserved === 8, "2 available and 8 held after the race");

    // Blocker 09: a hold left by a crashed run comes back; a fresh hold is left alone.
    const fresh = await releaseStaleReservations();
    check((await getBalance(ws.id)).reserved === 8, `a fresh hold is not released (${fresh.released} stale)`);
    await prisma.creditEntry.updateMany({ where: { workspaceId: ws.id, kind: "reserve", reservationKey: { in: ["race-a", "race-b"] } }, data: { createdAt: new Date(Date.now() - 2 * 3600_000) } });
    await releaseStaleReservations();
    const recovered = await getBalance(ws.id);
    check(recovered.available === 10 && recovered.reserved === 0, `a hold left by a crashed run is returned in full (${recovered.available} available, ${recovered.reserved} held)`);
    await releaseStaleReservations();
    check((await getBalance(ws.id)).available === 10, "releasing again changes nothing");

    // R4: a goal's drafts share its credit budget. Three drafts race under a 2-credit budget with
    // credits to spare: exactly two holds succeed and the third is refused for the budget.
    const goalA = { keyPrefix: goalDraftPrefix("goal-a"), limit: 2 };
    const raced = await Promise.allSettled(["t1", "t2", "t3"].map((t) => reserveCredits(ws.id, WORKFLOW_DRAFT_CREDITS, draftHoldKey("goal-a", t, 1), { budget: goalA })));
    const held = raced.filter((r) => r.status === "fulfilled").length;
    const overBudget = raced.filter((r) => r.status === "rejected" && r.reason instanceof BudgetExceededError).length;
    check(held === 2 && overBudget === 1, `three drafts under a 2-credit budget: two held, one refused (${held} held, ${overBudget} refused)`);
    check((await creditsUsedBy(ws.id, goalA.keyPrefix)) === 2, "the budget shows 2 credits used");

    // A template draft returns its hold, which frees room in the budget; a spent one keeps it.
    const winners = ["t1", "t2", "t3"].filter((_, i) => raced[i].status === "fulfilled");
    await settleDraftCredit(ws.id, draftHoldKey("goal-a", winners[0], 1), false);
    await settleDraftCredit(ws.id, draftHoldKey("goal-a", winners[1], 1), true);
    check((await creditsUsedBy(ws.id, goalA.keyPrefix)) === 1, "a returned hold no longer counts against the budget");
    const retried = await reserveCredits(ws.id, 1, draftHoldKey("goal-a", "t4", 1), { budget: goalA }).then(() => true, () => false);
    check(retried, "the freed credit lets the next draft through");

    // Another goal's drafts are not counted against this budget.
    const other = await reserveCredits(ws.id, 1, draftHoldKey("goal-b", "t1", 1), { budget: { keyPrefix: goalDraftPrefix("goal-b"), limit: 1 } }).then(() => true, () => false);
    check(other, "one goal's spending does not count against another goal's budget");
    // US-065: a refund's audit event links the campaign and the ledger entry; a retry writes neither again.
    const campaign = await prisma.campaign.create({ data: { workspaceId: ws.id, name: "Refunded", objective: "o", targetAudience: "t", keyMessage: "k", cta: "c", successMetric: "s" } });
    for (let i = 0; i < 2; i++) await refundCredits(ws.id, 2, "refund-1", { campaignId: campaign.id, note: "Provider failure" });
    const refund = await prisma.creditEntry.findFirstOrThrow({ where: { workspaceId: ws.id, kind: "refund" } });
    const events = await prisma.activityEvent.findMany({ where: { workspaceId: ws.id, type: "credit" } });
    const refundEvents = events.filter((e) => e.meta.includes(refund.id));
    check(refundEvents.length === 1 && JSON.parse(refundEvents[0].meta).campaignId === campaign.id, "a refund has one audit event, linking its campaign and ledger entry");
    check(events.length === (await prisma.creditEntry.count({ where: { workspaceId: ws.id } })), "every ledger entry has exactly one audit event");

    const after = await getBalance(ws.id);
    const ledgerAfter = fold(await prisma.creditEntry.findMany({ where: { workspaceId: ws.id }, select: { kind: true, amount: true } }));
    check(ledgerAfter.available === after.available && ledgerAfter.reserved === after.reserved, "the balance still equals the ledger after budgeted holds");
    // US-061: credits come in batches. Soonest expiry is spent first; a lapsed batch is written off once.
    const day = 86_400_000;
    const batchSum = async () => (await creditHoldings(ws.id)).reduce((s, b) => s + b.remaining, 0);
    check((await batchSum()) === after.available, "the batches add up to the balance after everything above");
    await grantCredits(ws.id, 5, "later", "Later", new Date(Date.now() + 30 * day));
    await grantCredits(ws.id, 5, "sooner", "Sooner", new Date(Date.now() + day));
    await grantCredits(ws.id, 5, "sooner", "Sooner", new Date(Date.now() + day));
    check((await batchSum()) === after.available + 10, "repeating a grant adds no second batch");
    await reserveCredits(ws.id, 2, "from-sooner");
    await finalizeReservation(ws.id, "from-sooner", 1); // one spent, one returned to the batch it came from
    const order = await creditHoldings(ws.id);
    check(order[0].note === "Sooner" && order[0].remaining === 4 && order[1].note === "Later" && order[1].remaining === 5, "credits that expire soonest are spent first, and an unused hold goes back to its batch");

    await reserveCredits(ws.id, 1, "held-over-expiry"); // 3 left in the batch, 1 on hold
    const lapse = (note: string) => prisma.creditBatch.updateMany({ where: { workspaceId: ws.id, note }, data: { expiresAt: new Date(Date.now() - 1000) } });
    await lapse("Sooner");
    const beforeExpiry = (await prisma.creditAccount.findUniqueOrThrow({ where: { workspaceId: ws.id } })).available;
    await Promise.all([expireDueCredits(), expireDueCredits(), getBalance(ws.id)]);
    await expireDueCredits();
    const expired = await prisma.creditEntry.findMany({ where: { workspaceId: ws.id, kind: "expire" } });
    check(expired.length === 1 && expired[0].amount === 3, `a batch expiring with 3 credits left writes one expire entry of 3, however often the job runs (${expired.map((e) => e.amount).join(", ")})`);
    check((await getBalance(ws.id)).available === beforeExpiry - 3, "the balance drops by what expired");
    await finalizeReservation(ws.id, "held-over-expiry", 0);
    await expireDueCredits();
    const late = await prisma.creditEntry.findMany({ where: { workspaceId: ws.id, kind: "expire" }, orderBy: { createdAt: "asc" } });
    check(late.length === 2 && late[1].amount === 1, "a credit on hold when its batch lapsed lapses once the hold returns");

    // A race for the last credits across batches with an expiry: never more spent than there is.
    const left = (await getBalance(ws.id)).available;
    const rush = await Promise.allSettled(Array.from({ length: 4 }, (_, i) => reserveCredits(ws.id, left - 1, `rush-${i}`)));
    check(rush.filter((r) => r.status === "fulfilled").length === 1 && (await batchSum()) === 1, "concurrent reservations across batches: one wins and the batches still add up");

    // The free allowance: once a month, from the month after the starter credits, not beside a paid plan.
    const month = new Date().toISOString().slice(0, 7);
    const monthly = () => prisma.creditEntry.findMany({ where: { workspaceId: ws.id, idempotencyKey: `monthly-grant:${month}` } });
    check((await monthly()).length === 0, "no monthly credits in the month of the starter credits");
    await prisma.creditEntry.updateMany({ where: { workspaceId: ws.id, idempotencyKey: "starter-grant" }, data: { createdAt: new Date(Date.now() - 40 * day) } });
    const sub = await prisma.billingSubscription.create({ data: { workspaceId: ws.id, externalId: `sub-${ws.id}`, plan: "starter", interval: "monthly", status: "active" } });
    await getBalance(ws.id);
    check((await monthly()).length === 0, "a paid plan replaces the free allowance");
    await prisma.billingSubscription.delete({ where: { id: sub.id } });
    await Promise.all([getBalance(ws.id), getBalance(ws.id), getBalance(ws.id)]);
    const granted = await monthly();
    const free = (await creditHoldings(ws.id)).find((b) => b.note === "Monthly free credits");
    check(granted.length === 1 && granted[0].amount === 25 && free?.expiresAt?.getUTCDate() === 1 && free.expiresAt > new Date(), "the month's 25 free credits are granted once and lapse at the end of the month");

    const end = await getBalance(ws.id);
    const endLedger = fold(await prisma.creditEntry.findMany({ where: { workspaceId: ws.id }, select: { kind: true, amount: true } }));
    check(endLedger.available === end.available && endLedger.reserved === end.reserved && (await batchSum()) === end.available, "ledger, balance and batches agree at the end");
    // TD-17: a workspace with model usage must still be deletable; the finally below proves it.
    await prisma.modelCall.create({ data: { workspaceId: ws.id, purpose: "content_draft", provider: "check", model: "check" } });
  } finally {
    await prisma.organization.delete({ where: { id: ws.organizationId } }); // cascades to the product, and its model usage
    check((await prisma.modelCall.count({ where: { workspaceId: ws.id } })) === 0, "deleting a workspace removes its model usage instead of failing (TD-17)");
    await prisma.$disconnect();
  }
  console.log(failures === 0 ? "ALL CREDIT CHECKS PASSED" : `${failures} CREDIT CHECK(S) FAILED`);
  process.exit(failures === 0 ? 0 : 1);
}

void main();
