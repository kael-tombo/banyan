/**
 * Stripe Checkout for the plan and interval already stored on the workspace.
 *
 * No card data touches Banyan: the browser is redirected to Stripe's hosted
 * checkout, and the return trip is verified by asking Stripe about the session
 * instead of trusting the query string. A purchase is not an entitlement —
 * plan limits and monthly credit grants stay unenforced until a webhook-backed
 * ledger lands (docs/mvp-blockers/11-no-way-to-pay.md).
 *
 * Talks to Stripe's REST API directly (form-encoded), the same way the other
 * provider boundaries in this repo do: no extra dependency, and the price book
 * in plans.ts stays the only source of what a plan costs.
 */
import crypto from "node:crypto";
import { env } from "@/lib/env";
import { planById, priceCents, type BillingInterval, type PlanId } from "./plans";

const API = "https://api.stripe.com/v1";
const SESSION_ID = /^cs_[A-Za-z0-9_]+$/;

export const STRIPE_NOT_CONFIGURED =
  "Card checkout is not configured on this deployment: no Stripe key is set, so nothing can be charged. The saved plan is still only a recorded choice.";

/** Whether this deployment can take a card at all. */
export function stripeConfigured(secret: string = env.STRIPE_SECRET_KEY): boolean {
  return secret.trim() !== "";
}

export type CheckoutRequestInput = {
  workspaceId: string;
  plan: PlanId;
  interval: BillingInterval;
  successUrl: string;
  cancelUrl: string;
  customerEmail?: string | null;
  /** Stripe customer from an earlier checkout; one customer per workspace. */
  customerId?: string | null;
};

/**
 * The form body Stripe Checkout expects. Pure on purpose: the price shown in
 * the app and the amount Stripe will charge come from the same function.
 */
export function checkoutSessionParams(input: CheckoutRequestInput): URLSearchParams {
  const plan = planById(input.plan);
  if (!plan) throw new Error(`Unknown plan: ${input.plan}`);
  const params = new URLSearchParams();
  params.set("mode", "subscription");
  params.set("client_reference_id", input.workspaceId);
  params.set("line_items[0][quantity]", "1");
  params.set("line_items[0][price_data][currency]", "usd");
  params.set("line_items[0][price_data][unit_amount]", String(priceCents(plan, input.interval)));
  params.set("line_items[0][price_data][product_data][name]", `Banyan ${plan.name}`);
  params.set("line_items[0][price_data][recurring][interval]", input.interval === "annual" ? "year" : "month");
  params.set("metadata[workspace_id]", input.workspaceId);
  params.set("metadata[plan]", plan.id);
  params.set("metadata[interval]", input.interval);
  params.set("success_url", input.successUrl);
  params.set("cancel_url", input.cancelUrl);
  // A returning customer is reused instead of Stripe creating another one for
  // the same workspace.
  if (input.customerId) params.set("customer", input.customerId);
  else if (input.customerEmail) params.set("customer_email", input.customerEmail);
  // The subscription carries the same references, so invoice events can find
  // the workspace even when they arrive before the checkout event.
  params.set("subscription_data[metadata][workspace_id]", input.workspaceId);
  params.set("subscription_data[metadata][plan]", plan.id);
  params.set("subscription_data[metadata][interval]", input.interval);
  return params;
}

export type CheckoutResult =
  | { ok: true; url: string }
  | { ok: false; status: number; message: string };

/** Create a hosted Checkout Session for exactly the saved plan and interval. */
export async function createCheckoutSession(
  input: CheckoutRequestInput,
  options: { secret?: string; fetchImpl?: typeof fetch } = {},
): Promise<CheckoutResult> {
  const secret = (options.secret ?? env.STRIPE_SECRET_KEY).trim();
  if (!secret) return { ok: false, status: 503, message: STRIPE_NOT_CONFIGURED };

  const plan = planById(input.plan);
  if (!plan) return { ok: false, status: 400, message: "Unknown plan." };
  // Agency is sold by contract; sending it to self-serve checkout would sell
  // something the price book says is not self-serve.
  if (plan.contractOnly) {
    return { ok: false, status: 409, message: `${plan.name} is sold by contract, not self-serve checkout. Pick Starter or Pro, or talk to us.` };
  }

  const doFetch = options.fetchImpl ?? fetch;
  try {
    const res = await doFetch(`${API}/checkout/sessions`, {
      method: "POST",
      headers: {
        authorization: `Bearer ${secret}`,
        "content-type": "application/x-www-form-urlencoded",
      },
      body: checkoutSessionParams(input).toString(),
      signal: AbortSignal.timeout(15_000),
    });
    const body = (await res.json().catch(() => ({}))) as { url?: unknown; error?: { message?: unknown } };
    if (!res.ok || typeof body.url !== "string") {
      return {
        ok: false,
        status: 502,
        message: "Stripe did not create a checkout session. Check this deployment's Stripe key and try again.",
      };
    }
    return { ok: true, url: body.url };
  } catch {
    return { ok: false, status: 502, message: "Stripe could not be reached. Nothing was charged; try again shortly." };
  }
}

