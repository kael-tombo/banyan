import type { Metadata } from "next";
import { PageHeader, Card } from "@/components/ui";
import { PlanBilling } from "./plan-billing";

export const metadata: Metadata = { title: "Plan & billing" };

/**
 * The price book, with the annual option and its two-month saving.
 *
 * There is no checkout yet: no payment provider is configured, so this page
 * quotes prices and says plainly that nothing can be charged. It exists now so
 * the annual arithmetic is one tested module instead of copy that drifts.
 */
export default function BillingPage() {
  return (
    <>
      <PageHeader
        title="Plan & billing"
        description="What Banyan costs, monthly or annually. Annual billing charges ten months for a year."
      />

      <Card>
        <PlanBilling />
      </Card>

      <Card className="mt-6">
        <h2 className="mb-2 font-medium text-charcoal">What is not here yet</h2>
        <ul className="space-y-2 text-sm text-charcoal-soft">
          <li>
            <span className="text-charcoal">Checkout.</span> No payment provider is connected, so no card is collected and
            no plan can be bought or changed from this page.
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
