import { createHash } from "node:crypto";
import { prisma } from "@/lib/db";
import { contextBlock, loadBusinessContext, safeJSON } from "@/lib/agents/handlers/common";
import { FORMAT_GUIDE } from "@/lib/ai/generate";
import { bannedTerms, checkDraft, CRITIC_KINDS, formatDraft, parseFlags, X_POST_LIMIT, type CriticKind, type DraftFlag } from "@/lib/content/checks";
import { CHANNEL_LIMITS, CHANNEL_META, isChannel, isFormatFor, type Channel } from "@/lib/formats";

/**
 * What Banyan's tools do when an agent calls them (ADR-006 §3). The host binds each to one
 * workspace through the session's metadata, so no input names a workspace or a task.
 *
 * Every write is idempotent. OpenCode's recovery is at-least-once: after a crash a model
 * may call a tool again (conformance V07), and the second call must change nothing.
 */

export class ToolRefused extends Error {}

/** Re-checked on every call, so a pause or an archive stops a running agent at its next tool call. */
async function assertAgentsMayAct(workspaceId: string): Promise<void> {
  const ws = await prisma.workspace.findUnique({ where: { id: workspaceId }, select: { status: true, agentsPausedAt: true } });
  if (!ws) throw new ToolRefused("This product no longer exists.");
  if (ws.status === "archived") throw new ToolRefused("This product is archived; its agents have stopped.");
  if (ws.agentsPausedAt) throw new ToolRefused("The founder paused this product's agents.");
}

export async function readContext(workspaceId: string): Promise<string> {
  await assertAgentsMayAct(workspaceId);
  return contextBlock(await loadBusinessContext(workspaceId));
}

// ---- Results (R6): recorded outcomes only ----

const clip = (text: string | null | undefined, max: number): string => {
  const t = (text ?? "").replace(/\s+/g, " ").trim();
  return t.length > max ? `${t.slice(0, max - 1)}…` : t;
};

const day = (d: Date | null | undefined) => (d ? d.toISOString().slice(0, 10) : "date not recorded");

/**
 * What Banyan actually recorded: the first-party funnel, confirmed publications, tracked
 * links, recorded campaign metrics and experiment conclusions. Read-only, workspace-scoped,
 * and honest by construction: a true zero is printed as 0, and anything Banyan does not
 * measure (impressions no provider reports, revenue, market data) is absent rather than
 * estimated. This is the tool the commander answers "how is it going?" from.
 */
