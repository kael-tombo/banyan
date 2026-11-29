import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * R6 chat proposals: the commander proposes, a person decides. These pin the
 * validation and idempotency of the tools, and that acceptance creates the
 * canonical record only for an open proposal (a second click returns the first
 * click's record; a dismissed one creates nothing).
 */

const db = vi.hoisted(() => {
  const mock = {
    workspace: { findUnique: vi.fn() },
    productProfile: { findUnique: vi.fn() },
    chatProposal: { findUnique: vi.fn(), findFirst: vi.fn(), create: vi.fn(), update: vi.fn(), updateMany: vi.fn(), findMany: vi.fn() },
    contentItem: { create: vi.fn() },
    recommendation: { create: vi.fn() },
    $transaction: vi.fn(),
  };
  mock.$transaction.mockImplementation(async (fn: (tx: typeof mock) => unknown) => fn(mock));
  return mock;
});

vi.mock("@/lib/db", () => ({ prisma: db }));

import { proposeChatPost, proposeRecommendation, ToolRefused } from "@/lib/agents/runtime/opencode/banyan-tools";
import { acceptProposal, dismissProposal, ProposalError } from "@/lib/chat/proposals";

const proposalRow = (over: Record<string, unknown> = {}) => ({
  id: "cp_1",
  workspaceId: "ws_1",
  kind: "draft",
  status: "open",
  title: "Launch post",
  summary: "X single: Launch day.",
  payload: JSON.stringify({
    channel: "x",
    format: "single",
    body: "Launch day. Banyan is live and this is the first post it helped ship.",
    title: "Launch post",
    flags: [{ code: "x_post", message: "The X post is 74 characters." }],
  }),
  dedupeKey: "draft:abc",
  acceptedRef: null,
  decidedAt: null,
  decidedById: null,
  createdAt: new Date("2026-11-28T10:00:00Z"),
  updatedAt: new Date("2026-11-28T10:00:00Z"),
  ...over,
});

beforeEach(() => {
  vi.clearAllMocks();
  db.workspace.findUnique.mockResolvedValue({ status: "active", agentsPausedAt: null });
  db.productProfile.findUnique.mockResolvedValue(null);
  db.chatProposal.findUnique.mockResolvedValue(null);
  db.chatProposal.create.mockResolvedValue({ id: "cp_1", status: "open" });
  db.$transaction.mockImplementation(async (fn: (tx: typeof db) => unknown) => fn(db));
});

describe("banyan_propose_post", () => {
  it("stores a validated post proposal and returns the founder-visible checks", async () => {
    const r = await proposeChatPost("ws_1", {
      channel: "x",
      format: "single",
      body: "Launch day. Banyan is live and this is the first post it helped ship.",
      title: "Launch post",
    });
    expect(r).toMatchObject({ id: "cp_1", status: "open" });
    expect(Array.isArray(r.checks)).toBe(true);
    const data = db.chatProposal.create.mock.calls[0][0].data;
    expect(data).toMatchObject({ workspaceId: "ws_1", kind: "draft", title: "Launch post" });
    expect(JSON.parse(data.payload)).toMatchObject({ channel: "x", format: "single" });
    expect(data.dedupeKey).toMatch(/^draft:/);
  });

  it("adopts the existing row when the same post is proposed twice", async () => {
    db.chatProposal.findUnique.mockResolvedValue({ id: "cp_existing", status: "open" });
    const r = await proposeChatPost("ws_1", { channel: "x", format: "single", body: "A valid launch post body, long enough." });
    expect(r.id).toBe("cp_existing");
    expect(db.chatProposal.create).not.toHaveBeenCalled();
  });

  it("refuses an unsupported channel and a paused workspace", async () => {
    await expect(proposeChatPost("ws_1", { channel: "myspace", format: "post", body: "A perfectly long enough body." })).rejects.toBeInstanceOf(ToolRefused);
    db.workspace.findUnique.mockResolvedValue({ status: "active", agentsPausedAt: new Date() });
    await expect(proposeChatPost("ws_1", { channel: "x", format: "single", body: "A perfectly long enough body." })).rejects.toThrow(/paused/i);
  });
});

describe("banyan_propose_recommendation", () => {
  it("refuses a recommendation with no recorded evidence", async () => {
    await expect(proposeRecommendation("ws_1", { title: "Double down on X", rationale: "The only channel with clicks so far, and more posts should compound.", evidence: "" })).rejects.toThrow(/evidence/i);
    expect(db.chatProposal.create).not.toHaveBeenCalled();
  });

  it("stores each evidence line and keeps high confidence honest", async () => {
    await expect(
      proposeRecommendation("ws_1", {
        title: "Double down on X",
        rationale: "The only channel with clicks so far, and more posts should compound.",
        evidence: "7 of 9 tracked clicks came from X",
        confidence: "high",
      })
    ).rejects.toThrow(/uncertainty/i);

    const r = await proposeRecommendation("ws_1", {
      title: "Double down on X",
      rationale: "The only channel with clicks so far, and more posts should compound.",
      evidence: "7 of 9 tracked clicks came from X\nBoth posts were manual, so reach is unmeasured",
      confidence: "medium",
      uncertainty: "One week of data",
    });
    expect(r).toMatchObject({ id: "cp_1", status: "open" });
    const data = db.chatProposal.create.mock.calls[0][0].data;
    expect(data.kind).toBe("recommendation");
    expect(JSON.parse(data.payload).evidence).toHaveLength(2);
  });
});

describe("accepting and dismissing a chat proposal", () => {
  it("accepts a draft into the review queue with the chat provenance and its flags", async () => {
    db.chatProposal.findFirst.mockResolvedValue(proposalRow());
    db.chatProposal.updateMany.mockResolvedValue({ count: 1 });
    db.contentItem.create.mockResolvedValue({ id: "ci_1" });
    db.chatProposal.update.mockResolvedValue(proposalRow({ status: "accepted", acceptedRef: "ci_1" }));

    const r = await acceptProposal({ workspaceId: "ws_1", id: "cp_1", userId: "u_1" });
    expect(r).toMatchObject({ acceptedRef: "ci_1", href: "/app/approvals" });
    const data = db.contentItem.create.mock.calls[0][0].data;
    expect(data).toMatchObject({ workspaceId: "ws_1", channel: "x", format: "single", status: "ready_for_review", sourceRef: "chat:cp_1" });
    expect(JSON.parse(data.checks)).toHaveLength(1);
    // The founder is the actor on the decision; the agent is not.
    expect(db.chatProposal.updateMany.mock.calls[0][0].data).toMatchObject({ status: "accepted", decidedById: "u_1" });
  });

  it("accepts a recommendation as an open, evidence-backed row", async () => {
    db.chatProposal.findFirst.mockResolvedValue(
      proposalRow({
        kind: "recommendation",
        title: "Double down on X",
        payload: JSON.stringify({
          rationale: "X produced every tracked click so far, so the next cycle should start there.",
          evidence: [{ summary: "7 of 9 tracked clicks came from X" }],
          confidence: "medium",
          uncertainty: "One week of data",
        }),
      })
    );
    db.chatProposal.updateMany.mockResolvedValue({ count: 1 });
    db.recommendation.create.mockResolvedValue({ id: "rec_1" });
    db.chatProposal.update.mockResolvedValue(proposalRow({ kind: "recommendation", status: "accepted", acceptedRef: "rec_1" }));

    const r = await acceptProposal({ workspaceId: "ws_1", id: "cp_1", userId: "u_1" });
    expect(r).toMatchObject({ acceptedRef: "rec_1", href: "/app/opportunities" });
    expect(db.recommendation.create.mock.calls[0][0].data).toMatchObject({ workspaceId: "ws_1", status: "open", confidence: "medium" });
  });

  it("is idempotent: an already-accepted proposal returns its record and creates nothing", async () => {
    db.chatProposal.findFirst.mockResolvedValue(proposalRow({ status: "accepted", acceptedRef: "ci_1" }));
    const r = await acceptProposal({ workspaceId: "ws_1", id: "cp_1", userId: "u_1" });
    expect(r.acceptedRef).toBe("ci_1");
    expect(db.contentItem.create).not.toHaveBeenCalled();
    expect(db.chatProposal.updateMany).not.toHaveBeenCalled();
  });

  it("refuses to accept a dismissed proposal", async () => {
    db.chatProposal.findFirst.mockResolvedValue(proposalRow({ status: "dismissed" }));
    await expect(acceptProposal({ workspaceId: "ws_1", id: "cp_1", userId: "u_1" })).rejects.toBeInstanceOf(ProposalError);
    expect(db.contentItem.create).not.toHaveBeenCalled();
  });

  it("dismissal marks the row and creates nothing", async () => {
    db.chatProposal.findFirst.mockResolvedValue(proposalRow());
    db.chatProposal.update.mockResolvedValue(proposalRow({ status: "dismissed" }));
    const r = await dismissProposal({ workspaceId: "ws_1", id: "cp_1", userId: "u_1" });
    expect(r.id).toBe("cp_1");
    expect(db.chatProposal.update.mock.calls[0][0].data).toMatchObject({ status: "dismissed", decidedById: "u_1" });
    expect(db.contentItem.create).not.toHaveBeenCalled();
    expect(db.recommendation.create).not.toHaveBeenCalled();
  });
});
