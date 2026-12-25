import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { prisma } from "@/lib/db";
import { proposeChatPost, proposeRecommendation } from "@/lib/agents/runtime/opencode/banyan-tools";
import { acceptProposal, dismissProposal } from "@/lib/chat/proposals";

/**
 * Chat proposals against a real PostgreSQL database (guarded).
 *
 * The unit tests mock Prisma. This proves the new table, its unique key and the
 * acceptance transaction on the database the app actually uses: a proposal is
 * inert, acceptance creates exactly one review-queue draft, and a second
 * acceptance returns that draft instead of adding another.
 *
 *   BANYAN_DB_INTEGRATION=1 npx vitest run tests/chat-proposals-db.integration.test.ts
 */

const PREFIX = "zzz-chat-proposals";
const target = process.env.DATABASE_URL ?? "";
const loopback = /^postgres(ql)?:\/\/[^@]*@(127\.0\.0\.1|localhost|\[::1\])[:/]/.test(target);
const enabled = process.env.BANYAN_DB_INTEGRATION === "1" && loopback && process.env.NODE_ENV !== "production";

describe.skipIf(!enabled)("chat proposals on real PostgreSQL", () => {
  let orgId = "";
  let workspaceId = "";

  beforeAll(async () => {
    await prisma.organization.deleteMany({ where: { slug: { startsWith: PREFIX } } });
    const slug = `${PREFIX}-${Date.now()}`;
    const org = await prisma.organization.create({ data: { name: "Chat proposals integration (temporary)", slug } });
    orgId = org.id;
    const ws = await prisma.workspace.create({ data: { organizationId: org.id, name: "Proposals", slug } });
    workspaceId = ws.id;
  });

  afterAll(async () => {
    if (orgId) await prisma.organization.delete({ where: { id: orgId } }).catch(() => {});
    expect(await prisma.organization.count({ where: { slug: { startsWith: PREFIX } } })).toBe(0);
  });

  it("stores a post proposal inert, then acceptance creates one review-queue draft", async () => {
    const created = await proposeChatPost(workspaceId, {
      channel: "x",
      format: "single",
      body: "Launch day. Banyan is live and this is the first post it helped ship.",
      title: "Launch post",
    });
    expect(created.status).toBe("open");
    expect(await prisma.contentItem.count({ where: { workspaceId } })).toBe(0);

    const accepted = await acceptProposal({ workspaceId, id: created.id, userId: "integration-user" });
    expect(accepted.href).toBe("/app/approvals");
    const draft = await prisma.contentItem.findUnique({ where: { id: accepted.acceptedRef } });
    expect(draft).toMatchObject({ workspaceId, channel: "x", format: "single", status: "ready_for_review", sourceRef: `chat:${created.id}` });

    const again = await acceptProposal({ workspaceId, id: created.id, userId: "integration-user" });
    expect(again.acceptedRef).toBe(accepted.acceptedRef);
    expect(await prisma.contentItem.count({ where: { workspaceId, sourceRef: `chat:${created.id}` } })).toBe(1);
  });

  it("replays the same proposal instead of adding a second row", async () => {
    const a = await proposeChatPost(workspaceId, { channel: "x", format: "single", body: "A second valid launch post body, long enough." });
    const b = await proposeChatPost(workspaceId, { channel: "x", format: "single", body: "A second valid launch post body, long enough." });
    expect(b.id).toBe(a.id);
    expect(await prisma.chatProposal.count({ where: { workspaceId, id: a.id } })).toBe(1);
    await dismissProposal({ workspaceId, id: a.id, userId: "integration-user" });
    expect(await prisma.contentItem.count({ where: { workspaceId, sourceRef: `chat:${a.id}` } })).toBe(0);
  });

  it("accepts a recommendation as an open evidence-backed row", async () => {
    const { id } = await proposeRecommendation(workspaceId, {
      title: "Double down on X",
      rationale: "X produced every tracked click so far, so the next cycle should start there.",
      evidence: "7 of 9 tracked clicks came from X",
      confidence: "medium",
      uncertainty: "One week of data",
    });
    const accepted = await acceptProposal({ workspaceId, id, userId: "integration-user" });
    const rec = await prisma.recommendation.findUnique({ where: { id: accepted.acceptedRef } });
    expect(rec).toMatchObject({ workspaceId, title: "Double down on X", status: "open", confidence: "medium" });
    expect(JSON.parse(rec!.evidence)).toHaveLength(1);
  });
});

if (!enabled) {
  describe("chat proposals on real PostgreSQL (skipped)", () => {
    it("is guarded: set BANYAN_DB_INTEGRATION=1 with a loopback DATABASE_URL to run it", () => {
      expect(enabled).toBe(false);
    });
  });
}
