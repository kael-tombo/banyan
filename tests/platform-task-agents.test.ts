import { beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { recordAgentRun } from "@/lib/model/router";

/**
 * Planning, research and drafting run on whichever runtime the deployment selects. These
 * tests select the platform and prove each task agent reaches it with the Banyan task in
 * its context and comes back parsed, labelled as served by the platform.
 */

const platform = vi.hoisted(() => ({ runs: [] as { agent: string; taskId?: string; brief: string; context?: Record<string, string>; runId: string }[] }));

vi.mock("@/lib/agents/runtime/select", () => ({
  currentRuntimeSelection: () => ({ runtime: "platform", reason: "" }),
}));

vi.mock("@/lib/model/router", () => ({
  checkRunQuota: vi.fn(async () => ({ allowed: true })),
  recordAgentRun: vi.fn(async () => {}),
}));

vi.mock("@/lib/activity", () => ({ recordActivity: vi.fn(async () => {}) }));

vi.mock("@/lib/agents/runtime/platform/client", () => ({
  runPlatformAgent: vi.fn(async (args: { agent: string; taskId?: string; brief: string; context?: Record<string, string>; runId: string }) => {
    platform.runs.push(args);
    const answers: Record<string, string> = {
      planner: JSON.stringify({ summary: "Test the landing page claim.", missingInfo: ["price"] }),
      researcher: JSON.stringify({ questions: ["Who buys?"], hypothesisAngles: ["price-sensitive founders"], sourcesNeeded: ["pricing page"] }),
      writer: "Saved.",
      critic: "Reviewed.",
    };
    return {
      status: "completed",
      answer: answers[args.agent] ?? "",
      deferredReason: null,
      inputTokens: 12,
      outputTokens: 8,
      steps: 1,
      sessionRef: "run_1",
      latencyMs: 5,
    };
  }),
}));

vi.mock("@/lib/agents/runtime/opencode/banyan-tools", () => ({
  findTaskDraft: vi.fn(async () => ({ id: "item_1", body: "A draft body.", checks: "[]" })),
  addCriticFlag: vi.fn(async () => {}),
  // The platform run itself records no proposals list; the count comes from what the task stored.
  countTaskNotes: vi.fn(async () => 3),
}));

const { planWithAgent } = await import("@/lib/agents/runtime/opencode/planner");
const { researchWithAgent } = await import("@/lib/agents/runtime/opencode/research");
const { draftWithAgents } = await import("@/lib/agents/runtime/opencode/drafting");

const planSchema = z.object({ summary: z.string(), missingInfo: z.array(z.string()) });
const researchSchema = z.object({ questions: z.array(z.string()) });

beforeEach(() => {
  vi.clearAllMocks();
  platform.runs.length = 0;
});

describe("task agents on the platform runtime", () => {
  it("plans on the platform and keeps the plan parseable", async () => {
    const plan = await planWithAgent({ workspaceId: "ws_1", taskId: "task_plan", attempt: 1, goalAndContext: "goal", schema: planSchema });
    expect(plan).toMatchObject({ ok: true, data: { summary: "Test the landing page claim." } });
    if (plan.ok !== true) throw new Error("expected a plan");
    expect(plan.label).toContain("Central-brain platform");
    expect(platform.runs[0]).toMatchObject({ agent: "planner", taskId: "task_plan", runId: "task_plan:attempt-1" });
    expect(recordAgentRun).toHaveBeenCalledWith(expect.objectContaining({ runtime: "platform", purpose: "plan_draft" }));
    // The platform roster has no ask tool, so the brief asks for missingInfo instead.
    expect(platform.runs[0]!.brief).not.toMatch(/banyan_ask_founder/);
    expect(platform.runs[0]!.brief).toMatch(/missingInfo/);
  });

  it("researches on the platform and keeps the brief parseable", async () => {
    const research = await researchWithAgent({ workspaceId: "ws_1", taskId: "task_research", attempt: 1, context: "facts", schema: researchSchema });
    expect(research).toMatchObject({ ok: true, data: { questions: ["Who buys?"] }, notes: 3 });
    if (research.ok !== true) throw new Error("expected research");
    expect(research.label).toContain("Central-brain platform");
    expect(platform.runs[0]).toMatchObject({ agent: "researcher", taskId: "task_research" });
  });

  it("drafts on the platform: the writer saves and the critic reviews the same task", async () => {
    const draft = await draftWithAgents({ workspaceId: "ws_1", taskId: "task_draft", attempt: 1, channel: "linkedin", format: "single", campaignId: null, context: "facts" });
    expect(draft).toMatchObject({ ok: true, itemId: "item_1", reviewed: true });
    if (draft.ok !== true) throw new Error("expected a draft");
    expect(draft.label).toContain("Central-brain platform");
    expect(platform.runs.map((r) => r.agent)).toEqual(["writer", "critic"]);
    expect(platform.runs[0]).toMatchObject({ taskId: "task_draft", context: { channel: "linkedin", format: "single" } });
    expect(platform.runs[1]!.runId).toBe("task_draft:attempt-1-critic");
  });
});