export async function readResults(workspaceId: string): Promise<string> {
  await assertAgentsMayAct(workspaceId);
  const [publicationGroups, recentPublished, linkTotals, links, visits, signups, activations, experiments, metrics] = await Promise.all([
    prisma.publication.groupBy({
      by: ["status", "manual"],
      where: { contentItem: { workspaceId } },
      _count: { _all: true },
    }),
    prisma.publication.findMany({
      where: { contentItem: { workspaceId }, status: "published" },
      orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
      take: 5,
      select: { manual: true, provider: true, externalUrl: true, publishedAt: true, contentItem: { select: { channel: true, title: true } } },
    }),
    prisma.trackedLink.aggregate({ where: { workspaceId }, _count: { _all: true }, _sum: { clicks: true }, _max: { lastClickAt: true } }),
    prisma.trackedLink.findMany({
      where: { workspaceId },
      orderBy: [{ clicks: "desc" }, { createdAt: "desc" }],
      take: 5,
      select: { slug: true, targetUrl: true, clicks: true, lastClickAt: true },
    }),
    prisma.metricEvent.count({ where: { workspaceId, type: "visit" } }),
    prisma.metricEvent.count({ where: { workspaceId, type: "signup" } }),
    prisma.metricEvent.count({ where: { workspaceId, type: "onboarding_complete" } }),
    prisma.experiment.findMany({
      where: { workspaceId },
      orderBy: [{ decidedAt: "desc" }, { updatedAt: "desc" }],
      take: 5,
      select: { title: true, status: true, successMetric: true, results: true, interpretation: true, limitations: true, nextAction: true, decidedAt: true },
    }),
    prisma.campaignMetric.findMany({
      where: { workspaceId },
      orderBy: { recordedAt: "desc" },
      take: 5,
      select: { metric: true, value: true, source: true, recordedAt: true, note: true, campaign: { select: { name: true } } },
    }),
  ]);

  const statusCount = (status: string) =>
    publicationGroups.filter((g) => g.status === status).reduce((n, g) => n + g._count._all, 0);
  const providerConfirmed = publicationGroups
    .filter((g) => g.status === "published" && !g.manual)
    .reduce((n, g) => n + g._count._all, 0);
  const manualPublications = publicationGroups
    .filter((g) => g.status === "published" && g.manual)
    .reduce((n, g) => n + g._count._all, 0);
  const publishedTotal = providerConfirmed + manualPublications;

  const lines: string[] = [
    "Recorded results for this product. Only stored records are included: a 0 is a true zero, and anything Banyan does not measure is absent rather than estimated.",
    "",
    "First-party funnel (all time):",
    `- Tracked visits: ${visits}`,
    `- Signups recorded from tracked traffic or a recorded source: ${signups}`,
    `- Onboarding completed: ${activations}`,
    "",
    "Publications:",
    `- Published: ${publishedTotal} (${providerConfirmed} provider-confirmed, ${manualPublications} recorded manually)`,
    `- Blocked: ${statusCount("blocked")}; failed: ${statusCount("failed")}; waiting to publish: ${statusCount("scheduled") + statusCount("attempting")}`,
  ];
  if (publishedTotal === 0) {
    lines.push("- No publication has been confirmed yet, so there is no live post to measure.");
  } else if (recentPublished.length > 0) {
    lines.push("Most recent confirmed publications:");
    for (const p of recentPublished) {
      const how = p.manual ? "recorded manually" : `provider-confirmed via ${p.provider}`;
      lines.push(`- ${p.contentItem.channel}: "${clip(p.contentItem.title, 80)}" — ${p.externalUrl ?? "no live URL recorded"} (${how}, ${day(p.publishedAt)})`);
    }
  }

  const totalClicks = linkTotals._sum.clicks ?? 0;
  lines.push("", "Tracked links:");
  if (linkTotals._count._all === 0) {
    lines.push("- None created, so no visits or signups can be attributed to a post.");
  } else {
    lines.push(`- ${linkTotals._count._all} link(s), ${totalClicks} click(s) in total, last click ${day(linkTotals._max.lastClickAt)}.`);
    for (const l of links) lines.push(`- ${l.slug} → ${clip(l.targetUrl, 120)}: ${l.clicks} click(s), last ${day(l.lastClickAt)}`);
  }

  lines.push("", "Experiments:");
  if (experiments.length === 0) {
    lines.push("- None recorded, so there is no measured verdict to cite.");
  } else {
    for (const e of experiments) {
      const head = `- "${clip(e.title, 80)}" — ${e.status}; metric: ${clip(e.successMetric, 60)}`;
      if (e.status === "complete" && e.interpretation) {
        lines.push(`${head}. Conclusion: ${clip(e.interpretation, 300)}${e.limitations ? ` Limits: ${clip(e.limitations, 160)}.` : ""}${e.nextAction ? ` Next: ${clip(e.nextAction, 160)}.` : ""} (decided ${day(e.decidedAt)})`);
      } else if (e.status === "complete") {
        lines.push(`${head}. Complete, but no conclusion has been recorded, so treat the outcome as unresolved.`);
      } else {
        lines.push(`${head}. No verdict yet (${e.status}).`);
      }
    }
  }

  lines.push("", "Recorded campaign metrics (entered by hand or reported by a provider, never estimated):");
  if (metrics.length === 0) {
    lines.push("- None recorded.");
  } else {
    for (const m of metrics) {
      const value = typeof m.value === "number" && Number.isFinite(m.value) ? m.value : null;
      lines.push(`- ${clip(m.campaign.name, 80)}: ${clip(m.metric, 40)} = ${value ?? "value not recorded"} (${m.source === "provider" ? "provider-reported" : "entered by hand"}, ${day(m.recordedAt)})${m.note ? ` — ${clip(m.note, 120)}` : ""}`);
    }
  }

  lines.push("", "A missing number above is not zero unless it says 0; Banyan shows only what it recorded.");
  return lines.join("\n");
}

