import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * The commander turn through the platform runtime: the same quota gate, one
 * ledger row with runtime `platform`, and a reason instead of a throw on any
 * failure so the route serves the records-based template reply.
 */

const state = vi.hoisted(() => ({
  run: null as null | { status: "completed" | "failed"; answer: string; inputTokens: number; outputTokens: number; steps: number; sessionRef: string | null; latencyMs: number } | Error,
  recorded: [] as Record<string, unknown>[],
  quota: { allowed: true, reason: null as string | null, remaining: 5 },
}));

vi.mock("@/lib/model/router", () => ({
  checkRunQuota: vi.fn(async () => state.quota),
  recordAgentRun: vi.fn(async (row: Record<string, unknown>) => {
    state.recorded.push(row);
    return "row";
  }),
}));
vi.mock("@/lib/agents/runtime/platform/client", () => ({
  runCommanderOnPlatform: vi.fn(async () => {
    if (state.run instanceof Error) throw state.run;
    return state.run;
  }),
}));

import { chatWithAgent } from "@/lib/agents/runtime/opencode/chat";

const PLATFORM = { runtime: "platform" as const, reason: "test" };
const ok = (over: Record<string, unknown> = {}) => ({
  status: "completed" as const,
  answer: "Two drafts still wait at the approval gate.",
  inputTokens: 1200,
  outputTokens: 90,
  steps: 2,
  sessionRef: "run_1",
  latencyMs: 3400,
  ...over,
});

beforeEach(() => {
  state.run = ok();
  state.recorded = [];
  state.quota = { allowed: true, reason: null, remaining: 5 };
});

describe("chatWithAgent on the platform runtime", () => {
  it("labels the answer and records the tokens as a platform run", async () => {
    const r = await chatWithAgent({ workspaceId: "ws_1", content: "what is waiting?" }, PLATFORM);
    expect(r).toMatchObject({ ok: true, answer: "Two drafts still wait at the approval gate.", label: "Central-brain platform commander" });
    expect(state.recorded[0]).toMatchObject({ workspaceId: "ws_1", runtime: "platform", purpose: "chat", ok: true });
  });

  it("returns the stop reason and records the failed run", async () => {
    state.run = ok({ status: "failed", answer: "No permitted runtime for this work." });
    const r = await chatWithAgent({ workspaceId: "ws_1", content: "hello" }, PLATFORM);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toMatch(/No permitted runtime/);
    expect(state.recorded[0]).toMatchObject({ runtime: "platform", ok: false });
  });

  it("returns a reason, never a throw, when the platform cannot be reached", async () => {
    state.run = new Error("connect ECONNREFUSED");
    const r = await chatWithAgent({ workspaceId: "ws_1", content: "hello" }, PLATFORM);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toMatch(/platform runtime failed/);
  });

  it("still spends nothing when the quota is exhausted", async () => {
    state.quota = { allowed: false, reason: "Daily model quota reached.", remaining: 0 };
    const r = await chatWithAgent({ workspaceId: "ws_1", content: "hello" }, PLATFORM);
    expect(r).toEqual({ ok: false, reason: "Daily model quota reached." });
    expect(state.recorded).toHaveLength(0);
  });
});
