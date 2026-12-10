import { NextRequest } from "next/server";
import { z } from "zod";
import { apiError, assertSameOrigin, json, readJson, requireWorkspace } from "@/lib/api-utils";
import { requireRole } from "@/lib/permissions";
import { acceptProposal, dismissProposal, ProposalError } from "@/lib/chat/proposals";

/**
 * The founder's decision on a chat proposal (R6). Accepting creates the normal
 * record — a draft in the approval queue, or an open recommendation — with the
 * signed-in person as the actor. The agent itself has no tool that can do this.
 */

const schema = z.object({ action: z.enum(["accept", "dismiss"]) });

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const csrf = assertSameOrigin(req);
  if (csrf) return csrf;
  const ctx = await requireWorkspace();
  if (!ctx) return apiError("Unauthorized", 401);
  const forbidden = requireRole(ctx.membership.role, "write");
  if (forbidden) return apiError(forbidden, 403);
  const parsed = await readJson(req, schema);
  if (!parsed.ok) return apiError(parsed.message, parsed.status);
  const { id } = await params;

  try {
    if (parsed.data.action === "dismiss") {
      const proposal = await dismissProposal({ workspaceId: ctx.workspace.id, id, userId: ctx.user.id });
      return json({ proposal, acceptedRef: null, href: null });
    }
    const accepted = await acceptProposal({ workspaceId: ctx.workspace.id, id, userId: ctx.user.id });
    return json(accepted);
  } catch (err) {
    if (err instanceof ProposalError) return apiError(err.message, 409);
    throw err;
  }
}
