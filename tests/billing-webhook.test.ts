import crypto from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import { checkoutSessionParams, verifyStripeSignature } from "@/lib/billing/stripe";
import { applyStripeEvent, type StripeEventEnvelope, type WebhookDeps, paidPeriodEnd } from "@/lib/billing/webhook";
import { isBlockingStatus, planGrantKey, type SubscriptionRow } from "@/lib/billing/subscriptions";

const SECRET = "whsec_test_secret";

function signed(payload: string, secret = SECRET, timestamp = Math.floor(Date.now() / 1000)): string {
  const signature = crypto.createHmac("sha256", secret).update(`${timestamp}.${payload}`).digest("hex");
  return `t=${timestamp},v1=${signature}`;
}

describe("Stripe signature", () => {
  const payload = JSON.stringify({ id: "evt_1", type: "invoice.paid", data: { object: {} } });

  it("accepts a correctly signed, fresh delivery", () => {
    expect(verifyStripeSignature(payload, signed(payload), SECRET)).toBe(true);
  });

  it("rejects a tampered body, the wrong secret and a missing header", () => {
    expect(verifyStripeSignature(payload + " ", signed(payload), SECRET)).toBe(false);
    expect(verifyStripeSignature(payload, signed(payload, "whsec_other"), SECRET)).toBe(false);
    expect(verifyStripeSignature(payload, null, SECRET)).toBe(false);
    expect(verifyStripeSignature(payload, "v1=deadbeef", SECRET)).toBe(false);
  });

  it("rejects a delivery older than the tolerance", () => {
    const old = Math.floor(Date.now() / 1000) - 3600;
    expect(verifyStripeSignature(payload, signed(payload, SECRET, old), SECRET)).toBe(false);
  });
});

describe("checkout references", () => {
  const base = {
    workspaceId: "ws-1",
    plan: "starter" as const,
    interval: "monthly" as const,
    successUrl: "http://localhost/app/billing",
    cancelUrl: "http://localhost/app/billing",
  };

  it("reuses a known customer instead of asking for an email", () => {
    const params = checkoutSessionParams({ ...base, customerId: "cus_1", customerEmail: "founder@banyan.ai" });
    expect(params.get("customer")).toBe("cus_1");
    expect(params.get("customer_email")).toBeNull();
  });

  it("copies the workspace and plan onto the subscription for invoice events", () => {
    const params = checkoutSessionParams({ ...base, customerEmail: "founder@banyan.ai" });
    expect(params.get("subscription_data[metadata][workspace_id]")).toBe("ws-1");
    expect(params.get("subscription_data[metadata][plan]")).toBe("starter");
    expect(params.get("subscription_data[metadata][interval]")).toBe("monthly");
  });
});

type Fake = {
  deps: WebhookDeps;
  subs: Map<string, SubscriptionRow>;
  granted: Map<string, number>;
  expiries: (Date | null)[];
  events: Set<string>;
  customers: Map<string, string>;
  cancelled: string[];
};

function fakeDeps(initial: SubscriptionRow[] = []): Fake {
  const subs = new Map(initial.map((s) => [s.externalId, s]));
  const granted = new Map<string, number>();
  const expiries: (Date | null)[] = [];
  const events = new Set<string>();
  const customers = new Map<string, string>();
  const cancelled: string[] = [];

  const deps: WebhookDeps = {
    eventAlreadyApplied: async (id) => events.has(id),
    recordEvent: async (id) => {
      events.add(id);
    },
    findSubscription: async (id) => subs.get(id) ?? null,
    findBlockingSubscription: async (workspaceId) => {
      const live = [...subs.values()].find((s) => s.workspaceId === workspaceId && isBlockingStatus(s.status));
      return live ? { externalId: live.externalId, status: live.status } : null;
    },
    saveStripeCustomer: async (workspaceId, customerId) => {
      customers.set(workspaceId, customerId);
    },
    upsertSubscription: async (row) => {
      subs.set(row.externalId, row);
    },
    grantCredits: async (_workspaceId, amount, key, _note, expiresAt) => {
      expiries.push(expiresAt);
      // The real ledger writes once per idempotency key.
      if (!granted.has(key)) granted.set(key, amount);
    },
    cancelSubscription: async (externalId) => {
      cancelled.push(externalId);
      return true;
    },
  };

  return { deps, subs, granted, expiries, events, customers, cancelled };
}

const checkoutEvent = (subscriptionId: string): StripeEventEnvelope => ({
  id: `evt_checkout_${subscriptionId}`,
  type: "checkout.session.completed",
  data: {
    object: {
      id: "cs_test_1",
      client_reference_id: "ws-1",
      subscription: subscriptionId,
      customer: "cus_1",
      metadata: { workspace_id: "ws-1", plan: "starter", interval: "monthly" },
    },
  },
});

const invoiceEvent = (id: string, subscriptionId: string, periodStart = 1_780_000_000): StripeEventEnvelope => ({
  id,
  type: "invoice.paid",
  data: {
    object: {
      subscription: subscriptionId,
      period_end: periodStart + 2_592_000,
      lines: { data: [{ period: { start: periodStart } }] },
      parent: {
        subscription_details: { metadata: { workspace_id: "ws-1", plan: "starter", interval: "monthly" } },
      },
    },
  },
});

