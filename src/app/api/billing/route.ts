import { NextRequest } from "next/server";
import { z } from "zod";
import { apiError, assertSameOrigin, json, readJson, requireWorkspace } from "@/lib/api-utils";
import { requireRole } from "@/lib/permissions";
import { getBillingSelection, selectionSummary, setBillingSelection } from "@/lib/billing/selection";
import { isBillingInterval, isPlanId } from "@/lib/billing/plans";

/**
 * The workspace's plan and billing interval.
 *
 * Recording a choice is not a purchase: no payment provider is connected, so
 * this never charges, invoices or grants anything. It exists so the app can
 * show what the founder picked, and so the checkout that ships later has one
 * stored value to start from.
 *
 * Choosing is a `manage` capability: it is a commercial decision for a product
 * admin, not something an editor can change.
 */

const selectionInput = z.object({
  plan: z.string().max(32),
  interval: z.string().max(16),
});

export async function GET() {
  const ctx = await requireWorkspace();
  if (!ctx) return apiError("Unauthorized", 401);
  const selection = await getBillingSelection(ctx.workspace.id);
  return json({ selection, summary: selectionSummary(selection) });
}

export async function PUT(req: NextRequest) {
  const csrf = assertSameOrigin(req);
  if (csrf) return csrf;
  const ctx = await requireWorkspace();
  if (!ctx) return apiError("Unauthorized", 401);
  const forbidden = requireRole(ctx.membership.role, "manage");
  if (forbidden) return apiError(forbidden, 403);

  const parsed = await readJson(req, selectionInput);
  if (!parsed.ok) return apiError(parsed.message, parsed.status);
  if (!isPlanId(parsed.data.plan)) return apiError("Unknown plan.", 400);
  if (!isBillingInterval(parsed.data.interval)) return apiError("Choose monthly or annual billing.", 400);

  const selection = await setBillingSelection(ctx.workspace.id, parsed.data.plan, parsed.data.interval);
  if (!selection) return apiError("The selection could not be saved.", 500);
  return json({ selection, summary: selectionSummary(selection) });
}
