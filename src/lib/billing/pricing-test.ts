/**
 * The Starter price test, and why the model and the price book name different
 * numbers.
 *
 * `src/lib/billing/plans.ts` charges **$29** for Starter — the published list
 * price. The financial model plans on **$49**, the middle arm of the
 * $29/$49/$79 landing test in docs/strategy/PRICING_STRATEGY.md. Neither number
 * is a mistake: the model deliberately prices the arm the test exists to decide,
 * so its MRR is the most favourable arm until the test closes.
 *
 * Keeping the arms here — next to the price book but separate from it — is what
 * stops the two from drifting apart silently. When the test resolves, the winner
 * moves into `PLANS` and this module records what was actually measured.
 */

export type PriceArm = { cents: number; role: string };

export const STARTER_TEST_ARMS: readonly PriceArm[] = [
  { cents: 2_900, role: "list price — what the product charges today" },
  { cents: 4_900, role: "middle arm — the input the financial model uses" },
  { cents: 7_900, role: "top arm" },
];

export const STARTER_TEST_ARMS_CENTS = STARTER_TEST_ARMS.map((arm) => arm.cents) as readonly number[];

/** The arm the model plans on until the test decides. */
export const MODEL_STARTER_ARM_CENTS = 4_900;

/** MRR for a Starter price at a given number of paying customers, in dollars. */
export function starterMrr(paidCustomers: number, cents: number): number {
  return (cents / 100) * paidCustomers;
}

/** True when the model is still using a price the price book does not charge. */
export function modelUsesUnlistedArm(listCents: number): boolean {
  return MODEL_STARTER_ARM_CENTS !== listCents;
}
