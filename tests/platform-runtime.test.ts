import { describe, expect, it } from "vitest";
import { PLATFORM_AGENTS, PLATFORM_CHAT_WORKFLOW, PLATFORM_COMMANDER, PLATFORM_TOOL_DEFS, PLATFORM_WORKFLOWS, PlatformClient, contentVersion } from "@/lib/agents/runtime/platform/client";

/**
 * The platform runtime's registration is the contract with the central-brain
 * agent platform: the platform refuses tool names over 56 characters or an
 * agent naming a tool it does not know, and the commander may only propose.
 */

describe("platform registration", () => {
  it("registers every tool once, with a provider-safe name and a schema", () => {
    const names = PLATFORM_TOOL_DEFS.map((t) => t.name);
    expect(new Set(names).size).toBe(names.length);
    for (const tool of PLATFORM_TOOL_DEFS) {
      expect(tool.name).toMatch(/^[a-z][a-z0-9_]{0,55}$/);
      expect(tool.description.length).toBeGreaterThan(20);
      expect(tool.inputSchema).toMatchObject({ type: "object" });
      expect(["read", "propose"]).toContain(tool.kind);
    }
  });

  it("describes the two proposal tools with their required inputs", () => {
    const post = PLATFORM_TOOL_DEFS.find((t) => t.name === "banyan_propose_post")!;
    const rec = PLATFORM_TOOL_DEFS.find((t) => t.name === "banyan_propose_recommendation")!;
    expect(post.inputSchema.required).toEqual(["channel", "format", "body"]);
    expect(rec.inputSchema.required).toEqual(["title", "rationale", "evidence"]);
    expect(post.kind).toBe("propose");
    expect(rec.kind).toBe("propose");
  });

  it("grants the commander its read tools and only the two propose tools", () => {
    expect(PLATFORM_COMMANDER.tier).toBe("strong");
    expect(PLATFORM_COMMANDER.tools).toEqual([
      "banyan_read_context",
      "banyan_results",
      "banyan_propose_post",
      "banyan_propose_recommendation",
    ]);
    for (const tool of PLATFORM_COMMANDER.tools) expect(PLATFORM_TOOL_DEFS.map((t) => t.name)).toContain(tool);
    expect(PLATFORM_COMMANDER.instructions).toMatch(/cannot publish, schedule, approve or spend/i);
  });

  it("points every registered tool at the signed callback endpoint", async () => {
    const calls: { method: string; path: string; body: Record<string, unknown> }[] = [];
    const fetchImpl = (async (input: string | URL | Request, init?: RequestInit) => {
      const url = new URL(String(input));
      calls.push({ method: init?.method ?? "GET", path: url.pathname, body: JSON.parse(String(init?.body ?? "{}")) as Record<string, unknown> });
      return new Response("{}", { status: 200, headers: { "content-type": "application/json" } });
    }) as unknown as typeof fetch;

    await new PlatformClient({ baseUrl: "https://platform.test", apiKey: "test-key", fetchImpl }).register();

    const tools = calls.filter((c) => c.method === "PUT" && c.path.startsWith("/v1/tools/"));
    expect(tools.map((c) => c.body.name)).toEqual(PLATFORM_TOOL_DEFS.map((t) => t.name));
    for (const tool of tools) expect(tool.body.endpoint).toEqual(expect.stringMatching(/\/api\/agent-tools$/));
    expect(calls.filter((c) => c.path.startsWith("/v1/agents/"))).toHaveLength(PLATFORM_AGENTS.length);
    expect(calls.filter((c) => c.path.startsWith("/v1/workflows/"))).toHaveLength(PLATFORM_WORKFLOWS.length);
  });

  it("runs the commander through one chat workflow", () => {
    expect(PLATFORM_CHAT_WORKFLOW.steps).toEqual([{ id: "commander", agent: { id: "banyan-commander", version: PLATFORM_COMMANDER.version } }]);
  });

  it("gives a changed definition a new version, so the platform's immutable versions never conflict", async () => {
    const { version, ...definition } = PLATFORM_COMMANDER;
    expect(contentVersion(definition)).toBe(version);
    expect(contentVersion({ ...definition, instructions: definition.instructions + " " })).not.toBe(version);
    for (const d of [...PLATFORM_AGENTS, ...PLATFORM_WORKFLOWS]) {
      expect(Number.isInteger(d.version) && d.version >= 1 && d.version <= 2 ** 31 - 1).toBe(true);
    }

    // A platform that already holds an older commander under version 1, with the platform's own rule.
    const stored = new Map([["/v1/agents/banyan-commander/versions/1", "older wording"]]);
    const runs: unknown[] = [];
    const fetchImpl = (async (input: string | URL | Request, init?: RequestInit) => {
      const path = new URL(String(input)).pathname;
      const body = String(init?.body);
      if (path === "/v1/runs") runs.push((JSON.parse(body) as { workflow: unknown }).workflow);
      const conflict = path.includes("/versions/") && stored.has(path) && stored.get(path) !== body;
      if (!conflict) stored.set(path, body);
      return new Response(conflict ? '{"error":"different content"}' : "{}", { status: conflict ? 409 : 200 });
    }) as unknown as typeof fetch;
    const client = new PlatformClient({ baseUrl: "https://platform.test", apiKey: "test-key", fetchImpl });
    await client.register();
    await client.register();
    await client.startRun({ workflow: "banyan-chat", workspaceId: "ws", brief: "hi" });
    expect(runs).toEqual([{ id: "banyan-chat", version: PLATFORM_CHAT_WORKFLOW.version }]);
    expect(stored.has(`/v1/workflows/banyan-chat/versions/${PLATFORM_CHAT_WORKFLOW.version}`)).toBe(true);
  });

  it("registers the planner, researcher, writer and critic with the tools their briefs name", () => {
    const byId = Object.fromEntries(PLATFORM_AGENTS.map((a) => [a.id, a]));
    expect(Object.keys(byId).sort()).toEqual(["banyan-commander", "banyan-critic", "banyan-planner", "banyan-researcher", "banyan-writer"]);
    expect(byId["banyan-planner"].tools).toEqual(["banyan_read_context", "banyan_results"]);
    expect(byId["banyan-researcher"].tools).toContain("banyan_record_note");
    expect(byId["banyan-writer"].tools).toEqual(["banyan_read_context", "banyan_channel_rules", "banyan_propose_draft"]);
    expect(byId["banyan-critic"].tools).toContain("banyan_flag");
    const registered = new Set(PLATFORM_TOOL_DEFS.map((t) => t.name));
    for (const a of PLATFORM_AGENTS) for (const t of a.tools) expect(registered).toContain(t);
    for (const a of PLATFORM_AGENTS) expect(a.instructions).toMatch(/cannot publish, schedule, approve or spend/i);
  });

  it("gives every agent a one-step workflow and no workflow names an unregistered agent", () => {
    const agents = new Set(PLATFORM_AGENTS.map((a) => a.id));
    for (const w of PLATFORM_WORKFLOWS) {
      expect(w.steps).toHaveLength(1);
      expect(agents).toContain(w.steps[0]!.agent.id);
    }
    expect(PLATFORM_WORKFLOWS.map((w) => w.id).sort()).toEqual(["banyan-chat", "banyan-plan", "banyan-research", "banyan-review", "banyan-write"]);
  });
});
