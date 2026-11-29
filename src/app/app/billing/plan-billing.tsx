"use client";

import { useState } from "react";
import { Badge, Button } from "@/components/ui";
import {
  ANNUAL_MONTHS_FREE,
  MONTHS_PER_YEAR,
  PLANS,
  describeAllowance,
  describeSelection,
  formatUsd,
  monthlyEquivalentCents,
  planById,
  priceCents,
  savingCents,
  type BillingInterval,
  type PlanId,
} from "@/lib/billing/plans";

type Selection = { plan: PlanId; interval: BillingInterval; selectedAt: string | null };

/**
 * The annual option, shown honestly, with the choice recorded on the workspace.
 *
 * Recording a choice is not a purchase: saving here charges nothing and
 * promises no entitlement. Cycle allowances come from the price book and are
 * labelled as such; the credit ledger still grants once per organization, so
 * they are not presented as granted capacity.
 */
export function PlanBilling({
  initialPlan,
  initialInterval,
  selectedAt,
  checkoutConfigured,
}: {
  initialPlan: PlanId | null;
  initialInterval: BillingInterval;
  selectedAt: string | null;
  checkoutConfigured: boolean;
}) {
  const [saved, setSaved] = useState<Selection | null>(
    initialPlan ? { plan: initialPlan, interval: initialInterval, selectedAt } : null,
  );
  const [draftPlan, setDraftPlan] = useState<PlanId | null>(initialPlan);
  const [draftInterval, setDraftInterval] = useState<BillingInterval>(initialPlan ? initialInterval : "monthly");
  const [pending, setPending] = useState(false);
  const [checkingOut, setCheckingOut] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const dirty = draftPlan !== (saved?.plan ?? null) || draftInterval !== (saved?.interval ?? "monthly");
  const annual = draftInterval === "annual";
  const savedPlan = saved ? planById(saved.plan) : undefined;
  const chosen = savedPlan && saved ? describeSelection(savedPlan, saved.interval) : null;
  // Checkout buys exactly what is saved: no unsaved draft, no contract-only plan.
  const canCheckout = checkoutConfigured && Boolean(savedPlan) && !dirty && !savedPlan?.contractOnly;

  async function checkout() {
    if (!canCheckout) return;
    setCheckingOut(true);
    setError(null);
    try {
      const res = await fetch("/api/billing/checkout", { method: "POST" });
      const body = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
      if (!res.ok || !body.url) {
        setError(body.error ?? "Checkout could not start. Try again.");
        return;
      }
      window.location.assign(body.url);
    } catch {
      setError("Checkout could not start. Check your connection and try again.");
    } finally {
      setCheckingOut(false);
    }
  }

  async function save() {
    if (!draftPlan) return;
    setPending(true);
    setError(null);
    try {
      const res = await fetch("/api/billing", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ plan: draftPlan, interval: draftInterval }),
      });
      const body = (await res.json().catch(() => ({}))) as { selection?: Selection; error?: string };
      if (!res.ok || !body.selection) {
        setError(body.error ?? "The choice could not be saved. Try again.");
        return;
      }
      setSaved(body.selection);
    } catch {
      setError("The choice could not be saved. Check your connection and try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div>
      <p className="mb-4 text-sm">
        {chosen ? (
          <span className="text-charcoal">
            Current: <span className="font-medium">{chosen}</span>
            {saved?.selectedAt && <span className="text-charcoal-soft"> · chosen {saved.selectedAt.slice(0, 10)}</span>}
          </span>
        ) : (
          <span className="text-charcoal-soft">No plan chosen yet.</span>
        )}
      </p>

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="inline-flex rounded-lg border border-bark/15 bg-white p-0.5" role="group" aria-label="Billing interval">
          {(["monthly", "annual"] as const).map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={draftInterval === option}
              onClick={() => setDraftInterval(option)}
              className={`h-8 rounded-md px-3 text-[13px] font-medium transition-colors ${
                draftInterval === option ? "bg-forest-deep text-ivory" : "text-charcoal-soft hover:text-charcoal"
              }`}
            >
              {option === "monthly" ? "Monthly" : `Annual · ${ANNUAL_MONTHS_FREE} months free`}
            </button>
          ))}
        </div>
        <span className="text-xs text-charcoal-soft">
          Annual is {MONTHS_PER_YEAR - ANNUAL_MONTHS_FREE} monthly charges for a year. A cycle is one strategy → drafts → publish or export → measured result; credits meter the drafting.
        </span>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {PLANS.map((plan) => {
          const selected = draftPlan === plan.id;
          return (
            <button
              key={plan.id}
              type="button"
              aria-pressed={selected}
              onClick={() => setDraftPlan(plan.id)}
              className={`rounded-xl border p-4 text-left transition-colors ${
                selected ? "border-forest/60 bg-forest/[0.04]" : "border-bark/12 bg-white hover:border-bark/25"
              }`}
            >
              <span className="flex items-center justify-between gap-2">
                <span className="font-medium text-charcoal">{plan.name}</span>
                {plan.contractOnly && <Badge variant="clay">contract</Badge>}
              </span>
              <span className="mt-0.5 block text-xs text-charcoal-soft">{plan.audience}</span>
              <span className="mt-1 block text-xs font-medium text-forest-deep">{describeAllowance(plan)}</span>
              <span className="mt-3 block font-serif text-2xl tabular-nums text-charcoal">
                {formatUsd(priceCents(plan, draftInterval))}
                <span className="ml-1 text-sm text-charcoal-soft">/{annual ? "yr" : "mo"}</span>
              </span>
              <span className="mt-1 block text-xs text-charcoal-soft">
                {annual
                  ? `${formatUsd(savingCents(plan))} saved a year — about ${formatUsd(monthlyEquivalentCents(plan))}/mo`
                  : `or ${formatUsd(priceCents(plan, "annual"))}/yr — ${ANNUAL_MONTHS_FREE} months free`}
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Button type="button" onClick={save} disabled={!draftPlan || !dirty || pending} size="sm">
          {pending ? "Saving…" : draftPlan ? `Save ${planById(draftPlan)?.name ?? "choice"} · ${draftInterval}` : "Choose a plan"}
        </Button>
        {checkoutConfigured && saved && !savedPlan?.contractOnly && (
          <Button type="button" onClick={checkout} disabled={!canCheckout || checkingOut} size="sm" variant="secondary">
            {checkingOut ? "Opening Stripe…" : `Continue to Stripe checkout · ${chosen}`}
          </Button>
        )}
        {!dirty && saved && <span className="text-xs text-charcoal-soft">This is the choice stored on this workspace.</span>}
        {checkoutConfigured && dirty && saved && (
          <span className="text-xs text-charcoal-soft">Save this choice to check out at the new price.</span>
        )}
        {checkoutConfigured && savedPlan?.contractOnly && (
          <span className="text-xs text-charcoal-soft">Agency is sold by contract, not self-serve checkout.</span>
        )}
      </div>

      {error && <p className="mt-3 text-xs text-clay">{error}</p>}

      <p className="mt-4 text-xs text-charcoal-soft">
        {checkoutConfigured
          ? "Checkout opens Stripe; Banyan never sees your card details. Cycle allowances and monthly credits are not enforced until billing and credit grants ship."
          : "Reference price book — no payment provider is connected, so saving a choice charges nothing. Cycle allowances are not enforced until billing and monthly credit grants ship."}
      </p>
    </div>
  );
}
