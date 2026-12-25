import { describe, it, expect } from "vitest";
import {
  ANNUAL_MONTHS_CHARGED,
  ANNUAL_MONTHS_FREE,
  MONTHS_PER_YEAR,
  PLANS,
  CREDITS_PER_CYCLE,
  annualCents,
  describeAllowance,
  describeSelection,
  includedCycles,
  formatUsd,
  isBillingInterval,
  isPlanId,
  monthlyEquivalentCents,
  planById,
  priceCents,
  savingCents,
  savingRate,
} from "@/lib/billing/plans";

/**
 * Annual billing is a promise about arithmetic: "two months free" has to stay
 * exactly two months, whatever a plan's price becomes.
 */
describe("annual billing at two months free", () => {
  it.each(PLANS.map((p) => [p.name, p] as const))("%s bills ten months for twelve", (_name, plan) => {
    expect(ANNUAL_MONTHS_CHARGED).toBe(10);
    expect(ANNUAL_MONTHS_FREE).toBe(2);
    expect(priceCents(plan, "annual")).toBe(plan.monthlyCents * 10);
    expect(priceCents(plan, "annual")).toBeLessThan(plan.monthlyCents * MONTHS_PER_YEAR);
  });

  it.each(PLANS.map((p) => [p.name, p] as const))("%s saves exactly two monthly charges", (_name, plan) => {
    expect(savingCents(plan)).toBe(plan.monthlyCents * 2);
    const listPrice = plan.monthlyCents * MONTHS_PER_YEAR;
    expect(listPrice - priceCents(plan, "annual")).toBe(savingCents(plan));
  });

  it("reports the saving as a sixth of the year, not a rounded-up number", () => {
    for (const plan of PLANS) {
      expect(savingRate(plan)).toBeCloseTo(2 / 12, 10);
      expect(savingRate(plan)).toBeLessThan(0.17);
      expect(savingRate(plan)).toBeGreaterThan(0.166);
    }
  });

  it("keeps the monthly equivalent within half a cent of the annual price", () => {
    for (const plan of PLANS) {
      const equivalent = monthlyEquivalentCents(plan);
      expect(Number.isInteger(equivalent)).toBe(true);
      expect(Math.abs(equivalent * MONTHS_PER_YEAR - priceCents(plan, "annual"))).toBeLessThanOrEqual(6);
      expect(equivalent).toBeLessThan(plan.monthlyCents);
    }
    expect(monthlyEquivalentCents(planById("starter")!)).toBe(2_417); // $290 / 12
  });

  it("charges the monthly price outright when the interval is monthly", () => {
    for (const plan of PLANS) {
      expect(priceCents(plan, "monthly")).toBe(plan.monthlyCents);
      expect(annualCents(plan.monthlyCents)).toBe(priceCents(plan, "annual"));
    }
  });
});

describe("price book", () => {
  it("exposes each plan once, by id", () => {
    const ids = PLANS.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(planById("pro")?.name).toBe("Pro");
    expect(planById("pro")?.monthlyCents).toBe(7_900);
    expect(planById("does-not-exist")).toBeUndefined();
  });

  it("marks only the contract plan as not self-serve", () => {
    expect(PLANS.filter((p) => p.contractOnly).map((p) => p.id)).toEqual(["agency"]);
  });

  it("prices every plan in whole cents and above zero", () => {
    for (const plan of PLANS) {
      expect(Number.isInteger(plan.monthlyCents)).toBe(true);
      expect(plan.monthlyCents).toBeGreaterThan(0);
    }
  });
});

describe("plan and interval guards", () => {
  it("accepts only plans in the book", () => {
    expect(isPlanId("starter")).toBe(true);
    expect(isPlanId("enterprise")).toBe(false);
    expect(isPlanId("")).toBe(false);
    expect(isPlanId(null)).toBe(false);
    expect(isPlanId("STARTER")).toBe(false);
  });

  it("accepts only the two billing intervals", () => {
    expect(isBillingInterval("monthly")).toBe(true);
    expect(isBillingInterval("annual")).toBe(true);
    expect(isBillingInterval("weekly")).toBe(false);
    expect(isBillingInterval(undefined)).toBe(false);
  });
});

describe("describeSelection", () => {
  it("names the plan and the period it is billed on", () => {
    expect(describeSelection(planById("agency")!, "annual")).toBe("Agency · $1,990/year, two months free");
    expect(describeSelection(planById("starter")!, "monthly")).toBe("Starter · $29/month");
  });
});

describe("packaged value unit", () => {
  it("prices access in cycles, with drafting credits as the meter", () => {
    expect(CREDITS_PER_CYCLE).toBe(15);
    expect(includedCycles(planById("starter")!)).toBe(10);
    expect(includedCycles(planById("pro")!)).toBe(40);
    expect(includedCycles(planById("agency")!)).toBe(133);
  });

  it("never promises more cycles than the included credits pay for", () => {
    for (const plan of PLANS) {
      expect(includedCycles(plan) * CREDITS_PER_CYCLE).toBeLessThanOrEqual(plan.creditsPerMonth);
    }
  });

  it("names the cycle allowance and the drafting credits together", () => {
    expect(describeAllowance(planById("starter")!)).toBe("10 cycles/mo · 150 drafting credits");
    expect(describeAllowance(planById("agency")!)).toBe("133 cycles/mo · 2,000 drafting credits");
  });
});

describe("formatUsd", () => {
  it("drops cents for whole dollars and keeps them otherwise", () => {
    expect(formatUsd(2_900)).toBe("$29");
    expect(formatUsd(29_000)).toBe("$290");
    expect(formatUsd(199_000)).toBe("$1,990");
    expect(formatUsd(1_990_000)).toBe("$19,900");
    expect(formatUsd(2_417)).toBe("$24.17");
    expect(formatUsd(123_456)).toBe("$1,234.56");
    expect(formatUsd(0)).toBe("$0");
    expect(formatUsd(5)).toBe("$0.05");
  });
});
