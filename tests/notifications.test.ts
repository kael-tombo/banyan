import { describe, expect, it } from "vitest";
import { composeNotifications, withReadState, type NotificationState } from "@/lib/notifications/compose";
import { eventLinks, isLogFilter } from "@/lib/audit-log";
import { creditSummary } from "@/lib/credits/ledger";
import { describeUserAgent } from "@/lib/auth/user-agent";

const at = (h: number) => new Date(Date.UTC(2026, 11, 14, h));
const none: NotificationState = { review: [], gates: [], strategy: null, failedPosts: [], brokenConnections: [], analysis: null, credits: null, expiring: [] };

describe("notifications (US-072)", () => {
  it("has nothing to say when nothing waits and nothing failed", () => {
    expect(composeNotifications({ ...none, credits: { available: 40, since: at(1) } })).toEqual([]);
  });

  it("links each one to the thing itself, newest first", () => {
    const items = composeNotifications({
      ...none,
      failedPosts: [{ id: "c1", title: "Launch", detail: "Refused.", at: at(2) }],
      review: [
        { campaignId: "k1", campaignName: "First 50", count: 3, itemId: "c2", at: at(3) },
        { campaignId: null, campaignName: null, count: 1, itemId: "c3", at: at(1) },
      ],
    });
    expect(items.map((i) => i.href)).toEqual(["/app/approvals", "/app/content/c1", "/app/content/c3"]);
  });

  it("stays read until it happens again", () => {
    const failed = (h: number) => composeNotifications({ ...none, failedPosts: [{ id: "c1", title: "t", detail: "d", at: at(h) }] });
    const reads = [{ key: "failed:c1", readAt: at(5) }];
    expect(withReadState(failed(4), [])[0].unread).toBe(true);
    expect(withReadState(failed(4), reads)[0].unread).toBe(false);
    expect(withReadState(failed(6), reads)[0].unread).toBe(true);
  });

  it("tells low from empty credits, so running out is announced after running low was read", () => {
    const keys = [5, 4, 0].map((available) => composeNotifications({ ...none, credits: { available, since: at(1) } })[0]?.key);
    expect(keys).toEqual([undefined, "credits:low", "credits:none"]);
  });
});

describe("audit log (US-065)", () => {
  it("links a refund to its campaign and ledger entry", () => {
    expect(eventLinks(JSON.stringify({ creditEntryId: "e1", campaignId: "k1", amount: 2 }))).toEqual([
      { href: "/app/campaigns/k1", label: "Campaign" },
      { href: "/app/credits?entry=e1#entry-e1", label: "Ledger entry" },
    ]);
  });
  it("ignores malformed metadata, unsafe ids and unknown filters", () => {
    expect(eventLinks("not json")).toEqual([]);
    expect(eventLinks("null")).toEqual([]);
    expect(eventLinks(JSON.stringify({ contentItemId: "../../x" }))).toEqual([]);
    expect(isLogFilter("credits")).toBe(true);
    expect(isLogFilter("toString")).toBe(false);
  });
  it("says what moved", () => {
    expect(creditSummary("refund", 1, "Provider failure.")).toBe("1 credit refunded: Provider failure.");
    expect(creditSummary("adjust", -3, "")).toBe("3 credits removed by a correction.");
  });
});

describe("device names (US-015)", () => {
  it.each([
    ["Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36", "Chrome on Windows"],
    ["Mozilla/5.0 (Windows NT 10.0) AppleWebKit/537.36 Chrome/140.0.0.0 Safari/537.36 Edg/140.0", "Edge on Windows"],
    ["Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) AppleWebKit/605.1.15 Version/19.0 Mobile/15E148 Safari/604.1", "Safari on iPhone"],
    ["Mozilla/5.0 (Linux; Android 16) AppleWebKit/537.36 Chrome/140.0 Mobile Safari/537.36", "Chrome on Android"],
    ["curl/8.9", "Unknown device"],
  ])("%s", (ua, name) => expect(describeUserAgent(ua)).toBe(name));
  it("copes with none", () => expect(describeUserAgent(null)).toBe("Unknown device"));
});
