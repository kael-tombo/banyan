import { prisma } from "@/lib/db";
import { isBillingInterval, isPlanId, type BillingInterval, type PlanId } from "./plans";

/**
 * What Stripe has actually sold, mirrored from webhook events.
 *
 * The plan and interval stored on the workspace are an intention; a row here is
 * the payment itself. Nothing in this module charges anyone: it records events
 * Stripe already sent, so the app can answer "is there a subscription?" without
 * calling Stripe on every page load.
 */

export type SubscriptionStatus =
  | "active"
  | "trialing"
  | "past_due"
  | "unpaid"
  | "incomplete"
  | "incomplete_expired"
  | "canceled";

/**
 * Statuses that mean the workspace already has a live subscription. A second
 * checkout while one of these exists would bill the founder twice, so checkout
 * refuses; the webhook also cancels a duplicate that slipped through.
 */
export const BLOCKING_STATUSES: readonly SubscriptionStatus[] = [
  "active",
  "trialing",
  "past_due",
  "unpaid",
  "incomplete",
];

export function isBlockingStatus(status: string): status is SubscriptionStatus {
  return (BLOCKING_STATUSES as readonly string[]).includes(status);
}

/** A Stripe status we don't recognise must not be treated as safe to bill again. */
export function normalizeStatus(status: unknown): SubscriptionStatus {
  const known: readonly SubscriptionStatus[] = [
    "active",
    "trialing",
    "past_due",
    "unpaid",
    "incomplete",
    "incomplete_expired",
    "canceled",
  ];
  return typeof status === "string" && (known as readonly string[]).includes(status)
    ? (status as SubscriptionStatus)
    : "incomplete";
}

export function planFrom(value: unknown): PlanId | null {
  return typeof value === "string" && isPlanId(value) ? value : null;
}

export function intervalFrom(value: unknown): BillingInterval | null {
  return typeof value === "string" && isBillingInterval(value) ? value : null;
}

export type SubscriptionRow = {
  externalId: string;
  workspaceId: string;
  plan: PlanId;
  interval: BillingInterval;
  status: SubscriptionStatus;
  currentPeriodEnd: Date | null;
  cancelAtPeriodEnd: boolean;
};

export async function findBlockingSubscription(workspaceId: string) {
  return prisma.billingSubscription.findFirst({
    where: { workspaceId, status: { in: [...BLOCKING_STATUSES] } },
    orderBy: { createdAt: "asc" },
    select: { externalId: true, plan: true, interval: true, status: true },
  });
}

export async function findSubscription(externalId: string): Promise<SubscriptionRow | null> {
  const row = await prisma.billingSubscription.findUnique({ where: { externalId } });
  if (!row) return null;
  return row as SubscriptionRow;
}

export async function saveStripeCustomer(workspaceId: string, customerId: string) {
  await prisma.workspace.update({ where: { id: workspaceId }, data: { stripeCustomerId: customerId } });
}

export async function stripeCustomerIdFor(workspaceId: string): Promise<string | null> {
  const row = await prisma.workspace.findUnique({ where: { id: workspaceId }, select: { stripeCustomerId: true } });
  return row?.stripeCustomerId ?? null;
}

/** Create or refresh the mirror. `workspaceId` is never rewritten on update. */
export async function upsertSubscription(row: SubscriptionRow) {
  return prisma.billingSubscription.upsert({
    where: { externalId: row.externalId },
    create: {
      externalId: row.externalId,
      workspaceId: row.workspaceId,
      plan: row.plan,
      interval: row.interval,
      status: row.status,
      currentPeriodEnd: row.currentPeriodEnd,
      cancelAtPeriodEnd: row.cancelAtPeriodEnd,
    },
    update: {
      plan: row.plan,
      interval: row.interval,
      status: row.status,
      currentPeriodEnd: row.currentPeriodEnd,
      cancelAtPeriodEnd: row.cancelAtPeriodEnd,
    },
  });
}

/**
 * The ledger key for one period's plan credits. A replay of the same invoice,
 * or a duplicate delivery of the same event, reuses the key, so the grant
 * happens exactly once per subscription period.
 */
export function planGrantKey(externalId: string, periodStart: number | string): string {
  return `plan-grant:${externalId}:${periodStart}`;
}

export async function eventAlreadyApplied(eventId: string): Promise<boolean> {
  return Boolean(await prisma.billingEvent.findUnique({ where: { id: eventId }, select: { id: true } }));
}

export async function recordBillingEvent(eventId: string, type: string, workspaceId: string | null) {
  try {
    await prisma.billingEvent.create({ data: { id: eventId, type, workspaceId } });
  } catch (err) {
    // A concurrent delivery inserted it first: the work is already done.
    if ((err as { code?: string }).code !== "P2002") throw err;
  }
}
