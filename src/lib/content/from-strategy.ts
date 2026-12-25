import { readBrandVoice } from "@/lib/brand-voice";
import { generationMetaJson } from "@/lib/content/generation-meta";
import { estimateDraftRun } from "@/lib/credits/ledger";
import { finalizeReservation, reserveCredits } from "@/lib/credits/service";
import { campaignForStrategy, syncCampaignLifecycle } from "@/lib/campaign/lifecycle-service";
import { generationBlocked, isLifecycle } from "@/lib/campaign/lifecycle";
import { prisma } from "@/lib/db";
import { recordActivity } from "@/lib/activity";
import { generateContent } from "@/lib/ai/generate";
import { routedProvider } from "@/lib/model/router";
import { CHANNEL_META } from "@/lib/formats";
import type { StrategyBody } from "@/lib/strategy/generate";
import { approvedStrategy, StrategyError } from "@/lib/strategy/service";
import { bannedTerms, checkDraft, formatDraft } from "./checks";
import { loadClaimEvidence } from "./claim-evidence";
import { DISCARDED_STATUSES, draftKey, planDrafts } from "./plan";

/**
 * Write drafts from the approved strategy — US-044.
 *
 * Refused without an approved strategy: content is only ever written from a
 * plan the founder agreed to (US-043). Re-running is safe; a channel and
 * format that already has a live draft for this strategy is skipped.
 * Drafts land in the review queue with their angle and any flags, and only
 * a recorded human approval can move them toward publishing.
 */