describe("applying events", () => {
  it("mirrors a completed checkout as incomplete until an invoice is paid", async () => {
    const f = fakeDeps();
    const result = await applyStripeEvent(checkoutEvent("sub_1"), f.deps);

    expect(result.outcome).toBe("applied");
    expect(f.subs.get("sub_1")).toMatchObject({ workspaceId: "ws-1", plan: "starter", status: "incomplete" });
    expect(f.customers.get("ws-1")).toBe("cus_1");
    expect(f.granted.size).toBe(0);
  });

  it("cancels a second live subscription instead of mirroring it", async () => {
    const existing: SubscriptionRow = {
      externalId: "sub_live",
      workspaceId: "ws-1",
      plan: "pro",
      interval: "monthly",
      status: "active",
      currentPeriodEnd: null,
      cancelAtPeriodEnd: false,
    };
    const f = fakeDeps([existing]);
    const result = await applyStripeEvent(checkoutEvent("sub_dup"), f.deps);

    expect(result.outcome).toBe("duplicate-cancelled");
    expect(f.cancelled).toEqual(["sub_dup"]);
    expect(f.subs.has("sub_dup")).toBe(false);
    expect(f.granted.size).toBe(0);
  });

  it("grants the plan's credits once per paid period, even across retries", async () => {
    const f = fakeDeps();
    await applyStripeEvent(checkoutEvent("sub_1"), f.deps);

    const first = await applyStripeEvent(invoiceEvent("evt_inv_1", "sub_1"), f.deps);
    expect(first.outcome).toBe("applied");
    expect(f.subs.get("sub_1")?.status).toBe("active");
    expect([...f.granted.entries()]).toEqual([[planGrantKey("sub_1", 1_780_000_000), 150]]);

    // Stripe retries the same event: recognised, and nothing runs twice.
    const replay = await applyStripeEvent(invoiceEvent("evt_inv_1", "sub_1"), f.deps);
    expect(replay.outcome).toBe("duplicate");

    // A different event for the same period reuses the same ledger key.
    const secondDelivery = await applyStripeEvent(invoiceEvent("evt_inv_2", "sub_1"), f.deps);
    expect(secondDelivery.outcome).toBe("applied");
    expect(f.granted.size).toBe(1);

    // The next month is a new period, so it grants again.
    await applyStripeEvent(invoiceEvent("evt_inv_3", "sub_1", 1_782_592_000), f.deps);
    expect(f.granted.size).toBe(2);
  });

  it("grants twelve months of credits for an annual invoice, which Stripe sends once a year", async () => {
    const f = fakeDeps();
    const annual = invoiceEvent("evt_inv_annual", "sub_year");
    const object = annual.data.object as Record<string, unknown>;
    object.parent = { subscription_details: { metadata: { workspace_id: "ws-1", plan: "starter", interval: "annual" } } };
    object.period_end = 1_780_000_000 + 31_536_000;

    await applyStripeEvent(annual, f.deps);

    expect(f.subs.get("sub_year")?.interval).toBe("annual");
    expect([...f.granted.entries()]).toEqual([[planGrantKey("sub_year", 1_780_000_000), 150 * 12]]);
  });

  it("reads an annual period from the invoice line when no interval is recorded", async () => {
    const f = fakeDeps();
    const annual = invoiceEvent("evt_inv_annual_2", "sub_year_2");
    const object = annual.data.object as Record<string, unknown>;
    object.parent = { subscription_details: { metadata: { workspace_id: "ws-1", plan: "starter" } } };
    object.lines = { data: [{ period: { start: 1_780_000_000, end: 1_780_000_000 + 31_536_000 } }] };

    await applyStripeEvent(annual, f.deps);

    expect(f.subs.get("sub_year_2")?.interval).toBe("annual");
    expect([...f.granted.values()]).toEqual([150 * 12]);
    expect(f.expiries).toEqual([new Date((1_780_000_000 + 31_536_000) * 1000)]);
  });

  it("lets plan credits lapse when the paid period ends", () => {
    const start = Date.UTC(2027, 0, 31) / 1000;
    const end = Date.UTC(2027, 1, 28) / 1000;
    // Stripe's invoice.period_end is the start of the new period, so it must not be used.
    expect(paidPeriodEnd({ period_end: start, lines: { data: [{ period: { start, end } }] } }, start, "monthly")).toEqual(new Date(end * 1000));
    expect(paidPeriodEnd({ period_end: start }, start, "monthly")).toEqual(new Date("2027-02-28T00:00:00Z"));
    expect(paidPeriodEnd({}, start, "annual")).toEqual(new Date("2028-01-31T00:00:00Z"));
  });

  it("marks a deleted subscription cancelled without granting anything", async () => {
    const f = fakeDeps([
      {
        externalId: "sub_1",
        workspaceId: "ws-1",
        plan: "starter",
        interval: "monthly",
        status: "active",
        currentPeriodEnd: null,
        cancelAtPeriodEnd: false,
      },
    ]);
    const result = await applyStripeEvent(
      {
        id: "evt_del_1",
        type: "customer.subscription.deleted",
        data: { object: { id: "sub_1", status: "canceled" } },
      },
      f.deps,
    );

    expect(result.outcome).toBe("applied");
    expect(f.subs.get("sub_1")?.status).toBe("canceled");
    expect(f.granted.size).toBe(0);
  });

  it("ignores an event it cannot tie to a workspace, and records it", async () => {
    const f = fakeDeps();
    const result = await applyStripeEvent(
      { id: "evt_unknown", type: "customer.subscription.updated", data: { object: { id: "sub_unknown", status: "active" } } },
      f.deps,
    );
    expect(result.outcome).toBe("ignored");
    expect(f.events.has("evt_unknown")).toBe(true);
  });
});
