import { describe, it, expect, vi } from "vitest";
import {
  STRIPE_NOT_CONFIGURED,
  checkoutSessionParams,
  createCheckoutSession,
  stripeConfigured,
  verifyCheckoutSession,
} from "@/lib/billing/stripe";

/**
 * Stripe Checkout buys the plan the workspace already saved. These tests pin
 * the two things that would be dishonest to get wrong: the amount sent to
 * Stripe, and the refusal to treat an unverifiable return as payment.
 */
const base = {
  workspaceId: "ws-1",
  successUrl: "http://localhost:3100/app/billing?checkout=complete&session_id={CHECKOUT_SESSION_ID}",
  cancelUrl: "http://localhost:3100/app/billing?checkout=cancelled",
  customerEmail: "founder@banyan.ai",
};

describe("checkout session params", () => {
  it("charges the monthly price outright, as a monthly subscription", () => {
    const p = checkoutSessionParams({ ...base, plan: "starter", interval: "monthly" });
    expect(p.get("mode")).toBe("subscription");
    expect(p.get("line_items[0][price_data][unit_amount]")).toBe("2900");
    expect(p.get("line_items[0][price_data][recurring][interval]")).toBe("month");
    expect(p.get("line_items[0][quantity]")).toBe("1");
    expect(p.get("line_items[0][price_data][currency]")).toBe("usd");
    expect(p.get("line_items[0][price_data][product_data][name]")).toBe("Banyan Starter");
  });

  it("charges ten months for an annual subscription, matching the price book", () => {
    const p = checkoutSessionParams({ ...base, plan: "pro", interval: "annual" });
    expect(p.get("line_items[0][price_data][unit_amount]")).toBe("79000"); // $790 = 10 × $79
    expect(p.get("line_items[0][price_data][recurring][interval]")).toBe("year");
  });

  it("carries the workspace, the plan and the interval for reconciliation", () => {
    const p = checkoutSessionParams({ ...base, plan: "pro", interval: "annual" });
    expect(p.get("client_reference_id")).toBe("ws-1");
    expect(p.get("metadata[workspace_id]")).toBe("ws-1");
    expect(p.get("metadata[plan]")).toBe("pro");
    expect(p.get("metadata[interval]")).toBe("annual");
    expect(p.get("success_url")).toContain("{CHECKOUT_SESSION_ID}");
    expect(p.get("cancel_url")).toContain("checkout=cancelled");
    expect(p.get("customer_email")).toBe("founder@banyan.ai");
  });
});

describe("creating a session", () => {
  it("refuses to pretend when no Stripe key is configured", async () => {
    const fetchImpl = vi.fn();
    const result = await createCheckoutSession(
      { ...base, plan: "starter", interval: "monthly" },
      { secret: "", fetchImpl: fetchImpl as unknown as typeof fetch },
    );
    expect(result).toEqual({ ok: false, status: 503, message: STRIPE_NOT_CONFIGURED });
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("never sells the contract-only plan through self-serve checkout", async () => {
    const fetchImpl = vi.fn();
    const result = await createCheckoutSession(
      { ...base, plan: "agency", interval: "annual" },
      { secret: "sk_test_x", fetchImpl: fetchImpl as unknown as typeof fetch },
    );
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.status).toBe(409);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("posts the form body to Stripe and returns its hosted URL", async () => {
    const fetchImpl = vi.fn(async () => new Response(JSON.stringify({ url: "https://checkout.stripe.com/c/pay/cs_test_1" }), { status: 200 }));
    const result = await createCheckoutSession(
      { ...base, plan: "starter", interval: "annual" },
      { secret: "sk_test_x", fetchImpl: fetchImpl as unknown as typeof fetch },
    );
    expect(result).toEqual({ ok: true, url: "https://checkout.stripe.com/c/pay/cs_test_1" });
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api.stripe.com/v1/checkout/sessions");
    expect(init.method).toBe("POST");
    expect((init.headers as Record<string, string>).authorization).toBe("Bearer sk_test_x");
    const body = new URLSearchParams(String(init.body));
    expect(body.get("line_items[0][price_data][unit_amount]")).toBe("29000");
  });

  it("reports a Stripe failure without claiming a charge", async () => {
    const fetchImpl = vi.fn(async () => new Response(JSON.stringify({ error: { message: "bad key" } }), { status: 401 }));
    const result = await createCheckoutSession(
      { ...base, plan: "pro", interval: "monthly" },
      { secret: "sk_test_x", fetchImpl: fetchImpl as unknown as typeof fetch },
    );
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.status).toBe(502);
  });

  it("turns an unreachable Stripe into a clear failure", async () => {
    const fetchImpl = vi.fn(async () => {
      throw new Error("fetch failed");
    });
    const result = await createCheckoutSession(
      { ...base, plan: "pro", interval: "monthly" },
      { secret: "sk_test_x", fetchImpl: fetchImpl as unknown as typeof fetch },
    );
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.message).toMatch(/could not be reached/i);
  });
});

describe("verifying the return trip", () => {
  const respond = (body: unknown, status = 200) => vi.fn(async () => new Response(JSON.stringify(body), { status }));

  it("treats an unverifiable session as unknown", async () => {
    expect(await verifyCheckoutSession("not-a-session", { secret: "sk_test_x", fetchImpl: respond({}) as unknown as typeof fetch })).toBeNull();
    expect(await verifyCheckoutSession("cs_test_1", { secret: "" })).toBeNull();
  });

  it("refuses a session that belongs to another workspace", async () => {
    const fetchImpl = respond({
      status: "complete",
      payment_status: "paid",
      client_reference_id: "ws-other",
      metadata: { plan: "pro", interval: "monthly" },
    });
    expect(
      await verifyCheckoutSession("cs_test_1", { secret: "sk_test_x", workspaceId: "ws-1", fetchImpl: fetchImpl as unknown as typeof fetch }),
    ).toBeNull();
  });

  it("reports paid only when Stripe says the money was collected", async () => {
    const fetchImpl = respond({
      status: "complete",
      payment_status: "paid",
      client_reference_id: "ws-1",
      customer_details: { email: "founder@banyan.ai" },
      metadata: { plan: "starter", interval: "annual" },
    });
    const status = await verifyCheckoutSession("cs_test_1", {
      secret: "sk_test_x",
      workspaceId: "ws-1",
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });
    expect(status).toMatchObject({ complete: true, paid: true, plan: "starter", interval: "annual", email: "founder@banyan.ai" });
  });

  it("does not call a completed free checkout paid", async () => {
    const fetchImpl = respond({ status: "complete", payment_status: "no_payment_required", client_reference_id: "ws-1" });
    const status = await verifyCheckoutSession("cs_test_1", {
      secret: "sk_test_x",
      workspaceId: "ws-1",
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });
    expect(status?.complete).toBe(true);
    expect(status?.paid).toBe(false);
  });

  it("returns null when Stripe refuses to answer", async () => {
    const fetchImpl = respond({ error: { message: "nope" } }, 404);
    expect(
      await verifyCheckoutSession("cs_test_1", { secret: "sk_test_x", fetchImpl: fetchImpl as unknown as typeof fetch }),
    ).toBeNull();
  });
});

describe("configuration", () => {
  it("is off for a missing or blank key and on for a key", () => {
    expect(stripeConfigured("")).toBe(false);
    expect(stripeConfigured("   ")).toBe(false);
    expect(stripeConfigured("sk_test_x")).toBe(true);
  });
});
