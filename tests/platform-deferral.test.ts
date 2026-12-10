import { describe, expect, it, vi } from "vitest";
import { deferralReason, runPlatformAgent, type PlatformClient } from "@/lib/agents/runtime/platform/client";

/**
 * A platform run can be deferred (every permitted route closed, an allowance
 * spent) without failing. Waiting out Banyan's timeout would hold the task for
 * nothing, so the poller reads the run's events and returns the reason at once.
 */

const runView = (over: Record<string, unknown> = {}) => ({
  id: "run_1",
  status: "running" as const,
  error: null as string | null,
  usage: { inputTokens: 0, outputTokens: 0, costUsd: null },
  steps: [] as { stepId: string; status: string; output: unknown; error: string | null }[],
  ...over,
});

function fakeClient(opts: { events: { id: number; type: string; data: Record<string, unknown> }[]; run?: ReturnType<typeof runView> }) {
  const calls = { started: [] as { workflow: string; workspaceId: string; brief: string; context?: Record<string, string>; idempotencyKey?: string }[], getRun: 0, cancel: 0 };
  const client = {
    pollMs: 1,
    register: vi.fn(async () => {}),
    startRun: vi.fn(async (args: { workflow: string; workspaceId: string; brief: string; context?: Record<string, string>; idempotencyKey?: string }) => {
      calls.started.push(args);
      return runView();
    }),
    listEvents: vi.fn(async () => ({ events: opts.events })),
    getRun: vi.fn(async () => {
      calls.getRun += 1;
      return opts.run ?? runView();
    }),
    cancelRun: vi.fn(async () => {
      calls.cancel += 1;
    }),
  } as unknown as PlatformClient;
  return { client, calls };
}

describe("runPlatformAgent on a deferred run", () => {
  it("returns the deferral reason immediately and cancels, without polling the run again", async () => {
    const { client, calls } = fakeClient({
      events: [{ id: 7, type: "step.deferred", data: { reason: "Every permitted route is closed. pool opencode-go: allowance spent, reopens in 26h." } }],
    });
    const started = Date.now();
    const run = await runPlatformAgent({ workspaceId: "ws_1", agent: "planner", brief: "plan it", taskId: "task_1", runId: "task_1:attempt-1" }, client);
    expect(Date.now() - started).toBeLessThan(1000);
    expect(run.status).toBe("failed");
    expect(run.deferredReason).toContain("allowance spent");
    expect(run.answer).toMatch(/deferred this run/);
    expect(calls.cancel).toBe(1);
    expect(calls.getRun).toBe(0);
  });

  it("turns a closed pool into a reason with the pool's name", async () => {
    const { client } = fakeClient({ events: [{ id: 1, type: "pool.closed", data: { pool: "opencode-go", reopensInSeconds: 95_400 } }] });
    const run = await runPlatformAgent({ workspaceId: "ws_1", agent: "researcher", brief: "research", taskId: "task_1", runId: "task_1:attempt-1" }, client);
    expect(run.deferredReason).toMatch(/opencode-go/);
    expect(run.deferredReason).toMatch(/26h|27h/);
  });

  it("forwards the task context to the platform, never a model-supplied id", async () => {
    const done = runView({ status: "succeeded", steps: [{ stepId: "writer", status: "succeeded", output: "Saved.", error: null }] });
    const { client, calls } = fakeClient({ events: [], run: done });
    await runPlatformAgent(
      { workspaceId: "ws_1", agent: "writer", brief: "write", taskId: "task_9", context: { channel: "x", format: "single" }, runId: "task_9:attempt-1" },
      client
    );
    expect(calls.started[0]).toMatchObject({ workflow: "banyan-write", workspaceId: "ws_1" });
    expect(calls.started[0]!.context).toEqual({ channel: "x", format: "single", taskId: "task_9" });
    expect(calls.started[0]!.idempotencyKey).toBe("banyan:ws_1:task_9:attempt-1:writer");
  });

  it("still completes normally when no deferral event appears", async () => {
    const done = runView({
      status: "succeeded",
      steps: [{ stepId: "planner", status: "succeeded", output: '{"summary":"ok"}', error: null }],
      usage: { inputTokens: 10, outputTokens: 5, costUsd: 0.001 },
    });
    const { client, calls } = fakeClient({ events: [], run: done });
    const run = await runPlatformAgent({ workspaceId: "ws_1", agent: "planner", brief: "plan it", taskId: "task_1", runId: "task_1:attempt-1" }, client);
    expect(run).toMatchObject({ status: "completed", answer: '{"summary":"ok"}', deferredReason: null, inputTokens: 10, outputTokens: 5 });
    expect(calls.cancel).toBe(0);
  });
});

describe("deferralReason", () => {
  it("ignores unrelated events and returns null", () => {
    expect(deferralReason([{ id: 1, type: "attempt.started", data: {} }, { id: 2, type: "tool.called", data: {} }])).toBeNull();
  });
});
