import { prisma } from "@/lib/db";

/**
 * Chat proposals (R6). A command-center turn has no AgentTask, so its proposals
 * live in `ChatProposal` until a founder decides. This module is the only place
 * an acceptance turns a proposal into a canonical record — a draft in the
 * approval queue, or an open recommendation — and it is always a person's action.
 *
 * Accepting is idempotent: a second click returns the record the first click
 * created instead of adding another. The status claim is conditional, so two
 * concurrent clicks cannot both create a row.
 */

export class ProposalError extends Error {}

export type PostPayload = {
  channel: string;
  format: string;
  body: string;
  title: string;
  flags?: { code: string; message: string }[];
};

export type RecommendationPayload = {
  rationale: string;
  evidence: { summary: string; source?: string }[];
  confidence: string;
  uncertainty: string;
};

export type ChatProposalDTO = {
  id: string;
  kind: string;
  title: string;
  summary: string;
  payload: string;
  acceptedRef: string | null;
  createdAt: string;
};

export const PROPOSAL_TAKE = 5;

export function toProposalDTO(p: {
  id: string;
  kind: string;
  title: string;
  summary: string;
  payload: string;
  acceptedRef: string | null;
  createdAt: Date;
}): ChatProposalDTO {
  return {
    id: p.id,
    kind: p.kind,
    title: p.title,
    summary: p.summary,
    payload: p.payload,
    acceptedRef: p.acceptedRef,
    createdAt: p.createdAt.toISOString(),
  };
}

export function parsePostPayload(raw: string): PostPayload | null {
  try {
    const p = JSON.parse(raw) as Partial<PostPayload>;
    return typeof p.body === "string" && typeof p.channel === "string" && typeof p.format === "string" ? (p as PostPayload) : null;
  } catch {
    return null;
  }
}

export function parseRecommendationPayload(raw: string): RecommendationPayload | null {
  try {
    const p = JSON.parse(raw) as Partial<RecommendationPayload>;
    return typeof p.rationale === "string" && Array.isArray(p.evidence) ? (p as RecommendationPayload) : null;
  } catch {
    return null;
  }
}

/** Open proposals, newest first, for the chat panel and the API's GET. */
export async function listOpenProposals(workspaceId: string): Promise<ChatProposalDTO[]> {
  const rows = await prisma.chatProposal.findMany({
    where: { workspaceId, status: "open" },
    orderBy: { createdAt: "desc" },
    take: PROPOSAL_TAKE,
  });
  return rows.map(toProposalDTO);
}

const hrefFor = (kind: string) => (kind === "draft" ? "/app/approvals" : "/app/opportunities");

export async function acceptProposal(args: {
  workspaceId: string;
  id: string;
  userId: string;
}): Promise<{ proposal: ChatProposalDTO; acceptedRef: string; href: string }> {
  const result = await prisma.$transaction(
    async (tx) => {
      const proposal = await tx.chatProposal.findFirst({ where: { id: args.id, workspaceId: args.workspaceId } });
      if (!proposal) throw new ProposalError("That proposal no longer exists.");
      if (proposal.status === "dismissed") throw new ProposalError("That proposal was dismissed. Ask Banyan for a new one.");
      if (proposal.status === "accepted" && proposal.acceptedRef) return { proposal, acceptedRef: proposal.acceptedRef };

      // Claim first: only a still-open row moves to accepted, so two clicks create one record.
      const claimed = await tx.chatProposal.updateMany({
        where: { id: proposal.id, workspaceId: args.workspaceId, status: "open" },
        data: { status: "accepted", decidedAt: new Date(), decidedById: args.userId },
      });
      if (claimed.count === 0) {
        const now = await tx.chatProposal.findFirst({ where: { id: args.id, workspaceId: args.workspaceId } });
        if (now?.status === "accepted" && now.acceptedRef) return { proposal: now, acceptedRef: now.acceptedRef };
        throw new ProposalError("That proposal was already decided.");
      }

      let acceptedRef: string;
      if (proposal.kind === "draft") {
        const payload = parsePostPayload(proposal.payload);
        if (!payload) throw new ProposalError("That draft proposal is unreadable; ask Banyan again.");
        const item = await tx.contentItem.create({
          data: {
            workspaceId: args.workspaceId,
            channel: payload.channel,
            format: payload.format,
            title: payload.title.slice(0, 160),
            body: payload.body,
            // The founder accepted it into the review queue; approval is still a separate act.
            status: "ready_for_review",
            sourceRef: `chat:${proposal.id}`,
            checks: JSON.stringify(payload.flags ?? []),
          },
          select: { id: true },
        });
        acceptedRef = item.id;
      } else if (proposal.kind === "recommendation") {
        const payload = parseRecommendationPayload(proposal.payload);
        if (!payload) throw new ProposalError("That recommendation proposal is unreadable; ask Banyan again.");
        const rec = await tx.recommendation.create({
          data: {
            workspaceId: args.workspaceId,
            title: proposal.title,
            rationale: payload.rationale,
            evidence: JSON.stringify(payload.evidence),
            confidence: payload.confidence,
            uncertainty: payload.uncertainty,
            status: "open",
            producedBy: "agent:commander",
          },
          select: { id: true },
        });
        acceptedRef = rec.id;
      } else {
        throw new ProposalError(`Unknown proposal kind "${proposal.kind}".`);
      }

      const updated = await tx.chatProposal.update({
        where: { id: proposal.id },
        data: { acceptedRef },
      });
      return { proposal: updated, acceptedRef };
    },
    { isolationLevel: "Serializable" }
  );

  return { ...result, proposal: toProposalDTO(result.proposal), href: hrefFor(result.proposal.kind) };
}

export async function dismissProposal(args: { workspaceId: string; id: string; userId: string }): Promise<ChatProposalDTO> {
  const proposal = await prisma.chatProposal.findFirst({ where: { id: args.id, workspaceId: args.workspaceId } });
  if (!proposal) throw new ProposalError("That proposal no longer exists.");
  if (proposal.status === "accepted") throw new ProposalError("That proposal was already accepted; it is in your review queue.");
  if (proposal.status === "dismissed") return toProposalDTO(proposal);
  const updated = await prisma.chatProposal.update({
    where: { id: proposal.id },
    data: { status: "dismissed", decidedAt: new Date(), decidedById: args.userId },
  });
  return toProposalDTO(updated);
}
