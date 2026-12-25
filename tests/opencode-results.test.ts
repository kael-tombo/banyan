import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * `banyan_results` (R6): the commander and analyst read recorded outcomes only.
 * These pin the honesty rules the product depends on — a true zero prints as 0,
 * unmeasured things are absent, a manual publication is not called
 * provider-confirmed, and a complete experiment without a conclusion is
 * unresolved rather than summarized.
 */

type PublishedRow = {
  manual: boolean;
  provider: string;
  externalUrl: string | null;
  publishedAt: Date | null;
  contentItem: { channel: string; title: string };
};

const db = vi.hoisted(() => ({
  workspace: { status: "active", agentsPausedAt: null as Date | null } as Record<string, unknown> | null,
  groups: [] as { status: string; manual: boolean; _count: { _all: number } }[],
  published: [] as unknown[],
  linkTotals: { _count: { _all: 0 }, _sum: { clicks: 0 as number | null }, _max: { lastClickAt: null as Date | null } },
  links: [] as unknown[],
  counts: { visit: 0, signup: 0, onboarding_complete: 0 } as Record<string, number>,
  experiments: [] as unknown[],
  metrics: [] as unknown[],
}));

vi.mock("@/lib/db", () => ({
  prisma: {
    workspace: { findUnique: vi.fn(async () => db.workspace) },
    publication: {
      groupBy: vi.fn(async () => db.groups),
      findMany: vi.fn(async () => db.published),
    },
    trackedLink: {
      aggregate: vi.fn(async () => db.linkTotals),
      findMany: vi.fn(async () => db.links),
    },
    metricEvent: { count: vi.fn(async ({ where }: { where: { type: string } }) => db.counts[where.type] ?? 0) },
    experiment: { findMany: vi.fn(async () => db.experiments) },
    campaignMetric: { findMany: vi.fn(async () => db.metrics) },
  },
}));
vi.mock("@/lib/agents/handlers/common", () => ({
  loadBusinessContext: vi.fn(async () => ({})),
  contextBlock: () => "",
}));

import { readResults } from "@/lib/agents/runtime/opencode/banyan-tools";

const published = (over: Partial<PublishedRow> = {}): PublishedRow => ({
  manual: false,
  provider: "socialflow",
  externalUrl: "https://x.com/acme/status/1",
  publishedAt: new Date("2026-11-02T10:00:00Z"),
  contentItem: { channel: "x", title: "Launch post" },
  ...over,
});

beforeEach(() => {
  db.workspace = { status: "active", agentsPausedAt: null };
  db.groups = [];
  db.published = [];
  db.linkTotals = { _count: { _all: 0 }, _sum: { clicks: 0 }, _max: { lastClickAt: null } };
  db.links = [];
  db.counts = { visit: 0, signup: 0, onboarding_complete: 0 };
  db.experiments = [];
  db.metrics = [];
});

