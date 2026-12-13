import type { Metadata } from "next";
import { PageHeader, Card } from "@/components/ui";
import { requireWorkspaceServer } from "@/lib/workspace";
import { getBillingSelection } from "@/lib/billing/selection";
import { stripeConfigured, stripeWebhooksConfigured, verifyCheckoutSession } from "@/lib/billing/stripe";
import { PlanBilling } from "./plan-billing";

export const metadata: Metadata = { title: "Plan & billing" };
export const dynamic = "force-dynamic";

/**
 * The price book, the annual option and its two-month saving, plus the choice
 * this workspace has recorded.
 *
 * With STRIPE_SECRET_KEY unset the page quotes prices and says plainly that
 * nothing is charged. With it set, the saved choice opens Stripe Checkout, and
 * a returned session is confirmed against Stripe — never against the URL — so
 * the page can show what Stripe actually recorded. Even then nothing here
 * grants credits or enforces plan limits.
 */
export default async function BillingPage({
  searchParams,
}: {
  searchParams: Promise<{ checkout?: string; session_id?: string }>;
}) {
  const ctx = await requireWorkspaceServer();
  const selection = await getBillingSelection(ctx.workspace.id);
  const configured = stripeConfigured();
  const webhooks = stripeWebhooksConfigured();
  const params = await searchParams;

  let receipt: { tone: "ok" | "warn"; text: string } | null = null;
  if (params.checkout === "cancelled") {
    receipt = { tone: "warn", text: "Checkout was cancelled. Nothing was charged and the saved plan is unchanged." };
  } else if (params.checkout === "complete") {
    const status = params.session_id
      ? await verifyCheckoutSession(params.session_id, { workspaceId: ctx.workspace.id })
      : null;
    if (!status?.complete) {
      receipt = {
        tone: "warn",
        text: "We could not confirm that checkout with Stripe, so nothing on this workspace has changed. If you were charged, check your Stripe receipt.",
      };
    } else if (!status.paid) {
      receipt = {
        tone: "warn",
        text: "Stripe reports this checkout as complete but not paid. Nothing on this workspace has changed.",
      };
    } else {
      receipt = {
        tone: "ok",
        text: webhooks
          ? "Stripe confirmed your payment. Plan credits are granted once per paid invoice by the Stripe webhook; product, seat and channel limits are still not enforced."
          : "Stripe confirmed your payment. It is recorded in Stripe with this workspace as the reference; plan credits need the Stripe webhook, which is not configured here.",
      };
    }
  }

  return (
    <>
      <PageHeader
        title="Plan & billing"
        description="What Banyan costs, monthly or annually, what a cycle includes, and the plan this workspace has chosen."
      />

      {receipt && (
        <div
          role="status"
          className={`mb-4 rounded-xl border px-4 py-3 text-sm ${
            receipt.tone === "ok"
              ? "border-forest/25 bg-forest/[0.05] text-forest-deep"
              : "border-clay/25 bg-clay/[0.05] text-charcoal"
          }`}
        >
          {receipt.text}
        </div>
      )}

      <Card>
        <PlanBilling
          initialPlan={selection?.plan ?? null}
          initialInterval={selection?.interval ?? "monthly"}
          selectedAt={selection?.selectedAt ?? null}
          checkoutConfigured={configured}
        />
      </Card>

      <Card className="mt-6">
        <h2 className="mb-2 font-medium text-charcoal">What is not here yet</h2>
        <ul className="space-y-2 text-sm text-charcoal-soft">
          {!configured && (
            <li>
              <span className="text-charcoal">Checkout.</span> No payment provider is connected, so no card is collected and
              the saved choice does not start a subscription or an invoice.
            </li>
          )}
          {configured && (
            <li>
              <span className="text-charcoal">Plan limits.</span> Paying in Stripe does not change product, seat or channel
              limits; those stay unenforced.
            </li>
          )}
          <li>
            <span className="text-charcoal">Cycles, not credits.</span> Plans are priced in cycles a month. The credits behind
            a cycle are the drafting meter, not a second price.
          </li>
          {webhooks ? (
            <li>
              <span className="text-charcoal">Monthly credits.</span> A paid invoice grants that plan&apos;s cycle
              allowance once per billing period. They expire when that period ends and are spent before credits that last longer.
            </li>
          ) : (
            <li>
              <span className="text-charcoal">Monthly credit grants.</span> No webhook secret is set, so a paid invoice
              grants nothing. The free credits on the Credits page are separate. Plan cycle allowances are
              price-book targets, not enforced grants.
            </li>
          )}
          <li>
            <span className="text-charcoal">Invoices and proration.</span> Upgrading mid-term and annual renewal dates need
            the provider&apos;s invoice object; neither exists without one.
          </li>
        </ul>
      </Card>
    </>
  );
}
