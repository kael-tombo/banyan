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
 * provider is configured. Plan limits (credits, channels, seats) are recorded
 * here as the price book lists them, and must not be shown to customers as
 * entitlements until billing and scheduled credit grants actually enforce them.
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
  creditsPerMonth: number;
  historyDays: number;
  /** Sold by contract or waitlist only; not self-serve. */
  contractOnly?: boolean;
};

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

/** "$29", "$24.17" — whole dollars lose the decimals. */
export function formatUsd(cents: number): string {
  const sign = cents < 0 ? "-" : "";
  const abs = Math.abs(cents);
  return abs % 100 === 0 ? `${sign}$${abs / 100}` : `${sign}$${(abs / 100).toFixed(2)}`;
}
