import { NextRequest } from "next/server";
import { apiError, assertSameOrigin, guardRate, json, requireWorkspace } from "@/lib/api-utils";
import { requireRole } from "@/lib/permissions";
import { getBillingSelection } from "@/lib/billing/selection";
import { createCheckoutSession } from "@/lib/billing/stripe";
import { findBlockingSubscription, stripeCustomerIdFor } from "@/lib/billing/subscriptions";

/**
 * Start a Stripe Checkout Session for the plan and interval already stored on
 * the workspace.
 *
 * The request body is deliberately ignored: the saved selection is the thing
 * the founder chose and reviewed, so checkout cannot be handed a different
 * plan or interval from the browser. Nothing is granted here — the payment
 * lives in Stripe, and entitlements stay unenforced until a webhook-backed
 * ledger exists.
 */
export async function POST(req: NextRequest) {
  const csrf = assertSameOrigin(req);
  if (csrf) return csrf;
  const ctx = await requireWorkspace();
  if (!ctx) return apiError("Unauthorized", 401);
  const forbidden = requireRole(ctx.membership.role, "manage");
  if (forbidden) return apiError(forbidden, 403);
  const limited = await guardRate(req, "billing-checkout", 10, 60_000);
  if (limited) return limited;

  const selection = await getBillingSelection(ctx.workspace.id);
  if (!selection) {
    return apiError("Choose a plan and save it first — checkout uses the plan stored on this workspace.", 400);
  }

  // One live subscription per workspace: a second checkout would bill twice.
  const existing = await findBlockingSubscription(ctx.workspace.id);
  if (existing) {
    return apiError(
      `This workspace already has a ${existing.status} subscription (${existing.plan}). Manage or cancel it in Stripe before starting another.`,
      409,
    );
  }

  const origin = req.nextUrl.origin;
  const result = await createCheckoutSession({
    workspaceId: ctx.workspace.id,
    plan: selection.plan,
    interval: selection.interval,
    customerEmail: ctx.user.email,
    customerId: await stripeCustomerIdFor(ctx.workspace.id),
    successUrl: `${origin}/app/billing?checkout=complete&session_id={CHECKOUT_SESSION_ID}`,
    cancelUrl: `${origin}/app/billing?checkout=cancelled`,
  });
  if (!result.ok) return apiError(result.message, result.status);

  return json({ url: result.url });
}