// ---- Chat proposals (R6): the commander proposes, the founder accepts ----

/**
 * A chat turn has no AgentTask, so its proposals are rows in `ChatProposal`: stored, shown in the
 * chat, and inert until a person accepts them. Accepting creates the normal record (a draft in the
 * approval queue, or an open recommendation) — the agent itself still cannot approve or publish.
 */
export type ChatPostInput = { channel: string; format: string; body: string; title?: string };
export type ChatRecommendationInput = {
  title: string;
  rationale: string;
  evidence: string;
  confidence?: string;
  uncertainty?: string;
};

const proposalKey = (kind: string, parts: string[]) =>
  `${kind}:${createHash("sha256").update(parts.join("\u0000")).digest("hex").slice(0, 20)}`;

/** One post the founder can review. Validated against the same channel rules the writer task uses. */
export async function proposeChatPost(workspaceId: string, input: ChatPostInput): Promise<{ id: string; status: string; checks: string[] }> {
  if (!input.channel || !isChannel(input.channel) || !input.format || !isFormatFor(input.channel, input.format)) {
    throw new ToolRefused(`Pick a channel and one of its formats: ${Object.keys(CHANNEL_META).join(", ")}.`);
  }
  const channel = input.channel;
  const format = input.format;
  const body = formatDraft(channel, format, input.body ?? "");
  if (body.length < 20) throw new ToolRefused("A post needs at least a full sentence.");
  const limit = draftLimit(channel, format);
  if (!(channel === "x" && format === "thread") && body.length > limit) {
    throw new ToolRefused(`The post is ${body.length} characters; the limit is ${limit}. Shorten it and propose again.`);
  }
  await assertAgentsMayAct(workspaceId);
  const title = (input.title ?? "").trim().slice(0, 160) || `${CHANNEL_META[channel].label} ${format} from chat`;
  const profile = await prisma.productProfile.findUnique({ where: { workspaceId }, select: { brandVoice: true } });
  const voice = safeJSON<Voice>(profile?.brandVoice ?? "{}", {});
  const flags = checkDraft({ channel, format, body, banned: bannedTerms(voice.avoid) });
  const dedupeKey = proposalKey("draft", [channel, format, body]);
  return saveProposal(workspaceId, {
    kind: "draft",
    title,
    summary: `${CHANNEL_META[channel].label} ${format}: ${clip(body, 160)}`,
    payload: JSON.stringify({ channel, format, body, title, flags }),
    dedupeKey,
  }).then((row) => ({ id: row.id, status: row.status, checks: flags.map((f) => f.message) }));
}

/** One evidence-backed next move. Refuses without a citation: an uncited recommendation is a guess. */
export async function proposeRecommendation(
  workspaceId: string,
  input: ChatRecommendationInput
): Promise<{ id: string; status: string }> {
  const title = (input.title ?? "").trim().slice(0, 120);
  if (title.length < 5) throw new ToolRefused("Give the recommendation a short title (5 to 120 characters).");
  const rationale = (input.rationale ?? "").trim().slice(0, 800);
  if (rationale.length < 20) throw new ToolRefused("Explain in at least a sentence why this is the next move.");
  const evidence = (input.evidence ?? "")
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, 4)
    .map((summary) => ({ summary: summary.slice(0, 300) }));
  if (evidence.length === 0) throw new ToolRefused("Cite at least one recorded result or observation as evidence.");
  const confidence = ["low", "medium", "high"].includes(input.confidence ?? "") ? (input.confidence as string) : "low";
  const uncertainty = (input.uncertainty ?? "").trim().slice(0, 400);
  if (confidence === "high" && !uncertainty) {
    throw new ToolRefused("High confidence needs a stated uncertainty or limitation. Without one, use medium.");
  }
  await assertAgentsMayAct(workspaceId);
  const dedupeKey = proposalKey("recommendation", [title, rationale, evidence.map((e) => e.summary).join("|")]);
  const row = await saveProposal(workspaceId, {
    kind: "recommendation",
    title,
    summary: clip(rationale, 200),
    payload: JSON.stringify({ rationale, evidence, confidence, uncertainty }),
    dedupeKey,
  });
  return { id: row.id, status: row.status };
}

