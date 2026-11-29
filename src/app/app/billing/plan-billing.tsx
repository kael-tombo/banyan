"use client";

import { useState } from "react";
import { Badge } from "@/components/ui";
import {
  ANNUAL_MONTHS_FREE,
  MONTHS_PER_YEAR,
  PLANS,
  formatUsd,
  monthlyEquivalentCents,
  priceCents,
  savingCents,
  type BillingInterval,
} from "@/lib/billing/plans";

/**
 * The annual option, shown honestly.
 *
 * Prices are the price book the checkout will charge from. Plan limits
 * (credits, channels, seats) are deliberately not listed here: the credit
 * ledger still grants once per organization and has no monthly renewal, so
 * showing them as entitlements would be a promise the product cannot keep yet.
 */
export function PlanBilling() {
  const [interval, setInterval] = useState<BillingInterval>("monthly");
  const annual = interval === "annual";

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="inline-flex rounded-lg border border-bark/15 bg-white p-0.5" role="group" aria-label="Billing interval">
          {(["monthly", "annual"] as const).map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={interval === option}
              onClick={() => setInterval(option)}
              className={`h-8 rounded-md px-3 text-[13px] font-medium transition-colors ${
                interval === option ? "bg-forest-deep text-ivory" : "text-charcoal-soft hover:text-charcoal"
              }`}
            >
              {option === "monthly" ? "Monthly" : `Annual · ${ANNUAL_MONTHS_FREE} months free`}
            </button>
          ))}
        </div>
        <span className="text-xs text-charcoal-soft">
          Annual is {MONTHS_PER_YEAR - ANNUAL_MONTHS_FREE} monthly charges for a year.
        </span>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        {PLANS.map((plan) => (
          <div key={plan.id} className="rounded-xl border border-bark/12 bg-white p-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-medium text-charcoal">{plan.name}</h3>
              {plan.contractOnly && <Badge variant="clay">contract</Badge>}
            </div>
            <p className="mt-0.5 text-xs text-charcoal-soft">{plan.audience}</p>
            <p className="mt-3 font-serif text-2xl tabular-nums text-charcoal">
              {formatUsd(priceCents(plan, interval))}
              <span className="ml-1 text-sm text-charcoal-soft">/{annual ? "yr" : "mo"}</span>
            </p>
            <p className="mt-1 text-xs text-charcoal-soft">
              {annual
                ? `${formatUsd(savingCents(plan))} saved a year — about ${formatUsd(monthlyEquivalentCents(plan))}/mo`
                : `or ${formatUsd(priceCents(plan, "annual"))}/yr`}
            </p>
          </div>
        ))}
      </div>

      <p className="mt-4 text-xs text-charcoal-soft">
        Reference price book — no payment provider is connected, so nothing can be charged yet, and plan limits are not
        enforced until billing and monthly credit grants ship.
      </p>
    </div>
  );
}
