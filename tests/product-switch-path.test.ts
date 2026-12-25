import { describe, expect, it } from "vitest";
import { productSwitchPath } from "@/lib/navigation/product-switch";

describe("productSwitchPath", () => {
  it("keeps a product-scoped section", () => {
    expect(productSwitchPath("/app/campaigns")).toBe("/app/campaigns");
    expect(productSwitchPath("/app/content")).toBe("/app/content");
    expect(productSwitchPath("/app/analytics")).toBe("/app/analytics");
  });

  it("drops record-level URLs that belong to the previous workspace", () => {
    expect(productSwitchPath("/app/content/content_123")).toBe("/app/content");
    expect(productSwitchPath("/app/campaigns/campaign_123")).toBe("/app/campaigns");
    expect(productSwitchPath("/app/cycles/goal_123")).toBe("/app/cycles");
  });

  it("sends organization and system pages home", () => {
    expect(productSwitchPath("/app/organization")).toBe("/app");
    expect(productSwitchPath("/app/settings")).toBe("/app");
    expect(productSwitchPath("/app/connections")).toBe("/app");
    expect(productSwitchPath("/app")).toBe("/app");
    expect(productSwitchPath(null)).toBe("/app");
  });
});
