import { createHmac } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * Route-level tests for the platform's signed tool callback. The task a tool acts on comes from
 * the run's correlation context, never from the model's input, and without that context a
 * task-bound tool refuses instead of guessing.
 */

const SECRET = "route-test-signing-secret";

vi.mock("@/lib/env", () => ({ env: { AGENT_PLATFORM_SIGNING_SECRET: SECRET } }));

vi.mock("@/lib/agents/runtime/opencode/banyan-tools", () => {
  class ToolRefused extends Error {}
  return {
    ToolRefused,
    readContext: vi.fn(async (workspaceId: string) => `context for ${workspaceId}`),
    readResults: vi.fn(async (workspaceId: string) => `results for ${workspaceId}`),
    channelRules: vi.fn(async () => "rules"),
    recordNote: vi.fn(async () => ({ id: "fact_1", key: "note_1" })),
    proposeDraft: vi.fn(async () => ({ itemId: "item_1", checks: [] })),
    flagDraft: vi.fn(async () => ({ flags: 1 })),
    proposeChatPost: vi.fn(async () => ({ proposalId: "chat_1" })),
    proposeRecommendation: vi.fn(async () => ({ proposalId: "rec_1" })),
  };
});

const tools = await import("@/lib/agents/runtime/opencode/banyan-tools");
const { POST } = await import("@/app/api/agent-tools/route");

const CORRELATION = JSON.stringify({ taskId: "task_1", channel: "linkedin", format: "single", campaignId: "camp_1" });

function request(body: unknown, opts: { timestamp?: number; secret?: string } = {}): Request {
  const raw = JSON.stringify(body);
  const timestamp = opts.timestamp ?? Math.floor(Date.now() / 1000);
  const signature = createHmac("sha256", opts.secret ?? SECRET).update(`${timestamp}.${raw}`).digest("hex");
  return new Request("http://localhost/api/agent-tools", {
    method: "POST",
    body: raw,
    headers: { "content-type": "application/json", "x-cb-timestamp": String(timestamp), "x-cb-signature": signature },
  });
}

