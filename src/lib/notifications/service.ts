import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { describePublication } from "@/lib/publishing/plain-state";
import { approvalState } from "@/lib/product/profile-review";
import { formatInZone } from "@/lib/time-zone";
import { composeNotifications, EXPIRY_NOTICE_MS, withReadState, type NotificationItem, type NotificationState, type NotificationView } from "./compose";

const WEEK = 7 * 86_400_000;
type Place = { id: string; timeZone: string };

/**
 * A gate waits on the founder once it can actually be closed: while its cycle still has
 * drafts to review, those drafts are the decisions (Approvals shows the gate as "opens once…").
 */
export const closableGate = (workspaceId: string): Prisma.AgentTaskWhereInput => ({
  workspaceId,
  type: "approval_gate",
  status: "waiting_approval",
  OR: [
    { goalId: null },
    { goal: { is: { campaigns: { none: { items: { some: { status: { in: ["ready_for_review", "rejected"] } } } } } } } },
  ],
});

async function currentNotifications({ id: workspaceId, timeZone }: Place): Promise<NotificationItem[]> {
  const [drafts, gates, strategy, failed, connections, analysis, profile, account, lastTopUp, expiring] = await Promise.all([
    prisma.contentItem.findMany({ where: { workspaceId, status: "ready_for_review" }, select: { id: true, campaignId: true, updatedAt: true, campaign: { select: { name: true } } } }),
    prisma.agentTask.findMany({ where: closableGate(workspaceId), select: { id: true, title: true, updatedAt: true }, take: 10 }),
    prisma.strategy.findFirst({ where: { workspaceId, status: "proposed" }, orderBy: { version: "desc" }, select: { id: true, version: true, createdAt: true } }),
    prisma.contentItem.findMany({
      where: { workspaceId, status: "failed" },
      orderBy: { updatedAt: "desc" },
      take: 20,
      select: { id: true, title: true, updatedAt: true, publications: { orderBy: { createdAt: "desc" }, take: 1 } },
    }),
    prisma.channelConnection.findMany({ where: { workspaceId, status: "error" }, select: { id: true, label: true, createdAt: true, lastCheckedAt: true } }),
    prisma.productAnalysis.findFirst({ where: { workspaceId }, orderBy: { createdAt: "desc" }, select: { id: true, url: true, status: true, errorMessage: true, updatedAt: true } }),
    prisma.productProfile.findUnique({ where: { workspaceId }, select: { fieldSources: true, approvedAt: true } }),
    prisma.creditAccount.findUnique({ where: { workspaceId }, select: { available: true } }),
    prisma.creditEntry.findFirst({ where: { workspaceId, kind: { in: ["grant", "refund"] } }, orderBy: { createdAt: "desc" }, select: { createdAt: true } }),
    prisma.creditBatch.findMany({ where: { workspaceId, remaining: { gt: 0 }, expiresAt: { gt: new Date(), lte: new Date(Date.now() + EXPIRY_NOTICE_MS) } }, select: { id: true, remaining: true, expiresAt: true } }),
  ]);

  const review = new Map<string, NotificationState["review"][number]>();
  for (const d of drafts) {
    const key = d.campaignId ?? "";
    const group = review.get(key);
    if (!group) review.set(key, { campaignId: d.campaignId, campaignName: d.campaign?.name ?? null, count: 1, itemId: d.id, at: d.updatedAt });
    else {
      group.count++;
      if (d.updatedAt > group.at) group.at = d.updatedAt;
    }
  }
  // Worth saying only while the founder still has something to do with it.
  const reviewed = profile ? !approvalState(profile).needsApproval : false;
  const analysisOpen =
    analysis && !reviewed && Date.now() - analysis.updatedAt.getTime() < WEEK && (analysis.status === "ready" || analysis.status === "failed")
      ? { id: analysis.id, url: analysis.url, status: analysis.status as "ready" | "failed", error: analysis.errorMessage, at: analysis.updatedAt }
      : null;

  return composeNotifications({
    review: [...review.values()],
    gates: gates.map((g) => ({ id: g.id, title: g.title, at: g.updatedAt })),
    strategy: strategy && { id: strategy.id, version: strategy.version, at: strategy.createdAt },
    failedPosts: failed.map((f) => ({ id: f.id, title: f.title, detail: f.publications[0] ? describePublication(f.publications[0], timeZone).detail : "The attempt failed.", at: f.updatedAt })),
    brokenConnections: connections.map((c) => ({ id: c.id, label: c.label, at: c.lastCheckedAt ?? c.createdAt })),
    analysis: analysisOpen,
    // Dated from the last top-up: spending more does not repeat it, running low again after one does.
    credits: account && lastTopUp ? { available: account.available, since: lastTopUp.createdAt } : null,
    expiring: expiring.flatMap((b) => (b.expiresAt ? [{ id: b.id, amount: b.remaining, on: formatInZone(b.expiresAt, timeZone), at: b.expiresAt }] : [])),
  });
}

export async function getNotifications(workspace: Place, userId: string): Promise<NotificationView[]> {
  const [items, reads] = await Promise.all([
    currentNotifications(workspace),
    prisma.notificationRead.findMany({ where: { workspaceId: workspace.id, userId }, select: { key: true, readAt: true } }),
  ]);
  return withReadState(items, reads);
}

/** Mark some, or all, current notifications read. Keys that are not current are ignored, so nothing arbitrary is stored. */
export async function markNotificationsRead(workspace: Place, userId: string, keys: string[] | "all"): Promise<NotificationView[]> {
  const readAt = new Date();
  const items = (await currentNotifications(workspace)).filter((i) => keys === "all" || keys.includes(i.key));
  await prisma.$transaction(
    items.map((i) =>
      prisma.notificationRead.upsert({
        where: { userId_workspaceId_key: { userId, workspaceId: workspace.id, key: i.key } },
        create: { userId, workspaceId: workspace.id, key: i.key, readAt },
        update: { readAt },
      }),
    ),
  );
  return getNotifications(workspace, userId);
}