/** Idempotent by content: a replayed call (OpenCode recovery is at-least-once) adopts the existing row. */
async function saveProposal(
  workspaceId: string,
  data: { kind: "draft" | "recommendation"; title: string; summary: string; payload: string; dedupeKey: string }
): Promise<{ id: string; status: string }> {
  const existing = await prisma.chatProposal.findUnique({
    where: { workspaceId_dedupeKey: { workspaceId, dedupeKey: data.dedupeKey } },
    select: { id: true, status: true },
  });
  if (existing) return existing;
  try {
    return await prisma.chatProposal.create({ data: { workspaceId, ...data }, select: { id: true, status: true } });
  } catch (err) {
    if ((err as { code?: string }).code !== "P2002") throw err;
    const winner = await prisma.chatProposal.findUnique({
      where: { workspaceId_dedupeKey: { workspaceId, dedupeKey: data.dedupeKey } },
      select: { id: true, status: true },
    });
    if (!winner) throw err;
    return winner;
  }
}

export type NoteInput = { text: string; provenance: "hypothesis" | "external_observation"; source?: string };

/** A task records at most this many notes; past it, the agent is told to finish. */
export const MAX_NOTES_PER_TASK = 12;

export function noteKey(taskId: string, text: string): string {
  const normalized = text.trim().replace(/\s+/g, " ").toLowerCase();
  return `note:${taskId.slice(-8)}:${createHash("sha256").update(normalized).digest("hex").slice(0, 12)}`;
}

export async function recordNote(workspaceId: string, taskId: string, input: NoteInput): Promise<{ id: string; key: string }> {
  const text = input.text.trim().replace(/\s+/g, " ");
  if (text.length < 10) throw new ToolRefused("A note needs at least one full sentence.");
  if (text.length > 600) throw new ToolRefused("A note is at most 600 characters. Split it.");
  if (input.provenance === "external_observation" && !input.source?.trim()) {
    throw new ToolRefused("An external observation needs its source. Without one, record it as a hypothesis.");
  }
  await assertAgentsMayAct(workspaceId);
  const key = noteKey(taskId, text);
  const existing = await prisma.profileFact.findUnique({ where: { workspaceId_category_key: { workspaceId, category: "research", key } }, select: { id: true } });
  if (existing) return { id: existing.id, key };
  if ((await countTaskNotes(workspaceId, taskId)) >= MAX_NOTES_PER_TASK) {
    throw new ToolRefused(`This task already has ${MAX_NOTES_PER_TASK} notes. Finish with your answer.`);
  }
  const row = await prisma.profileFact.upsert({
    where: { workspaceId_category_key: { workspaceId, category: "research", key } },
    create: {
      workspaceId,
      category: "research",
      key,
      value: text,
      provenance: input.provenance,
      confidence: "low",
      source: input.source?.trim() ? `${input.source.trim().slice(0, 200)} · task:${taskId}` : `task:${taskId}`,
      createdBy: `agent:researcher task:${taskId}`,
    },
    update: {},
    select: { id: true },
  });
  return { id: row.id, key };
}

/** The notes this task has actually recorded (both runtimes write them through recordNote). */
export async function countTaskNotes(workspaceId: string, taskId: string): Promise<number> {
  return prisma.profileFact.count({ where: { workspaceId, category: "research", source: { endsWith: `task:${taskId}` } } });
}

// ---- Drafting (R3): a writer proposes one post per task, a critic flags it ----

/** What a drafting task is about. Comes from the task, never from the model. */
export type DraftTask = { taskId: string; channel?: string; format?: string; campaignId?: string };

type Voice = { tone?: string; language?: string; avoid?: string; cta?: string };

