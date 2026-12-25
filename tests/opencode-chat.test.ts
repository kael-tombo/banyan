import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * The command-center chat turn as an agent run (R6, first slice): one session
 * per workspace chat kept across turns, one quota unit per turn, and a reason
 * instead of a throw on every failure. The route serves the records-based
 * template reply with the reason; this pins the returns.
 */

const runs = vi.hoisted(() => ({
  next: null as unknown,
  task: {} as { agent: string; runId: string; followUp: string; taskId: string },
  quota: { allowed: true, reason: null as string | null, remaining: 5 },
}));

vi.mock("@/lib/model/router", () => ({
  checkRunQuota: vi.fn(async () => runs.quota),
  recordAgentRun: vi.fn(async () => "row"),
}));
vi.mock("@/lib/agents/runtime/opencode/agent-task", () => ({
  runAgentTask: vi.fn(async (args: { agent: string; runId: string; followUp: string; taskId: string }) => {
    runs.task = args;
    const next = runs.next;
    if (next instanceof Error) throw next;
    return next;
  }),
  incidentReason: (r: { stopped: string | null; summary: string }) =>
    r.stopped ? "it reached its token budget" : "it ended without an answer",
  modelsOf: () => "anthropic/claude-haiku-5-5",
}));

import { chatWithAgent } from "@/lib/agents/runtime/opencode/chat";

const OPENCODE = { runtime: "opencode" as const, reason: "test" };

const completed = (over: Record<string, unknown> = {}) => ({
  status: "completed",
  stopped: null,
  summary: "Signups are up 12%, and 2 drafts wait at the approval gate.",
  proposals: [],
  latencyMs: 12,
  sessionRef: "worker-a:ses_chat",
  ...over,
});

beforeEach(() => {
  runs.next = null;
  runs.task = {} as never;
  runs.quota = { allowed: true, reason: null, remaining: 5 };
});

describe("chatWithAgent (R6)", () => {
  it("runs one session per workspace chat: the turn is the follow-up, the answer comes back labelled", async () => {
    runs.next = completed();
    const r = await chatWithAgent({ workspaceId: "ws_1", content: "Why did signups slow down?" }, OPENCODE);
    expect(r).toMatchObject({
      ok: true,
      answer: "Signups are up 12%, and 2 drafts wait at the approval gate.",
      label: "OpenCode commander agent (anthropic/claude-haiku-5-5)",
      sessionRef: "worker-a:ses_chat",
      notes: 0,
    });
    // The session id derives from the workspace, not the turn, so turn two keeps the first turn's reads.
    expect(runs.task).toMatchObject({ agent: "commander", runId: "chat", taskId: "chat-ws_1", followUp: "Why did signups slow down?" });
  });

  it("refuses the turn at the quota gate without starting anything", async () => {
    runs.quota = { allowed: false, reason: "Daily managed-model quota reached.", remaining: 0 };
    const r = await chatWithAgent({ workspaceId: "ws_1", content: "hello" }, OPENCODE);
    expect(r).toMatchObject({ ok: false, reason: /quota reached/i });
  });

  it("returns the stop reason instead of throwing, so the route serves the template and nothing more is spent", async () => {
    runs.next = completed({ status: "budget_exhausted", stopped: "budget", summary: "" });
    const r = await chatWithAgent({ workspaceId: "ws_1", content: "hello" }, OPENCODE);
    expect(r).toMatchObject({ ok: false, reason: /commander agent stopped.*token budget/ });
  });

  it("says so when the agent ended without an answer", async () => {
    runs.next = completed({ summary: "" });
    const r = await chatWithAgent({ workspaceId: "ws_1", content: "hello" }, OPENCODE);
    expect(r).toMatchObject({ ok: false, reason: /ended without an answer/ });
  });

  it("a runtime failure returns a reason, never a throw", async () => {
    runs.next = new Error("host down");
    const r = await chatWithAgent({ workspaceId: "ws_1", content: "hello" }, OPENCODE);
    expect(r).toMatchObject({ ok: false });
    expect((r as { reason: string }).reason).toContain("runtime");
  });
});
