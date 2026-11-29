/**
 * The price book, and annual billing at two months free.
 *
 * Prices come from docs/strategy/PRICING_STRATEGY.md §1. Annual billing is ten
 * monthly charges for twelve months of access, so the saving is exactly two
 * months — 16.7% — rather than a rounded marketing number. Keeping that as
 * arithmetic means the checkout, the invoice copy and the strategy doc cannot
 * drift apart.
 *
 * Amounts are integer cents: no floating-point money. Nothing in this module
 * charges anyone; it is the single source a checkout reads once a payment
 * provider is configured. Plan allowances (cycles, channels, seats) are recorded
 * here as the price book lists them. They are packaging targets, not
 * entitlements the app enforces, so any surface that shows them must say so.
 */

export type BillingInterval = "monthly" | "annual";
export type PlanId = "starter" | "pro" | "agency";

export type Plan = {
  id: PlanId;
  name: string;
  audience: string;
  monthlyCents: number;
  products: number;
  seats: number;
  channels: number;
  /** Drafting credits included each month — the internal meter behind the value unit. */
  creditsPerMonth: number;
  historyDays: number;
  /** Sold by contract or waitlist only; not self-serve. */
  contractOnly?: boolean;
};

/**
 * What one customer-facing cycle is modeled to cost, in drafting credits.
 *
 * A cycle is one strategy → drafts → publish or export → measured result. The
 * proposed schedule in docs/strategy/CREDIT_AND_USAGE_MODEL.md prices a full
 * cycle at 15 credits once strategy and analysis are metered; today a typical
 * two-channel, three-draft run spends 5. Plan allowances stay price-book
 * targets, not grants the ledger enforces yet.
 */
export const CREDITS_PER_CYCLE = 15;

export const MONTHS_PER_YEAR = 12;
/** Annual billing charges ten months. */
export const ANNUAL_MONTHS_CHARGED = 10;
export const ANNUAL_MONTHS_FREE = MONTHS_PER_YEAR - ANNUAL_MONTHS_CHARGED;

export const PLANS: readonly Plan[] = [
  {
    id: "starter",
    name: "Starter",
    audience: "Solo founder running one product",
    monthlyCents: 2_900,
    products: 2,
    seats: 1,
    channels: 4,
    creditsPerMonth: 150,
    historyDays: 90,
  },
  {
    id: "pro",
    name: "Pro",
    audience: "Growth operator with several products",
    monthlyCents: 7_900,
    products: 5,
    seats: 3,
    channels: 10,
    creditsPerMonth: 600,
    historyDays: 365,
  },
  {
    id: "agency",
    name: "Agency",
    audience: "Multi-client operator",
    monthlyCents: 19_900,
    products: 15,
    seats: 10,
    channels: 30,
    creditsPerMonth: 2_000,
    historyDays: 730,
    contractOnly: true,
  },
];

/** Twelve months of access, billed as ten. */
export function annualCents(monthlyCents: number): number {
  return monthlyCents * ANNUAL_MONTHS_CHARGED;
}

/** What one billing period costs, in cents. */
export function priceCents(plan: Plan, interval: BillingInterval): number {
  return interval === "annual" ? annualCents(plan.monthlyCents) : plan.monthlyCents;
}

/** The two months a customer does not pay for on annual. */
export function savingCents(plan: Plan): number {
  return plan.monthlyCents * ANNUAL_MONTHS_FREE;
}

/** Share of a year's list price the annual customer saves (2/12 ≈ 16.7%). */
export function savingRate(plan: Plan): number {
  return savingCents(plan) / (plan.monthlyCents * MONTHS_PER_YEAR);
}

/** The annual price expressed per month, rounded to the cent. */
export function monthlyEquivalentCents(plan: Plan): number {
  return Math.round(priceCents(plan, "annual") / MONTHS_PER_YEAR);
}

/** The customer-facing allowance: whole cycles a month, rounded down. */
export function includedCycles(plan: Plan): number {
  return Math.floor(plan.creditsPerMonth / CREDITS_PER_CYCLE);
}

/** "10 cycles/mo · 150 drafting credits" — the unit, and the meter behind it. */
export function describeAllowance(plan: Plan): string {
  const cycles = includedCycles(plan);
  return `${cycles} ${cycles === 1 ? "cycle" : "cycles"}/mo · ${groupThousands(plan.creditsPerMonth)} drafting credits`;
}

export function planById(id: string): Plan | undefined {
  return PLANS.find((plan) => plan.id === id);
}

const PLAN_IDS = PLANS.map((plan) => plan.id);

export function isPlanId(value: unknown): value is PlanId {
  return typeof value === "string" && (PLAN_IDS as string[]).includes(value);
}

export function isBillingInterval(value: unknown): value is BillingInterval {
  return value === "monthly" || value === "annual";
}

/** What a selection reads as in the UI: "Starter · $290/year, two months free". */
export function describeSelection(plan: Plan, interval: BillingInterval): string {
  const price = formatUsd(priceCents(plan, interval));
  const period = interval === "annual" ? "/year, two months free" : "/month";
  return `${plan.name} · ${price}${period}`;
}

/** 1990 → "1,990". Integer grouping only: money stays in integer cents above. */
function groupThousands(whole: number): string {
  return String(whole).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

/** "$29", "$1,990", "$24.17" — whole dollars lose the decimals. */
export function formatUsd(cents: number): string {
  const sign = cents < 0 ? "-" : "";
  const abs = Math.abs(cents);
  const dollars = groupThousands(Math.floor(abs / 100));
  return abs % 100 === 0 ? `${sign}$${dollars}` : `${sign}$${dollars}.${String(abs % 100).padStart(2, "0")}`;
}
