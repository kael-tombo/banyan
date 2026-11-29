import { prisma } from "@/lib/db";
import {
  describeSelection,
  isBillingInterval,
  isPlanId,
  planById,
  type BillingInterval,
  type PlanId,
} from "./plans";

/**
 * The workspace's recorded billing choice.
 *
 * A row can hold anything: the columns are plain text, and older rows predate
 * this feature. So reads go through a validator that returns null for an
 * unknown plan or interval instead of handing the UI a plan that does not
 * exist. A selection is a recorded intent — nothing here charges anyone.
 */
export type BillingSelection = {
  plan: PlanId;
  interval: BillingInterval;
  selectedAt: string | null;
};

export type BillingSelectionRow = {
  billingPlan: string | null;
  billingInterval: string | null;
  billingSelectedAt: Date | null;
};

/** Pure: the stored columns as a selection, or null when they are not a valid plan. */
export function readStoredSelection(row: BillingSelectionRow): BillingSelection | null {
  if (!isPlanId(row.billingPlan) || !isBillingInterval(row.billingInterval)) return null;
  const plan = planById(row.billingPlan);
  if (!plan) return null;
  return {
    plan: plan.id,
    interval: row.billingInterval,
    selectedAt: row.billingSelectedAt?.toISOString() ?? null,
  };
}

const SELECTION_FIELDS = {
  billingPlan: true,
  billingInterval: true,
  billingSelectedAt: true,
} as const;

export async function getBillingSelection(workspaceId: string): Promise<BillingSelection | null> {
  const row = await prisma.workspace.findUnique({ where: { id: workspaceId }, select: SELECTION_FIELDS });
  return row ? readStoredSelection(row) : null;
}

/** Replace the workspace's choice. Validated by the caller before it gets here. */
export async function setBillingSelection(
  workspaceId: string,
  plan: PlanId,
  interval: BillingInterval,
): Promise<BillingSelection | null> {
  const row = await prisma.workspace.update({
    where: { id: workspaceId },
    data: { billingPlan: plan, billingInterval: interval, billingSelectedAt: new Date() },
    select: SELECTION_FIELDS,
  });
  return readStoredSelection(row);
}

/** What the selection means in words, or null when there is none. */
export function selectionSummary(selection: BillingSelection | null): string | null {
  if (!selection) return null;
  const plan = planById(selection.plan);
  return plan ? describeSelection(plan, selection.interval) : null;
}