async function call(body: Record<string, unknown>, opts?: { timestamp?: number; secret?: string }) {
  const res = await POST(request(body, opts));
  const text = await res.text();
  let json: Record<string, unknown> | null = null;
  try {
    json = text ? (JSON.parse(text) as Record<string, unknown>) : null;
  } catch {
    json = null; // read tools answer in plain text on purpose
  }
  return { status: res.status, json, text };
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("POST /api/agent-tools task-bound tools", () => {
  it("records a note against the task in the correlation context, not a task id in the input", async () => {
    const res = await call({
      tenant: "ws_1",
      tool: "banyan_record_note",
      input: { taskId: "someone_elses_task", text: "Founders compare pricing pages before signing up.", provenance: "hypothesis" },
      correlationId: CORRELATION,
    });
    expect(res.status).toBe(200);
    expect(res.json).toEqual({ id: "fact_1", key: "note_1" });
    expect(tools.recordNote).toHaveBeenCalledTimes(1);
    expect(tools.recordNote).toHaveBeenCalledWith(
      "ws_1",
      "task_1",
      expect.objectContaining({ text: "Founders compare pricing pages before signing up.", provenance: "hypothesis" })
    );
  });

  it("passes the task's channel, format and campaign to the draft tool", async () => {
    const res = await call({
      tenant: "ws_1",
      tool: "banyan_propose_draft",
      input: { body: "A post body." },
      correlationId: CORRELATION,
    });
    expect(res.status).toBe(200);
    expect(res.json).toEqual({ itemId: "item_1", checks: [] });
    expect(tools.proposeDraft).toHaveBeenCalledWith(
      "ws_1",
      { taskId: "task_1", channel: "linkedin", format: "single", campaignId: "camp_1" },
      { body: "A post body." }
    );
  });

  it("reads channel rules for the correlated task", async () => {
    const res = await call({ tenant: "ws_1", tool: "banyan_channel_rules", correlationId: CORRELATION });
    expect(res.status).toBe(200);
    expect(res.text).toBe("rules");
    expect(res.json).toBeNull(); // the route answers read tools as plain text
    expect(tools.channelRules).toHaveBeenCalledWith("ws_1", expect.objectContaining({ taskId: "task_1", channel: "linkedin" }));
  });

  it("flags against the correlated task", async () => {
    const res = await call({
      tenant: "ws_1",
      tool: "banyan_flag",
      input: { kind: "unsupported_claim", excerpt: "ten thousand users", note: "Nothing records this." },
      correlationId: CORRELATION,
    });
    expect(res.status).toBe(200);
    expect(res.json).toEqual({ flags: 1 });
    expect(tools.flagDraft).toHaveBeenCalledWith("ws_1", expect.objectContaining({ taskId: "task_1" }), {
      kind: "unsupported_claim",
      excerpt: "ten thousand users",
      note: "Nothing records this.",
    });
  });

  it("refuses each task-bound tool when the run has no correlation context", async () => {
    const calls = [
      { tenant: "ws_1", tool: "banyan_record_note", input: { text: "A finding with provenance.", provenance: "hypothesis" } },
      { tenant: "ws_1", tool: "banyan_propose_draft", input: { body: "A post." } },
      { tenant: "ws_1", tool: "banyan_flag", input: { kind: "off_voice", excerpt: "yo", note: "Too casual." } },
      { tenant: "ws_1", tool: "banyan_channel_rules", input: {} },
    ];
    for (const body of calls) {
      const res = await call(body);
      expect(res.status).toBe(200);
      expect(String(res.json?.refused)).toMatch(/no Banyan task/i);
    }
    expect(tools.recordNote).not.toHaveBeenCalled();
    expect(tools.proposeDraft).not.toHaveBeenCalled();
    expect(tools.flagDraft).not.toHaveBeenCalled();
    expect(tools.channelRules).not.toHaveBeenCalled();
  });

  it("refuses when the correlation context is malformed or names no task", async () => {
    for (const correlationId of ["not json", JSON.stringify({ channel: "linkedin" }), JSON.stringify({ taskId: "" })]) {
      const res = await call({
        tenant: "ws_1",
        tool: "banyan_propose_draft",
        input: { body: "A post." },
        correlationId,
      });
      expect(res.status).toBe(200);
      expect(String(res.json?.refused)).toMatch(/no Banyan task/i);
    }
    expect(tools.proposeDraft).not.toHaveBeenCalled();
  });

  it("still serves the workspace-level read tools without a task", async () => {
    const context = await call({ tenant: "ws_2", tool: "banyan_read_context" });
    expect(context.status).toBe(200);
    expect(context.text).toBe("context for ws_2");
    expect(tools.readContext).toHaveBeenCalledWith("ws_2");

    const results = await call({ tenant: "ws_2", tool: "banyan_results" });
    expect(results.status).toBe(200);
    expect(results.text).toBe("results for ws_2");
    expect(tools.readResults).toHaveBeenCalledWith("ws_2");
  });

  it("rejects a bad or stale signature before any tool runs", async () => {
    const body = { tenant: "ws_1", tool: "banyan_record_note", input: {}, correlationId: CORRELATION };
    expect((await call(body, { secret: "wrong-secret" })).status).toBe(401);
    expect((await call(body, { timestamp: Math.floor(Date.now() / 1000) - 600 })).status).toBe(401);
    expect(tools.recordNote).not.toHaveBeenCalled();
  });

  it("refuses invalid tool input before calling the tool", async () => {
    const cases = [
      { tool: "banyan_record_note", input: { text: "A finding without provenance." }, refused: "text and provenance (hypothesis or external_observation) are required." },
      { tool: "banyan_propose_draft", input: {}, refused: "body is required." },
      { tool: "banyan_flag", input: { kind: "off_voice" }, refused: "kind, excerpt and note are required strings." },
    ];
    for (const body of cases) {
      const res = await call({ tenant: "ws_1", correlationId: CORRELATION, tool: body.tool, input: body.input });
      expect(res.status).toBe(200);
      expect(res.json).toEqual({ refused: body.refused });
    }
    expect(tools.recordNote).not.toHaveBeenCalled();
    expect(tools.proposeDraft).not.toHaveBeenCalled();
    expect(tools.flagDraft).not.toHaveBeenCalled();
  });
});
