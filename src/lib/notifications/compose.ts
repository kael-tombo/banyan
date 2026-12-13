/**
 * In-app notifications (US-072), composed from the current state of the
 * workspace. Nothing is written when something happens: a job retried ten times
 * cannot notify ten times, and what is resolved leaves the list by itself.
 * Only what each person has read is stored (NotificationRead).
 */

export type NotificationItem = {
  /** Stable for the same event, so reading it once is enough. */
  key: string;
  tone: "decision" | "problem" | "news";
  title: string;
  detail: string;
  href: string;
  /** When it last changed. Read before this moment counts as unread again. */
  at: Date;
};

export type NotificationView = Omit<NotificationItem, "at"> & { at: string; unread: boolean };

/** Below this many available credits, a run of drafts may not fit. */
export const LOW_CREDITS = 5;

export type NotificationState = {
  review: { campaignId: string | null; campaignName: string | null; count: number; itemId: string; at: Date }[];
  gates: { id: string; title: string; at: Date }[];
  strategy: { id: string; version: number; at: Date } | null;
  failedPosts: { id: string; title: string; detail: string; at: Date }[];
  brokenConnections: { id: string; label: string; at: Date }[];
  analysis: { id: string; url: string; status: "ready" | "failed"; error: string | null; at: Date } | null;
  credits: { available: number; since: Date } | null;
  /** Credits that lapse within EXPIRY_NOTICE_MS; `on` is the date in the workspace's zone. */
  expiring: { id: string; amount: number; on: string; at: Date }[];
};

/** How long before they lapse the founder is told. */
export const EXPIRY_NOTICE_MS = 7 * 86_400_000;

const host = (url: string) => {
  try { return new URL(url).host; } catch { return url; }
};

export function composeNotifications(s: NotificationState): NotificationItem[] {
  const out: NotificationItem[] = [];
  for (const p of s.failedPosts) {
    out.push({ key: `failed:${p.id}`, tone: "problem", title: `“${p.title}” was not published`, detail: p.detail, href: `/app/content/${p.id}`, at: p.at });
  }
  for (const c of s.brokenConnections) {
    out.push({ key: `connection:${c.id}`, tone: "problem", title: `${c.label} needs reconnecting`, detail: "Banyan cannot publish through it until you do.", href: "/app/connections", at: c.at });
  }
  if (s.credits && s.credits.available < LOW_CREDITS) {
    const none = s.credits.available <= 0;
    out.push({
      key: none ? "credits:none" : "credits:low",
      tone: "problem",
      title: none ? "You are out of credits" : `${s.credits.available} credit${s.credits.available === 1 ? "" : "s"} left`,
      detail: none ? "Banyan cannot write new drafts until you add some." : "The next set of drafts may not fit.",
      href: "/app/credits",
      at: s.credits.since,
    });
  }
  for (const e of s.expiring) {
    out.push({
      key: `expiring:${e.id}`,
      tone: "news",
      title: `${e.amount} credit${e.amount === 1 ? " expires" : "s expire"} soon`,
      detail: `Use ${e.amount === 1 ? "it" : "them"} before ${e.on}. They are spent before your other credits.`,
      href: "/app/credits",
      at: new Date(e.at.getTime() - EXPIRY_NOTICE_MS),
    });
  }
  if (s.strategy) {
    out.push({ key: `strategy:${s.strategy.id}`, tone: "decision", title: "A strategy waits for your approval", detail: `Version ${s.strategy.version}. Drafts are written once you approve it.`, href: "/app/strategy", at: s.strategy.at });
  }
  for (const r of s.review) {
    out.push({
      key: `review:${r.campaignId ?? "none"}`,
      tone: "decision",
      title: r.count === 1 ? "A draft waits for your review" : `${r.count} drafts wait for your review`,
      detail: r.campaignName ?? "Not part of a campaign.",
      href: r.count === 1 ? `/app/content/${r.itemId}` : "/app/approvals",
      at: r.at,
    });
  }
  for (const g of s.gates) {
    out.push({ key: `gate:${g.id}`, tone: "decision", title: "A step waits for your go-ahead", detail: g.title, href: "/app/approvals", at: g.at });
  }
  if (s.analysis) {
    const ready = s.analysis.status === "ready";
    out.push({
      key: `analysis:${s.analysis.id}:${s.analysis.status}`,
      tone: ready ? "news" : "problem",
      title: ready ? `Banyan finished reading ${host(s.analysis.url)}` : `Banyan could not read ${host(s.analysis.url)}`,
      detail: ready ? "Check what it found and approve your product profile." : s.analysis.error ?? "Try again, or describe your product yourself.",
      href: "/app/product",
      at: s.analysis.at,
    });
  }
  return out.sort((a, b) => b.at.getTime() - a.at.getTime());
}

export function withReadState(items: NotificationItem[], reads: { key: string; readAt: Date }[]): NotificationView[] {
  const readAt = new Map(reads.map((r) => [r.key, r.readAt.getTime()]));
  return items.map((i) => ({ ...i, at: i.at.toISOString(), unread: (readAt.get(i.key) ?? -1) < i.at.getTime() }));
}
