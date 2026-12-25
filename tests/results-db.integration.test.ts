import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { prisma } from "@/lib/db";
import { readResults } from "@/lib/agents/runtime/opencode/banyan-tools";

/**
 * `readResults` against a real PostgreSQL database (guarded).
 *
 * The unit tests stand in Prisma rows, which pins formatting but not generated
 * SQL. This test runs the real query batch, cross-checks the publication groupBy
 * against raw SQL, and proves the empty-aggregate shape (PostgreSQL returns null
 * for SUM/MAX over no rows) is rendered as a true zero.
 *
 * It creates and deletes its own workspace, so it only runs when asked:
 *
 *   BANYAN_DB_INTEGRATION=1 npx vitest run tests/results-db.integration.test.ts
 *
 * It refuses a non-loopback database, and CI without the flag skips it.
 */

const PREFIX = "zzz-results-integration";
const target = process.env.DATABASE_URL ?? "";
const loopback = /^postgres(ql)?:\/\/[^@]*@(127\.0\.0\.1|localhost|\[::1\])[:/]/.test(target);
const enabled = process.env.BANYAN_DB_INTEGRATION === "1" && loopback && process.env.NODE_ENV !== "production";

describe.skipIf(!enabled)("readResults against real PostgreSQL", () => {
  let orgId = "";
  let workspaceId = "";
  let emptyWorkspaceId = "";

  beforeAll(async () => {
    await prisma.organization.deleteMany({ where: { slug: { startsWith: PREFIX } } });
    const slug = `${PREFIX}-${Date.now()}`;
    const org = await prisma.organization.create({ data: { name: "Results integration (temporary)", slug } });
    orgId = org.id;
    const ws = await prisma.workspace.create({ data: { organizationId: org.id, name: "Validation", slug } });
    workspaceId = ws.id;
    const empty = await prisma.workspace.create({ data: { organizationId: org.id, name: "Empty", slug: `${slug}-empty` } });
    emptyWorkspaceId = empty.id;

    const campaign = await prisma.campaign.create({
      data: {
        workspaceId,
        name: "Launch week",
        objective: "First signups",
        targetAudience: "founders",
        keyMessage: "Distribution on autopilot",
        cta: "Start free",
        successMetric: "signups",
      },
    });
    const item = (title: string, channel: string, status: string) =>
      prisma.contentItem.create({ data: { workspaceId, campaignId: campaign.id, channel, format: "text", title, body: "body", status } });

    const provider = await item("Provider post", "x", "published");
    const manual = await item("Pasted LinkedIn URL", "linkedin", "published");
    const scheduled = await item("Queued post", "x", "scheduled");
    const failed = await item("Bounced post", "linkedin", "failed");
    const blocked = await item("No connection", "shortvideo", "approved");

    await prisma.publication.createMany({
      data: [
        { contentItemId: provider.id, provider: "socialflow", status: "published", externalUrl: "https://x.com/e/1", publishedAt: new Date("2026-11-20T09:00:00Z"), idempotencyKey: `${slug}-1` },
        { contentItemId: manual.id, provider: "manual", status: "published", manual: true, externalUrl: "https://linkedin.com/posts/e", publishedAt: new Date("2026-11-21T10:00:00Z"), idempotencyKey: `${slug}-2` },
        { contentItemId: scheduled.id, provider: "socialflow", status: "scheduled", scheduledFor: new Date("2026-12-01T09:00:00Z"), idempotencyKey: `${slug}-3` },
        { contentItemId: failed.id, provider: "socialflow", status: "failed", idempotencyKey: `${slug}-4` },
        { contentItemId: blocked.id, provider: "socialflow", status: "blocked", idempotencyKey: `${slug}-5` },
      ],
    });

    const link = await prisma.trackedLink.create({
      data: { workspaceId, campaignId: campaign.id, contentItemId: provider.id, slug: `${slug}-a`, targetUrl: "https://example.com/?utm_source=x", clicks: 7, lastClickAt: new Date("2026-11-24T12:30:00Z") },
    });
    await prisma.trackedLink.create({
      data: { workspaceId, slug: `${slug}-b`, targetUrl: "https://example.com/pricing", clicks: 2, lastClickAt: new Date("2026-11-22T08:00:00Z") },
    });
    await prisma.metricEvent.createMany({
      data: [
        { workspaceId, type: "visit", linkId: link.id, visitorId: "v1" },
        { workspaceId, type: "visit", linkId: link.id, visitorId: "v2" },
        { workspaceId, type: "visit", linkId: link.id, visitorId: "v3" },
        { workspaceId, type: "signup", linkId: link.id, visitorId: "v1" },
        { workspaceId, type: "onboarding_complete", visitorId: "v1" },
      ],
    });
    await prisma.experiment.createMany({
      data: [
        {
          workspaceId,
          campaignId: campaign.id,
          title: "Thread vs single post",
          hypothesis: "Threads get more clicks",
          variable: "format",
          successMetric: "link clicks",
          status: "complete",
          interpretation: "Threads produced 3.5x the clicks, but n=9 is too small to generalize.",
          limitations: "One week, one account",
          nextAction: "Repeat across two channels",
          decidedAt: new Date("2026-11-25T00:00:00Z"),
        },
        { workspaceId, title: "Posting time test", hypothesis: "Morning wins", variable: "time", successMetric: "impressions", status: "complete", decidedAt: new Date("2026-11-26T00:00:00Z") },
        { workspaceId, title: "Founder story angle", hypothesis: "Story posts convert", variable: "angle", successMetric: "signups", status: "running" },
      ],
    });
    await prisma.campaignMetric.createMany({
      data: [
        { workspaceId, campaignId: campaign.id, source: "provider", metric: "link_clicks", value: 9, recordedAt: new Date("2026-11-24T00:00:00Z") },
        { workspaceId, campaignId: campaign.id, source: "manual", metric: "signups", value: 1, note: "from analytics dashboard", recordedAt: new Date("2026-11-25T00:00:00Z") },
      ],
    });
  });

  afterAll(async () => {
    if (orgId) await prisma.organization.delete({ where: { id: orgId } }).catch(() => {});
    const leftover = await prisma.organization.count({ where: { slug: { startsWith: PREFIX } } });
    expect(leftover).toBe(0);
  });

  it("groups publications by status and manual flag exactly like raw SQL", async () => {
    const groups = await prisma.publication.groupBy({
      by: ["status", "manual"],
      where: { contentItem: { workspaceId } },
      _count: { _all: true },
    });
    const raw = await prisma.$queryRaw<Array<{ status: string; manual: boolean; n: bigint }>>`
      select p.status, p.manual, count(*)::bigint n
      from "Publication" p join "ContentItem" c on c.id = p."contentItemId"
      where c."workspaceId" = ${workspaceId}
      group by p.status, p.manual order by p.status, p.manual`;
    const prismaCounts = groups
      .map((g) => ({ status: g.status, manual: g.manual, n: g._count._all }))
      .sort((a, b) => a.status.localeCompare(b.status) || Number(a.manual) - Number(b.manual));
    expect(prismaCounts).toEqual(raw.map((r) => ({ status: r.status, manual: r.manual, n: Number(r.n) })));
  });

  it("renders provider-confirmed and manual publications apart", async () => {
    const text = await readResults(workspaceId);
    expect(text).toContain("Published: 2 (1 provider-confirmed, 1 recorded manually)");
    expect(text).toContain("Blocked: 1; failed: 1; waiting to publish: 1");
    expect(text).toContain("(provider-confirmed via socialflow, 2026-11-20)");
    expect(text).toContain("https://linkedin.com/posts/e (recorded manually, 2026-11-21)");
    expect(text).toContain("Tracked visits: 3");
    expect(text).toContain("2 link(s), 9 click(s) in total, last click 2026-11-24.");
    expect(text).toContain("Complete, but no conclusion has been recorded, so treat the outcome as unresolved.");
    expect(text).toContain("Threads produced 3.5x the clicks");
    expect(text).toContain("(entered by hand, 2026-11-25)");
    expect(text).toContain("(provider-reported, 2026-11-24)");
  });

  it("turns PostgreSQL's null SUM/MAX on an empty workspace into true zeros", async () => {
    const agg = await prisma.trackedLink.aggregate({
      where: { workspaceId: emptyWorkspaceId },
      _count: { _all: true },
      _sum: { clicks: true },
      _max: { lastClickAt: true },
    });
    expect(agg._sum.clicks).toBeNull();
    expect(agg._max.lastClickAt).toBeNull();
    const text = await readResults(emptyWorkspaceId);
    expect(text).toContain("Tracked visits: 0");
    expect(text).toContain("Published: 0 (0 provider-confirmed, 0 recorded manually)");
    expect(text).toContain("None created, so no visits or signups can be attributed to a post.");
    expect(text).not.toContain("null");
  });

  it("refuses a paused workspace even on a real database", async () => {
    await prisma.workspace.update({ where: { id: emptyWorkspaceId }, data: { agentsPausedAt: new Date() } });
    await expect(readResults(emptyWorkspaceId)).rejects.toThrow(/paused/i);
    await prisma.workspace.update({ where: { id: emptyWorkspaceId }, data: { agentsPausedAt: null } });
  });
});

if (!enabled) {
  // Visible in the report instead of a silent skip: says exactly what to run.
  describe("readResults against real PostgreSQL (skipped)", () => {
    it("is guarded: set BANYAN_DB_INTEGRATION=1 with a loopback DATABASE_URL to run it", () => {
      expect(enabled).toBe(false);
    });
  });
}
