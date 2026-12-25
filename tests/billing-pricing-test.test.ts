import { describe, it, expect } from "vitest";
import { planById } from "@/lib/billing/plans";
import {
  MODEL_STARTER_ARM_CENTS,
  STARTER_TEST_ARMS,
  STARTER_TEST_ARMS_CENTS,
  modelUsesUnlistedArm,
  starterMrr,
} from "@/lib/billing/pricing-test";

/**
 * The price book says $29 for Starter; the financial model plans on $49. Both
 * are deliberate: $29 is the list price, $49 is the middle arm of the landing
 * test, and the model uses the arm until the test decides. These tests pin the
 * gap so neither side can quietly drift into the other.
 */
describe("Starter price test versus the price book", () => {
  it("harmonises the first arm with the published list price", () => {
    expect(planById("starter")!.monthlyCents).toBe(2_900);
    expect(STARTER_TEST_ARMS_CENTS[0]).toBe(2_900);
  });

  it("keeps $29/$49/$79 as the three arms, in order", () => {
    expect(STARTER_TEST_ARMS_CENTS).toEqual([2_900, 4_900, 7_900]);
    expect(STARTER_TEST_ARMS).toHaveLength(3);
    for (const arm of STARTER_TEST_ARMS) expect(arm.role.trim().length).toBeGreaterThan(0);
  });

  it("has the model on the middle arm, which the book does not charge", () => {
    expect(MODEL_STARTER_ARM_CENTS).toBe(STARTER_TEST_ARMS_CENTS[1]);
    expect(modelUsesUnlistedArm(planById("starter")!.monthlyCents)).toBe(true);
    expect(modelUsesUnlistedArm(4_900)).toBe(false);
  });

  it("quantifies what the gap is worth at the modelled 40 paying customers", () => {
    const mrr = STARTER_TEST_ARMS_CENTS.map((cents) => starterMrr(40, cents));
    expect(mrr).toEqual([1_160, 1_960, 3_160]);
    expect(mrr[1]).toBeGreaterThan(mrr[0]);
    expect(mrr[1]).toBeLessThan(mrr[2]);
  });

  it("scales with the cohort, so a changed paid count moves every arm", () => {
    expect(starterMrr(0, 4_900)).toBe(0);
    expect(starterMrr(100, 2_900)).toBe(2_900);
  });
});
