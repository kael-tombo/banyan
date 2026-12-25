import { syncCampaignLifecycle } from "@/lib/campaign/lifecycle-service";
import { prisma } from "@/lib/db";
import { apiError, assertSameOrigin, json, requireWorkspace, readJson } from "@/lib/api-utils";
import { canTransitionContent } from "@/lib/state-machines";
import { recordActivity } from "@/lib/activity";
import { requireRole } from "@/lib/permissions";
import { loadClaimEvidence } from "@/lib/content/claim-evidence";
import { unsupportedClaims, unvouched } from "@/lib/content/claims";
import { NextRequest } from "next/server";
import { z } from "zod";
import { cycleName, postLabel } from "@/lib/formats";

const schema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("submit") }),          // draft → ready_for_review
  // ready_for_review → approved (records approver). vouchedClaims: keys of unsupported claims the approver vouches for (US-054).
  z.object({ action: z.literal("approve"), vouchedClaims: z.array(z.string().max(400)).max(50).default([]) }),
  z.object({ action: z.literal("reject"), reason: z.string().trim().min(3).max(500) }), // → rejected (reason required)
  z.object({ action: z.literal("back_to_draft") }),   // ready_for_review → draft
]);

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const csrf = assertSameOrigin(req);
  if (csrf) return csrf;
  const ctx = await requireWorkspace();
  if (!ctx) return apiError("Unauthorized", 401);
  const { id } = await params;
  const item = await prisma.contentItem.findFirst({ where: { id, workspaceId: ctx.workspace.id }, include: { campaign: { select: { name: true } } } });
  if (!item) return apiError("Content not found.", 404);

  const parsed = await readJson(req, schema);
  if (!parsed.ok) return apiError(parsed.message, parsed.status);

  const decision = parsed.data.action === "approve" || parsed.data.action === "reject";
  const forbidden = requireRole(ctx.membership.role, decision ? "approve" : "write");
  if (forbidden) return apiError(forbidden, 403);

  const targets: Record<string, string> = { submit: "ready_for_review", approve: "approved", reject: "rejected", back_to_draft: "draft" };
  const target = targets[parsed.data.action];
  if (!canTransitionContent(item.status, target)) {
    return apiError(`Invalid transition: ${item.status} → ${target}.`, 400);
  }

  // US-054: no approval while the text makes a claim nothing backs, unless the approver vouches for it.
  let vouched: { key: string; phrase: string }[] = [];
  if (parsed.data.action === "approve") {
    const evidenceFor = await loadClaimEvidence(ctx.workspace.id);
    const claims = unsupportedClaims(item.body, evidenceFor(item.campaignId, item.sourceRef));
    const open = unvouched(claims, parsed.data.vouchedClaims);
    if (open.length > 0) {
      return json(
        {
          error: `This draft makes ${open.length} claim${open.length === 1 ? "" : "s"} nothing in your profile, facts or campaign evidence backs. Remove ${open.length === 1 ? "it" : "them"}, add the source, or vouch for ${open.length === 1 ? "it" : "them"} to approve.`,
          unsupportedClaims: open.map((c) => ({ key: c.key, kind: c.kind, phrase: c.phrase, why: c.why })),
        },
        409
      );
    }
    vouched = claims.map((c) => ({ key: c.key, phrase: c.phrase }));
  }

  const data: Record<string, unknown> = {};
  if (parsed.data.action === "approve") {
    // Human approver recorded.
    data.approvedById = ctx.user.id;
    data.approvedAt = new Date();
    data.rejectionReason = null;
  }
  if (parsed.data.action === "reject") {
    data.rejectionReason = parsed.data.reason;
    data.approvedById = null;
    data.approvedAt = null;
  }
  if (parsed.data.action === "submit" || parsed.data.action === "back_to_draft") {
    data.approvedById = null;
    data.approvedAt = null;
    data.rejectionReason = null;
  }

  const label = postLabel(item);
  const name = label.generated ? `${label.name}${item.campaign ? ` for “${cycleName(item.campaign.name)}”` : ""}` : `“${item.title}”`;
  const vouchedFor = vouched.length ? ` They vouched for ${vouched.length} unsupported claim${vouched.length === 1 ? "" : "s"}: ${vouched.map((v) => `"${v.phrase}"`).join(", ")}.` : "";
  const event = {
    workspaceId: ctx.workspace.id,
    type: parsed.data.action === "reject" ? ("rejection" as const) : ("approval" as const),
    actorSummary: ctx.user.email,
    summary:
      parsed.data.action === "approve" ? `${name} approved by ${ctx.user.name}.${vouchedFor} It can now be published.`
      : parsed.data.action === "reject" ? `${name} rejected: ${parsed.data.reason}`
      : `${name} moved to ${target} by ${ctx.user.name}.`,
    meta: { contentItemId: item.id, ...(parsed.data.action === "approve" ? { approverId: ctx.user.id, vouchedClaims: vouched } : {}) },
  };

  // The decision and its audit event are one write (US-065), and it covers only the
  // text that was checked: an edit or another decision in between refuses it.
  const updated = await prisma.$transaction(async (tx) => {
    const { count } = await tx.contentItem.updateMany({ where: { id: item.id, status: item.status, body: item.body }, data: { status: target, ...data } });
    if (count !== 1) return null;
    await recordActivity(event, tx);
    return tx.contentItem.findUniqueOrThrow({ where: { id: item.id } });
  });
  if (!updated) return apiError("This draft changed while you were deciding. Reload it and look again.", 409, { code: "changed" });

  await syncCampaignLifecycle(updated.campaignId);
  return json({ item: updated });
}