function draftTarget(task: DraftTask): { channel: Channel; format: string } {
  if (!task.channel || !isChannel(task.channel) || !task.format || !isFormatFor(task.channel, task.format)) {
    throw new ToolRefused("This task has no valid channel and format.");
  }
  return { channel: task.channel, format: task.format };
}

const draftLimit = (channel: Channel, format: string) => (channel === "x" && format !== "thread" ? X_POST_LIMIT : CHANNEL_LIMITS[channel]);
const sourceRef = (taskId: string) => `task:${taskId}`;

export async function channelRules(workspaceId: string, task: DraftTask): Promise<string> {
  await assertAgentsMayAct(workspaceId);
  const { channel, format } = draftTarget(task);
  const [profile, campaign] = await Promise.all([
    prisma.productProfile.findUnique({ where: { workspaceId } }),
    task.campaignId ? prisma.campaign.findFirst({ where: { id: task.campaignId, workspaceId } }) : null,
  ]);
  const voice = safeJSON<Voice>(profile?.brandVoice ?? "{}", {});
  const banned = bannedTerms(voice.avoid);
  return [
    `Channel: ${CHANNEL_META[channel].label}; format: ${format}.`,
    `Format guide: ${FORMAT_GUIDE[channel]?.[format] ?? "write natively for this channel and format."}`,
    `Length limit: ${draftLimit(channel, format)} characters${channel === "x" && format === "thread" ? " per post; separate posts with a blank line" : ""}.`,
    `Brand voice: tone ${voice.tone || "direct, plain-spoken"}; language ${voice.language || "English"}.`,
    banned.length ? `Never use these terms: ${banned.join(", ")}.` : "",
    `Call to action: ${voice.cta || campaign?.cta || "Try the product"}.`,
    campaign ? `Campaign: ${campaign.name} (objective: ${campaign.objective}).` : "",
    campaign?.keyMessage ? `Key message: ${campaign.keyMessage}` : "",
    campaign?.evidence ? `Supporting evidence, the only claims allowed: ${campaign.evidence}` : "",
    "Use only facts from the context. No numbers, prices, testimonials or results that are not given. No URLs, @handles or placeholders; Banyan adds the link. Name the product at least once.",
  ]
    .filter(Boolean)
    .join("\n");
}

/**
 * Saves the task's draft, or revises it while it is still the agent's. One draft per task, found by
 * its source, so a repeated or resumed call updates instead of adding a second. Returns the checks
 * the founder will see, so the writer can fix them before finishing.
 */
export async function proposeDraft(workspaceId: string, task: DraftTask, input: { body: string }): Promise<{ id: string; length: number; checks: string[] }> {
  const { channel, format } = draftTarget(task);
  const body = formatDraft(channel, format, input.body ?? "");
  if (body.length < 20) throw new ToolRefused("A draft needs at least a full sentence.");
  const limit = draftLimit(channel, format);
  if (!(channel === "x" && format === "thread") && body.length > limit) {
    throw new ToolRefused(`The draft is ${body.length} characters; the limit is ${limit}. Shorten it and save again.`);
  }
  await assertAgentsMayAct(workspaceId);
  const existing = await prisma.contentItem.findFirst({ where: { workspaceId, sourceRef: sourceRef(task.taskId) }, select: { id: true, status: true } });
  if (existing && existing.status !== "draft") throw new ToolRefused("This task's draft was already submitted for review. Finish now.");
  let id = existing?.id;
  if (id) {
    await prisma.contentItem.update({ where: { id }, data: { body } });
  } else {
    const campaign = task.campaignId ? await prisma.campaign.findFirst({ where: { id: task.campaignId, workspaceId }, select: { id: true, name: true } }) : null;
    try {
      const created = await prisma.contentItem.create({
        data: {
          workspaceId,
          campaignId: campaign?.id ?? null,
          channel,
          format,
          title: `${campaign?.name ?? "Standalone"} — ${channel} ${format}`.slice(0, 160),
          body,
          // Not in the review queue yet: the task finishes it after the critic has looked.
          status: "draft",
          sourceRef: sourceRef(task.taskId),
        },
        select: { id: true },
      });
      id = created.id;
    } catch (err) {
      if ((err as { code?: string }).code !== "P2002") throw err;
      // A replayed or concurrent call won the race — the partial unique index on
      // (workspaceId, sourceRef) makes one draft per task a database guarantee, not a
      // timing assumption. Adopt the winner's row instead of failing the tool.
      const winner = await prisma.contentItem.findFirst({ where: { workspaceId, sourceRef: sourceRef(task.taskId) }, select: { id: true, status: true } });
      if (!winner) throw err;
      if (winner.status !== "draft") throw new ToolRefused("This task's draft was already submitted for review. Finish now.");
      id = winner.id;
      await prisma.contentItem.update({ where: { id }, data: { body } });
    }
  }
  const profile = await prisma.productProfile.findUnique({ where: { workspaceId }, select: { brandVoice: true } });
  const checks = checkDraft({ channel, format, body, banned: bannedTerms(safeJSON<Voice>(profile?.brandVoice ?? "{}", {}).avoid) }).map((f) => f.message);
  return { id, length: body.length, checks };
}