export async function writeDraftsFromStrategy(workspaceId: string, opts: { strategyId?: string } = {}) {
  const strategy = opts.strategyId
    ? await prisma.strategy.findFirst({ where: { id: opts.strategyId, workspaceId } })
    : await approvedStrategy(workspaceId);
  if (!strategy) throw new StrategyError("not_found", "Approve a distribution strategy first. Drafts are written from it.", 409);
  if (strategy.status !== "approved") {
    throw new StrategyError("invalid_state", `Strategy v${strategy.version} is ${strategy.status}. Drafts are written only from an approved strategy.`, 409);
  }

  const profile = await prisma.productProfile.findUnique({ where: { workspaceId } });
  if (!profile) throw new StrategyError("no_profile", "Add your product profile first.", 422);
  const voice = readBrandVoice(profile.brandVoice);
  const banned = bannedTerms(voice.avoid);
  const campaign = await campaignForStrategy(workspaceId, strategy);
  const blocked = isLifecycle(campaign.lifecycle) ? generationBlocked(campaign.lifecycle) : null;
  if (blocked) throw new StrategyError("invalid_state", blocked, 409);
  const body = JSON.parse(strategy.body) as StrategyBody;

  const existing = await prisma.contentItem.findMany({
    where: { workspaceId, strategyId: strategy.id, status: { notIn: DISCARDED_STATUSES } },
    select: { id: true, channel: true, format: true },
  });
  const done = new Set(existing.map(draftKey));
  const plan = planDrafts(body).filter((d) => !done.has(draftKey(d)));
  if (plan.length === 0) {
    await syncCampaignLifecycle(campaign.id);
    return { strategyId: strategy.id, version: strategy.version, campaignId: campaign.id, created: [], skipped: existing.length, credits: { estimated: 0, spent: 0 } };
  }

  // US-056: estimate and hold the credits before any model work. A short
  // balance refuses here, with nothing started. The key names this run: a
  // retry of the same run reuses its hold; a later run is charged anew.
  const everCreated = await prisma.contentItem.count({ where: { workspaceId, strategyId: strategy.id } });
  const estimate = estimateDraftRun({ drafts: plan.length, channels: new Set(plan.map((d) => d.channel)).size });
  // A run that stopped before its first draft has already returned its hold, so the next one needs a new key:
  // reusing the old key would write drafts nobody holds credits for.
  const base = `drafts:${strategy.id}:n${everCreated}`;
  const returned = await prisma.creditEntry.count({ where: { workspaceId, kind: "release", OR: [{ reservationKey: base }, { reservationKey: { startsWith: `${base}:r` } }] } });
  const reservationKey = returned ? `${base}:r${returned}` : base;
  await reserveCredits(workspaceId, estimate.total, reservationKey, { campaignId: campaign.id, note: `Drafts from strategy v${strategy.version}` });

  const created: { id: string; channel: string; format: string; flagged: boolean; isFallback: boolean }[] = [];
  // Only model-written drafts are charged. A template draft is what the founder gets when the
  // model failed or its quota ran out; charging for it would bill a failure (blocker 09).
  const spentFor = () => {
    const charged = created.filter((c) => !c.isFallback);
    return charged.length ? estimateDraftRun({ drafts: charged.length, channels: new Set(charged.map((c) => c.channel)).size }).total : 0;
  };
  let stopped: string | null = null;
  try {
  const evidence = (await loadClaimEvidence(workspaceId))(campaign.id, null);
  for (const d of plan) {
    // US-048: pausing or cancelling stops the run here. Drafts already written stay; the rest of the hold goes back.
    const now = await prisma.campaign.findUnique({ where: { id: campaign.id }, select: { lifecycle: true } });
    stopped = now && isLifecycle(now.lifecycle) ? generationBlocked(now.lifecycle) : null;
    if (stopped) break;
    const result = await generateContent({
      channel: d.channel,
      format: d.format,
      angle: d.angle || undefined,
      provider: routedProvider({ workspaceId, purpose: "content_draft" }),
      campaign: null,
      profile: {
        name: profile.name,
        description: profile.description,
        valueProp: profile.valueProp,
        audience: profile.audience || "the target audience",
        positioning: profile.positioning ?? undefined,
      },
      brandVoice: voice,
    });
    const text = formatDraft(d.channel, d.format, result.body);
    const flags = checkDraft({ channel: d.channel, format: d.format, body: text, banned, evidence });
    const item = await prisma.contentItem.create({
      data: {
        workspaceId,
        channel: d.channel,
        format: d.format,
        title: `Strategy v${strategy.version} — ${CHANNEL_META[d.channel].label} ${d.format.replace(/_/g, " ")}`.slice(0, 160),
        body: text,
        status: "ready_for_review",
        campaignId: campaign.id,
        strategyId: strategy.id,
        angle: d.angle || null,
        checks: JSON.stringify(flags),
        generationMeta: generationMetaJson(result, { strategyId: strategy.id }),
        videoExtras: result.videoExtras ? JSON.stringify(result.videoExtras) : "{}",
        sourceRef: `strategy:${strategy.id}`,
      },
    });
    await prisma.contentRevision.create({
      data: { contentItemId: item.id, title: item.title, body: text, note: `Draft from strategy v${strategy.version}: ${result.label}`, authorType: "ai", meta: JSON.stringify({ strategyId: strategy.id, angle: d.angle }) },
    });
    created.push({ id: item.id, channel: d.channel, format: d.format, flagged: flags.length > 0, isFallback: result.isFallback });
  }
  } catch (err) {
    // Charge only for drafts that exist; return the rest of the hold.
    await finalizeReservation(workspaceId, reservationKey, spentFor());
    throw err;
  }
  const spent = spentFor();
  await finalizeReservation(workspaceId, reservationKey, spent);

  if (stopped && created.length === 0) throw new StrategyError("invalid_state", stopped, 409);

  if (created.length) {
    await recordActivity({
      workspaceId,
      type: "content_created",
      actorType: "ai",
      summary: `${created.length} draft${created.length === 1 ? "" : "s"} written from strategy v${strategy.version}${created.some((c) => c.flagged) ? `, ${created.filter((c) => c.flagged).length} flagged for review` : ""}.${stopped ? " Stopped there because the campaign was paused or closed; unused credits were returned." : ""}`,
      meta: { strategyId: strategy.id },
    });
  }
  await syncCampaignLifecycle(campaign.id);
  return { strategyId: strategy.id, version: strategy.version, campaignId: campaign.id, created, skipped: existing.length, credits: { estimated: estimate.total, spent }, ...(stopped ? { stopped } : {}) };
}