describe("readResults", () => {
  it("prints a true zero and says what is missing, instead of inventing an outcome", async () => {
    const text = await readResults("ws_1");
    expect(text).toMatch(/Tracked visits: 0/);
    expect(text).toMatch(/Signups recorded from tracked traffic or a recorded source: 0/);
    expect(text).toMatch(/Onboarding completed: 0/);
    expect(text).toMatch(/No publication has been confirmed yet/);
    expect(text).toMatch(/None created, so no visits or signups can be attributed/);
    expect(text).toMatch(/None recorded, so there is no measured verdict/);
    expect(text).toMatch(/Recorded campaign metrics[\s\S]*None recorded\./);
    expect(text).toMatch(/a 0 is a true zero, and anything Banyan does not measure is absent rather than estimated/i);
  });

  it("separates provider-confirmed publications from ones recorded by hand, with their live URLs", async () => {
    db.groups = [
      { status: "published", manual: false, _count: { _all: 2 } },
      { status: "published", manual: true, _count: { _all: 1 } },
      { status: "blocked", manual: false, _count: { _all: 1 } },
      { status: "failed", manual: false, _count: { _all: 1 } },
      { status: "scheduled", manual: false, _count: { _all: 1 } },
      { status: "attempting", manual: false, _count: { _all: 0 } },
    ];
    db.published = [
      published(),
      published({ manual: true, externalUrl: null, publishedAt: null, contentItem: { channel: "linkedin", title: "Founder update" } }),
    ];
    const text = await readResults("ws_1");
    expect(text).toMatch(/Published: 3 \(2 provider-confirmed, 1 recorded manually\)/);
    expect(text).toMatch(/Blocked: 1; failed: 1; waiting to publish: 1/);
    expect(text).toMatch(/x: "Launch post" — https:\/\/x\.com\/acme\/status\/1 \(provider-confirmed via socialflow, 2026-11-02\)/);
    expect(text).toMatch(/linkedin: "Founder update" — no live URL recorded \(recorded manually, date not recorded\)/);
  });

  it("reports tracked clicks and the busiest links", async () => {
    db.linkTotals = { _count: { _all: 2 }, _sum: { clicks: 9 }, _max: { lastClickAt: new Date("2026-11-07T08:00:00Z") } };
    db.links = [
      { slug: "launch", targetUrl: "https://acme.test/?utm_source=x", clicks: 7, lastClickAt: new Date("2026-11-07T08:00:00Z") },
      { slug: "video", targetUrl: "https://acme.test/demo", clicks: 2, lastClickAt: null },
    ];
    const text = await readResults("ws_1");
    expect(text).toMatch(/2 link\(s\), 9 click\(s\) in total, last click 2026-11-07/);
    expect(text).toMatch(/launch → https:\/\/acme\.test\/\?utm_source=x: 7 click\(s\), last 2026-11-07/);
    expect(text).toMatch(/video → https:\/\/acme\.test\/demo: 2 click\(s\), last date not recorded/);
  });

  it("quotes a recorded experiment conclusion, and calls a complete one without a conclusion unresolved", async () => {
    db.experiments = [
      {
        title: "LinkedIn hook test",
        status: "complete",
        successMetric: "signups",
        results: null,
        interpretation: "The question hook drew more clicks than the announcement.",
        limitations: "One post per variant.",
        nextAction: "Repeat with the question hook.",
        decidedAt: new Date("2026-11-05T00:00:00Z"),
      },
      { title: "X thread test", status: "complete", successMetric: "signups", results: null, interpretation: null, limitations: null, nextAction: null, decidedAt: null },
      { title: "Video test", status: "running", successMetric: "visits", results: null, interpretation: null, limitations: null, nextAction: null, decidedAt: null },
    ];
    const text = await readResults("ws_1");
    expect(text).toMatch(/Conclusion: The question hook drew more clicks than the announcement\./);
    expect(text).toMatch(/Limits: One post per variant\./);
    expect(text).toMatch(/Next: Repeat with the question hook\./);
    expect(text).toMatch(/X thread test.*Complete, but no conclusion has been recorded, so treat the outcome as unresolved\./);
    expect(text).toMatch(/Video test.*No verdict yet \(running\)\./);
  });

  it("labels manually entered campaign metrics as such", async () => {
    db.metrics = [
      { metric: "impressions", value: 1200, source: "manual", recordedAt: new Date("2026-11-03T00:00:00Z"), note: "from LinkedIn", campaign: { name: "Launch" } },
      { metric: "clicks", value: 14, source: "provider", recordedAt: new Date("2026-11-04T00:00:00Z"), note: null, campaign: { name: "Launch" } },
    ];
    const text = await readResults("ws_1");
    expect(text).toMatch(/Launch: impressions = 1200 \(entered by hand, 2026-11-03\) — from LinkedIn/);
    expect(text).toMatch(/Launch: clicks = 14 \(provider-reported, 2026-11-04\)/);
  });

  it("refuses while the founder has paused agents, or the product is archived or gone", async () => {
    db.workspace = { status: "active", agentsPausedAt: new Date() };
    await expect(readResults("ws_1")).rejects.toThrow(/paused/);
    db.workspace = { status: "archived", agentsPausedAt: null };
    await expect(readResults("ws_1")).rejects.toThrow(/archived/);
    db.workspace = null;
    await expect(readResults("ws_1")).rejects.toThrow(/no longer exists/);
  });
});
