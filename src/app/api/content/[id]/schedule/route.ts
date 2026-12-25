import { requireRole } from "@/lib/permissions";
import { syncCampaignLifecycle } from "@/lib/campaign/lifecycle-service";
import { prisma } from "@/lib/db";
import { apiError, assertSameOrigin, json, requireWorkspace, readJson } from "@/lib/api-utils";
import { verificationRequired, VERIFY_FIRST_MESSAGE } from "@/lib/auth/email-flows";
import { EXPORT_MODE_MESSAGE, providerFor } from "@/lib/distribution/providers";
import { attemptPublication, UNUSABLE_CONNECTION_STATUSES } from "@/lib/publishing/publish";
import { formatInZone } from "@/lib/time-zone";
import { NextRequest } from "next/server";
import { z } from "zod";
import { cancelPendingPublication } from "@/lib/publishing/status-sync";

const schema = z.object({
  scheduledFor: z.string().datetime({ offset: true }).optional().nullable(), // UTC ISO
  cancel: z.boolean().optional(),
});

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const csrf = assertSameOrigin(req);
  if (csrf) return csrf;
  const ctx = await requireWorkspace();
  if (!ctx) return apiError("Unauthorized", 401);
  const forbidden = requireRole(ctx.membership.role, "control");
  if (forbidden) return apiError(forbidden, 403);
  const { id } = await params;
  const item = await prisma.contentItem.findFirst({ where: { id, workspaceId: ctx.workspace.id }, include: { publications: true } });
  if (!item) return apiError("Content not found.", 404);

  const parsed = await readJson(req, schema);
  if (!parsed.ok) return apiError(parsed.message, parsed.status);

  if (parsed.data.cancel) {
    if (!["scheduled", "approved", "failed"].includes(item.status)) {
      return apiError(`Nothing to cancel in status "${item.status}".`, 400);
    }
    // Pending scheduled publication is cancelled, in SocialFlow first if it already holds the post (BOS-029).
    const cancelled = await cancelPendingPublication(item.id, ctx.workspace.id, ctx.user.id);
    if (!cancelled.ok) return apiError(cancelled.message, cancelled.status);
    const updated = await prisma.contentItem.update({
      where: { id: item.id },
      data: { status: "approved", scheduledFor: null },
    });
    await syncCampaignLifecycle(updated.campaignId);
    return json({
      item: updated,
      cancelled: true,
      atProvider: cancelled.atProvider,
      message: cancelled.atProvider ? "Cancelled here and in SocialFlow.ai. Nothing was published." : "Schedule cancelled. Nothing was sent.",
    });
  }

  if (!parsed.data.scheduledFor) return apiError("scheduledFor is required.", 400);
  const when = new Date(parsed.data.scheduledFor);
  if (when.getTime() < Date.now() - 60_000) return apiError("Scheduled time is in the past.", 400);
  if (!["approved"].includes(item.status)) {
    return apiError(`Only approved content can be scheduled (currently: ${item.status}).`, 400);
  }

  // US-011: nothing goes out in the founder's name until their address is confirmed.
  if (verificationRequired(ctx.user)) return apiError(VERIFY_FIRST_MESSAGE, 403, { code: "verify_email" });

  // Say so now, not at the scheduled hour, when nothing could send it.
  const connections = await prisma.channelConnection.findMany({
    where: { workspaceId: ctx.workspace.id, channel: item.channel, status: { notIn: UNUSABLE_CONNECTION_STATUSES } },
  });
  const connection = connections.find((c) => providerFor(c.adapter));
  if (!connection) return apiError(EXPORT_MODE_MESSAGE, 409, { code: "export_mode" });

  // The worker delivers publications, not content: marking only the content as
  // scheduled would leave a post that never goes out.
  const result = await attemptPublication({ contentItemId: item.id, workspaceId: ctx.workspace.id, connectionId: connection.id, scheduledFor: when, mode: "schedule" });
  if (!result.ok) return apiError(result.message, 409, { status: result.status });
  return json({
    item: await prisma.contentItem.findUniqueOrThrow({ where: { id: item.id } }),
    message: `Scheduled for ${formatInZone(when, ctx.workspace.timeZone)} (${ctx.workspace.timeZone}).`,
  });
}
