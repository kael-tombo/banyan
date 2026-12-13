import { NextRequest } from "next/server";
import { apiError, json } from "@/lib/api-utils";
import { env } from "@/lib/env";
import { cancelSubscription, verifyStripeSignature } from "@/lib/billing/stripe";
import { applyStripeEvent, type StripeEventEnvelope } from "@/lib/billing/webhook";
import {
  eventAlreadyApplied,
  findBlockingSubscription,
  findSubscription,
  recordBillingEvent,
  saveStripeCustomer,
  upsertSubscription,
} from "@/lib/billing/subscriptions";
import { grantCredits } from "@/lib/credits/service";

/**
 * Stripe sends the payment facts here; Banyan never treats a redirect as proof.
 *
 * The body is read raw because the signature covers the exact bytes Stripe
 * sent. An unset signing secret refuses every delivery (503) instead of
 * trusting an unsigned request. The handler records an event only after it is
 * applied, so a failure is retried, and plan credits use one ledger key per
 * subscription period, so a replay cannot grant twice.
 */
export async function POST(req: NextRequest) {
  const secret = env.STRIPE_WEBHOOK_SECRET.trim();
  if (!secret) {
    return apiError("Stripe webhooks are not configured on this deployment: no signing secret is set.", 503);
  }

  const payload = await req.text();
  if (!verifyStripeSignature(payload, req.headers.get("stripe-signature"), secret)) {
    return apiError("Invalid Stripe signature.", 400);
  }

  let event: StripeEventEnvelope;
  try {
    event = JSON.parse(payload) as StripeEventEnvelope;
  } catch {
    return apiError("Malformed event body.", 400);
  }
  if (!event || typeof event.id !== "string" || typeof event.type !== "string" || !event.data?.object) {
    return apiError("Malformed event.", 400);
  }

  try {
    const result = await applyStripeEvent(event, {
      eventAlreadyApplied,
      recordEvent: recordBillingEvent,
      findSubscription,
      findBlockingSubscription,
      saveStripeCustomer,
      upsertSubscription,
      grantCredits: (workspaceId, amount, key, note, expiresAt) => grantCredits(workspaceId, amount, key, note, expiresAt),
      cancelSubscription: (externalId) => cancelSubscription(externalId),
    });
    return json({ received: true, ...result });
  } catch (err) {
    console.error("[stripe-webhook] failed", event.id, event.type, err instanceof Error ? err.message : err);
    // 500 asks Stripe to retry; the handler is safe to repeat.
    return apiError("The event could not be applied; Stripe will retry.", 500);
  }
}
