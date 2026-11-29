import type { Metadata } from "next";
import { PageHeader, Card } from "@/components/ui";
import { requireWorkspaceServer } from "@/lib/workspace";
import { getBillingSelection } from "@/lib/billing/selection";
import { PlanBilling } from "./plan-billing";

export const metadata: Metadata = { title: "Plan & billing" };

/**
 * The price book, the annual option and its two-month saving, plus the choice
 * this workspace has recorded.
 *
 * There is no checkout yet: no payment provider is configured, so the page
 * quotes prices and says plainly that nothing is charged. Storing the choice
 * now means the checkout replaces one value instead of inventing one.
 */
export default async function BillingPage() {
  const ctx = await requireWorkspaceServer();
  const selection = await getBillingSelection(ctx.workspace.id);

  return (
    <>
      <PageHeader
        title="Plan & billing"
        description="What Banyan costs, monthly or annually, and the plan this workspace has chosen."
      />

      <Card>
        <PlanBilling
          initialPlan={selection?.plan ?? null}
          initialInterval={selection?.interval ?? "monthly"}
          selectedAt={selection?.selectedAt ?? null}
        />
      </Card>

      <Card className="mt-6">
        <h2 className="mb-2 font-medium text-charcoal">What is not here yet</h2>
        <ul className="space-y-2 text-sm text-charcoal-soft">
          <li>
            <span className="text-charcoal">Checkout.</span> No payment provider is connected, so no card is collected and
            the saved choice does not start a subscription or an invoice.
          </li>
          <li>
            <span className="text-charcoal">Monthly credit grants.</span> The ledger still grants 50 credits once per
            organization. Plan credit allowances are listed in the price book but not enforced, so they are not shown as
            entitlements here.
          </li>
          <li>
            <span className="text-charcoal">Invoices and proration.</span> Upgrading mid-term and annual renewal dates need
            the provider&apos;s invoice object; neither exists without one.
          </li>
        </ul>
      </Card>
    </>
  );
}
