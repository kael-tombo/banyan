import { describe, expect, it } from "vitest";
import { resolveRuntimeSelection } from "@/lib/agents/runtime/select";

/**
 * ADR-006's fallback rule as a tested decision (ADR-007 decision 5):
 * requesting a runtime before it is usable degrades to `direct` with a
 * labelled reason — never silently, never a crash.
 */

describe("resolveRuntimeSelection", () => {
  it("serves direct by default and says so", () => {
    const s = resolveRuntimeSelection({ agentRuntime: "direct", opencodeAvailable: false, strongModelConfigured: false, platformConfigured: false });
    expect(s.runtime).toBe("direct");
    expect(s.reason).toMatch(/direct/i);
  });

  it("degrades to direct with a labelled reason on a Node too old for the embedded runtime", () => {
    const s = resolveRuntimeSelection({ agentRuntime: "opencode", opencodeAvailable: false, strongModelConfigured: true, platformConfigured: false });
    expect(s.runtime).toBe("direct");
    expect(s.reason).toMatch(/Node 24/);
    expect(s.reason).toMatch(/degradation/);
  });

  it("degrades to direct when the strong tier is missing", () => {
    const s = resolveRuntimeSelection({ agentRuntime: "opencode", opencodeAvailable: true, strongModelConfigured: false, platformConfigured: false });
    expect(s.runtime).toBe("direct");
    expect(s.reason).toMatch(/AGENT_MODEL_STRONG/);
  });

  it("selects opencode only when it is requested, built and configured", () => {
    const s = resolveRuntimeSelection({ agentRuntime: "opencode", opencodeAvailable: true, strongModelConfigured: true, platformConfigured: false });
    expect(s.runtime).toBe("opencode");
  });

  it("selects the platform when its URL, key and signing secret are set, with no Node constraint", () => {
    const s = resolveRuntimeSelection({ agentRuntime: "platform", opencodeAvailable: false, strongModelConfigured: false, platformConfigured: true });
    expect(s.runtime).toBe("platform");
    expect(s.reason).toMatch(/platform/i);
  });

  it("degrades to direct, labelled, when the platform is requested but not configured", () => {
    const s = resolveRuntimeSelection({ agentRuntime: "platform", opencodeAvailable: true, strongModelConfigured: true, platformConfigured: false });
    expect(s.runtime).toBe("direct");
    expect(s.reason).toMatch(/AGENT_PLATFORM_/);
    expect(s.reason).toMatch(/degradation/);
  });

  it("always carries a reason a founder could read (no silent selection)", () => {
    for (const agentRuntime of ["direct", "opencode", "platform"] as const) {
      for (const opencodeAvailable of [false, true]) {
        for (const strongModelConfigured of [false, true]) {
          for (const platformConfigured of [false, true]) {
            const s = resolveRuntimeSelection({ agentRuntime, opencodeAvailable, strongModelConfigured, platformConfigured });
            expect(s.reason.length).toBeGreaterThan(10);
          }
        }
      }
    }
  });
});
