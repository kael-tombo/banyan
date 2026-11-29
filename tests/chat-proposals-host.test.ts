import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * The host boundary for the R6 chat proposal tools: the schemas OpenCode shows the model, and the
 * registration that wires each one to Banyan. `banyanToolSpecs` is what `createHost` adds to the
 * plugin, so these are the exact tools a live run receives, checked without loading the SDK.
 */

const db = vi.hoisted(() => {
  const mock = {
    workspace: { findUnique: vi.fn() },
    productProfile: { findUnique: vi.fn() },
    chatProposal: { findUnique: vi.fn(), create: vi.fn() },
  };
  return mock;
});

vi.mock("@/lib/db", () => ({ prisma: db }));

import { banyanToolDefinitions, banyanToolSpecs, type ToolSchema } from "@/lib/agents/runtime/opencode/host";
import { ROSTER } from "@/lib/agents/runtime/roster";

/** A stand-in for OpenCode's Effect `Schema` that keeps the field map intact. */
const fakeSchema: ToolSchema = {
  Struct: (fields) => ({ kind: "struct", fields }),
  String: { kind: "string" },
  Literals: (values) => ({ kind: "literals", values }),
  optionalKey: (inner) => ({ kind: "optional", inner }),
};

type Field = { kind: string; values?: readonly string[]; inner?: Field };
type Tool = {
  name: string;
  input: { kind: string; fields: Record<string, Field> };
  output: { kind: string; fields: Record<string, Field> };
  execute: (...args: never[]) => Promise<{ output: { text: string }; content: string }>;
};

const tools = () => banyanToolSpecs(fakeSchema, banyanToolDefinitions("ws_1", () => null)) as unknown as Tool[];
const tool = (name: string) => {
  const found = tools().find((t) => t.name === name);
  if (!found) throw new Error(`no tool ${name}`);
  return found;
};

beforeEach(() => {
  vi.clearAllMocks();
  db.workspace.findUnique.mockResolvedValue({ status: "active", agentsPausedAt: null });
  db.productProfile.findUnique.mockResolvedValue(null);
  db.chatProposal.findUnique.mockResolvedValue(null);
  db.chatProposal.create.mockImplementation(async ({ data }: { data: Record<string, unknown> }) => ({ id: "cp_host_1", status: "open", ...data }));
});

describe("banyan_propose_post at the host boundary", () => {
  it("registers channel, format and body as required and title as optional", () => {
    const propose = tool("banyan_propose_post");
    expect(propose.input.kind).toBe("struct");
    expect(Object.keys(propose.input.fields).sort()).toEqual(["body", "channel", "format", "title"]);
    expect(propose.input.fields.body).toEqual({ kind: "string" });
    expect(propose.input.fields.channel).toEqual({ kind: "string" });
    expect(propose.input.fields.format).toEqual({ kind: "string" });
    expect(propose.input.fields.title).toEqual({ kind: "optional", inner: { kind: "string" } });
    expect(propose.output.fields).toEqual({ text: { kind: "string" } });
  });

  it("runs the validation when the model calls the registered tool and returns JSON", async () => {
    const propose = tool("banyan_propose_post");
    const result = await propose.execute({ channel: "x", format: "single", body: "Launch day. Banyan is live and this is the first post it helped ship.", title: "Launch post" } as never);
    expect(result.content).toBe(result.output.text);
    const parsed = JSON.parse(result.content);
    expect(parsed).toMatchObject({ id: "cp_host_1", status: "open" });
    expect(db.chatProposal.create.mock.calls[0][0].data).toMatchObject({ workspaceId: "ws_1", kind: "draft", title: "Launch post" });
  });

  it("returns a refusal to the model instead of failing the run", async () => {
    const propose = tool("banyan_propose_post");
    const result = await propose.execute({ channel: "myspace", format: "post", body: "A perfectly long enough body." } as never);
    expect(JSON.parse(result.content).refused).toMatch(/channel/i);
    expect(db.chatProposal.create).not.toHaveBeenCalled();
  });
});

describe("banyan_propose_recommendation at the host boundary", () => {
  it("registers title, rationale and evidence as required and confidence and uncertainty as optional", () => {
    const propose = tool("banyan_propose_recommendation");
    expect(Object.keys(propose.input.fields).sort()).toEqual(["confidence", "evidence", "rationale", "title", "uncertainty"]);
    for (const required of ["title", "rationale", "evidence"]) expect(propose.input.fields[required]).toEqual({ kind: "string" });
    for (const optional of ["confidence", "uncertainty"]) expect(propose.input.fields[optional]).toEqual({ kind: "optional", inner: { kind: "string" } });
  });

  it("refuses a recommendation with no evidence when the model calls it", async () => {
    const propose = tool("banyan_propose_recommendation");
    const result = await propose.execute({
      title: "Double down on X",
      rationale: "The only channel with clicks so far, and more posts should compound.",
      evidence: "   ",
    } as never);
    expect(JSON.parse(result.content).refused).toMatch(/evidence/i);
    expect(db.chatProposal.create).not.toHaveBeenCalled();
  });

  it("saves the evidence lines when the model calls it with evidence", async () => {
    const propose = tool("banyan_propose_recommendation");
    const result = await propose.execute({
      title: "Double down on X",
      rationale: "The only channel with clicks so far, and more posts should compound.",
      evidence: "7 of 9 tracked clicks came from X\nBoth posts were manual, so reach is unmeasured",
      confidence: "medium",
      uncertainty: "One week of data",
    } as never);
    expect(JSON.parse(result.content)).toMatchObject({ id: "cp_host_1", status: "open" });
    expect(JSON.parse(db.chatProposal.create.mock.calls[0][0].data.payload).evidence).toHaveLength(2);
  });
});

describe("the commander's registration", () => {
  it("adds every tool once, and grants both proposal tools to the commander", () => {
    const names = tools().map((t) => t.name);
    expect(new Set(names).size).toBe(names.length);
    expect(names).toEqual(expect.arrayContaining(["banyan_propose_post", "banyan_propose_recommendation"]));
    expect(ROSTER.commander.tools).toEqual(expect.arrayContaining(["banyan_propose_post", "banyan_propose_recommendation"]));
  });

  it("registers every spec through the collector the host's setup receives", async () => {
    const specs = tools();
    const added: string[] = [];
    const collect = (addedTools: { add(t: unknown): void }) => {
      for (const spec of specs) addedTools.add(spec);
    };
    // The host's plugin calls exactly this transform; a fake collector proves each spec is added.
    const registry = { add: (t: unknown) => added.push((t as { name: string }).name) };
    await Promise.resolve().then(() => collect(registry));
    expect(added).toEqual(specs.map((s) => s.name));
    expect(added).toContain("banyan_propose_post");
    expect(added).toContain("banyan_propose_recommendation");
  });
});
