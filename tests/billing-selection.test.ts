import { describe, it, expect } from "vitest";
import { readStoredSelection, selectionSummary } from "@/lib/billing/selection";

/**
 * Stored billing columns are plain text and predate this feature, so a read has
 * to reject anything that is not a real plan instead of handing the UI a
 * selection it cannot price.
 */
describe("readStoredSelection", () => {
  const at = new Date("2026-11-29T09:00:00.000Z");

  it("returns a valid selection with an ISO timestamp", () => {
    expect(readStoredSelection({ billingPlan: "pro", billingInterval: "annual", billingSelectedAt: at })).toEqual({
      plan: "pro",
      interval: "annual",
      selectedAt: "2026-11-29T09:00:00.000Z",
    });
  });

  it("treats a null timestamp as an unknown selection date, not a failure", () => {
    expect(readStoredSelection({ billingPlan: "starter", billingInterval: "monthly", billingSelectedAt: null })).toEqual({
      plan: "starter",
      interval: "monthly",
      selectedAt: null,
    });
  });

  it("returns null when nothing has been chosen", () => {
    expect(readStoredSelection({ billingPlan: null, billingInterval: null, billingSelectedAt: null })).toBeNull();
  });

  it("returns null for a plan that is not in the price book", () => {
    expect(readStoredSelection({ billingPlan: "enterprise", billingInterval: "annual", billingSelectedAt: at })).toBeNull();
    expect(readStoredSelection({ billingPlan: "", billingInterval: "monthly", billingSelectedAt: at })).toBeNull();
  });

  it("returns null for an unknown interval rather than guessing monthly", () => {
    expect(readStoredSelection({ billingPlan: "starter", billingInterval: "weekly", billingSelectedAt: at })).toBeNull();
    expect(readStoredSelection({ billingPlan: "starter", billingInterval: null, billingSelectedAt: at })).toBeNull();
  });
});

describe("selectionSummary", () => {
  it("reads out the plan and the price it is charged at", () => {
    expect(selectionSummary({ plan: "starter", interval: "annual", selectedAt: null })).toBe("Starter · $290/year, two months free");
    expect(selectionSummary({ plan: "pro", interval: "monthly", selectedAt: null })).toBe("Pro · $79/month");
  });

  it("has nothing to say when no plan is stored", () => {
    expect(selectionSummary(null)).toBeNull();
  });
});