/** The draft a drafting task produced, if any. */
export function findTaskDraft(workspaceId: string, taskId: string) {
  return prisma.contentItem.findFirst({ where: { workspaceId, sourceRef: sourceRef(taskId) } });
}

export const MAX_CRITIC_FLAGS = 10;
const CRITIC_LABEL: Record<CriticKind, string> = {
  unsupported_claim: "an unsupported claim",
  off_voice: "off-voice copy",
  banned_term: "a banned term",
  risky_topic: "a risky topic",
  unchecked: "nothing: it could not review the draft",
};

/** Flags on one draft are read, changed and written back; calls in one model turn run in parallel, so they queue. */
const flagQueues = new Map<string, Promise<unknown>>();

export async function flagDraft(workspaceId: string, task: DraftTask, input: { kind: string; excerpt: string; note: string }): Promise<{ flags: number }> {
  if (!(CRITIC_KINDS as readonly string[]).includes(input.kind) || input.kind === "unchecked") {
    throw new ToolRefused(`kind must be one of: ${CRITIC_KINDS.filter((k) => k !== "unchecked").join(", ")}.`);
  }
  const excerpt = (input.excerpt ?? "").trim().slice(0, 200);
  const note = (input.note ?? "").trim().slice(0, 300);
  if (!excerpt || !note) throw new ToolRefused("Quote the exact words (excerpt) and say why (note).");
  await assertAgentsMayAct(workspaceId);
  const kind = input.kind as CriticKind;
  return addCriticFlag(workspaceId, task.taskId, { code: "critic", kind, excerpt, message: `The critic flagged ${CRITIC_LABEL[kind]}: "${excerpt}". ${note}` });
}

/** Also used by the task itself to record that the critic could not review the draft. */
export async function addCriticFlag(workspaceId: string, taskId: string, flag: Extract<DraftFlag, { code: "critic" }>): Promise<{ flags: number }> {
  const item = await findTaskDraft(workspaceId, taskId);
  if (!item) throw new ToolRefused("There is no draft for this task yet.");
  const previous = flagQueues.get(item.id) ?? Promise.resolve();
  const next = previous.then(async () => {
    const current = await prisma.contentItem.findUnique({ where: { id: item.id }, select: { checks: true } });
    const flags = parseFlags(current?.checks);
    const same = (f: DraftFlag) => f.code === "critic" && f.kind === flag.kind && f.excerpt.toLowerCase() === flag.excerpt.toLowerCase();
    if (!flags.some(same)) {
      if (flags.filter((f) => f.code === "critic").length >= MAX_CRITIC_FLAGS) throw new ToolRefused(`The draft already has ${MAX_CRITIC_FLAGS} flags. Finish now.`);
      flags.push(flag);
      await prisma.contentItem.update({ where: { id: item.id }, data: { checks: JSON.stringify(flags) } });
    }
    return { flags: flags.filter((f) => f.code === "critic").length };
  });
  flagQueues.set(item.id, next.catch(() => {}));
  return next;
}