export type CheckoutStatus = {
  sessionId: string;
  /** Stripe says the customer finished the hosted checkout. */
  complete: boolean;
  /** Stripe says money was collected. A completed free/trial checkout is not "paid". */
  paid: boolean;
  plan: string | null;
  interval: string | null;
  workspaceId: string | null;
  email: string | null;
};

/**
 * Ask Stripe what a returned session actually is. Null means "could not
 * verify" — never "assume the best", and never a reason to change a plan.
 */
export async function verifyCheckoutSession(
  sessionId: string,
  options: { secret?: string; workspaceId?: string; fetchImpl?: typeof fetch } = {},
): Promise<CheckoutStatus | null> {
  const secret = (options.secret ?? env.STRIPE_SECRET_KEY).trim();
  if (!secret || !SESSION_ID.test(sessionId)) return null;

  const doFetch = options.fetchImpl ?? fetch;
  try {
    const res = await doFetch(`${API}/checkout/sessions/${encodeURIComponent(sessionId)}`, {
      method: "GET",
      headers: { authorization: `Bearer ${secret}` },
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) return null;
    const body = (await res.json().catch(() => null)) as
      | {
          status?: unknown;
          payment_status?: unknown;
          client_reference_id?: unknown;
          customer_email?: unknown;
          customer_details?: { email?: unknown };
          metadata?: Record<string, unknown> | null;
        }
      | null;
    if (!body) return null;

    const workspaceId = typeof body.client_reference_id === "string" ? body.client_reference_id : null;
    // A session for another workspace is not proof for this one.
    if (options.workspaceId && workspaceId !== options.workspaceId) return null;

    const metadata = body.metadata ?? {};
    const email =
      (typeof body.customer_details?.email === "string" && body.customer_details.email) ||
      (typeof body.customer_email === "string" && body.customer_email) ||
      null;

    return {
      sessionId,
      complete: body.status === "complete",
      paid: body.payment_status === "paid",
      plan: typeof metadata.plan === "string" ? metadata.plan : null,
      interval: typeof metadata.interval === "string" ? metadata.interval : null,
      workspaceId,
      email: typeof email === "string" ? email : null,
    };
  } catch {
    return null;
  }
}


/** Whether this deployment can accept Stripe webhook deliveries. */
export function stripeWebhooksConfigured(secret: string = env.STRIPE_WEBHOOK_SECRET): boolean {
  return secret.trim() !== "";
}

/**
 * Verify a Stripe signature header (`t=<unix>,v1=<hex>`) over the raw body.
 * Rejecting stale timestamps bounds how long a captured delivery is useful.
 */
export function verifyStripeSignature(
  payload: string,
  header: string | null | undefined,
  secret: string,
  options: { toleranceSeconds?: number; nowMs?: number } = {},
): boolean {
  if (!header || !secret) return false;
  const parts = header.split(",").map((part) => part.trim());
  const timestamp = Number(parts.find((part) => part.startsWith("t="))?.slice(2));
  const signatures = parts.filter((part) => part.startsWith("v1=")).map((part) => part.slice(3));
  if (!Number.isFinite(timestamp) || signatures.length === 0) return false;

  const tolerance = options.toleranceSeconds ?? 300;
  const nowSeconds = (options.nowMs ?? Date.now()) / 1000;
  if (Math.abs(nowSeconds - timestamp) > tolerance) return false;

  const expected = crypto.createHmac("sha256", secret).update(`${timestamp}.${payload}`).digest("hex");
  const expectedBuffer = Buffer.from(expected, "hex");
  return signatures.some((signature) => {
    if (!/^[0-9a-f]+$/i.test(signature) || signature.length !== expected.length) return false;
    return crypto.timingSafeEqual(Buffer.from(signature, "hex"), expectedBuffer);
  });
}

/** Cancel a subscription at Stripe. False means it is still there. */
export async function cancelSubscription(
  subscriptionId: string,
  options: { secret?: string; fetchImpl?: typeof fetch } = {},
): Promise<boolean> {
  const secret = (options.secret ?? env.STRIPE_SECRET_KEY).trim();
  if (!secret || !/^sub_[A-Za-z0-9_]+$/.test(subscriptionId)) return false;
  const doFetch = options.fetchImpl ?? fetch;
  try {
    const res = await doFetch(`${API}/subscriptions/${encodeURIComponent(subscriptionId)}`, {
      method: "DELETE",
      headers: { authorization: `Bearer ${secret}` },
      signal: AbortSignal.timeout(10_000),
    });
    return res.ok;
  } catch {
    return false;
  }
}
