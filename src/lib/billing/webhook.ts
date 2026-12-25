import { MONTHS_PER_YEAR, planById, type BillingInterval, type PlanId } from "./plans";
import { normalizeStatus, planFrom, intervalFrom, planGrantKey, type SubscriptionRow } from "./subscriptions";

/**
 * Applying a Stripe event.
 *
 * Stripe delivers at least once and out of order, so every branch is written to
 * be repeatable: the subscription mirror is an upsert by Stripe's id, and plan
 * credits use one ledger key per subscription period. The processed-event row is
 * recorded last, so a crash mid-handler is retried rather than silently lost.
 *
 * The dependencies are injected so the decisions can be tested without Stripe or
 * a database; src/app/api/webhooks/stripe/route.ts wires the real ones.
 */

export type StripeEventEnvelope = {
  id: string;
  type: string;
  data: { object: Record<string, unknown> };
};

export type WebhookDeps = {
  eventAlreadyApplied(eventId: string): Promise<boolean>;
  recordEvent(eventId: string, type: string, workspaceId: string | null): Promise<void>;
  findSubscription(externalId: string): Promise<SubscriptionRow | null>;
  findBlockingSubscription(workspaceId: string): Promise<{ externalId: string; status: string } | null>;
  saveStripeCustomer(workspaceId: string, customerId: string): Promise<void>;
  upsertSubscription(row: SubscriptionRow): Promise<unknown>;
  grantCredits(workspaceId: string, amount: number, key: string, note: string, expiresAt: Date | null): Promise<unknown>;
  cancelSubscription(externalId: string): Promise<boolean>;
};

export type WebhookResult = {
  outcome: "applied" | "ignored" | "duplicate" | "duplicate-cancelled";
  detail?: string;
};

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" ? (value as Record<string, unknown>) : {};
}

function text(value: unknown): string | null {
  return typeof value === "string" && value.trim() !== "" ? value : null;
}

function seconds(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

/** The subscription metadata Stripe copies from checkout onto its invoices. */
function subscriptionMetadata(invoice: Record<string, unknown>): Record<string, unknown> {
  const parent = record(invoice.parent);
  const fromParent = record(record(parent.subscription_details).metadata);
  if (Object.keys(fromParent).length > 0) return fromParent;
  return record(record(invoice.subscription_details).metadata);
}

function invoiceSubscriptionId(invoice: Record<string, unknown>): string | null {
  const direct = text(invoice.subscription);
  if (direct) return direct;
  const parent = record(invoice.parent);
  return text(record(parent.subscription_details).subscription);
}

/** Start of the period the invoice paid for; the grant key is scoped to it. */
function invoicePeriodStart(invoice: Record<string, unknown>): number | null {
  const lines = record(invoice.lines);
  const first = Array.isArray(lines.data) ? record(lines.data[0]) : {};
  return seconds(record(first.period).start) ?? seconds(invoice.created);
}

/**
 * The billing interval the invoice line itself covers, when nothing recorded
 * says. A line spanning more than ~half a year is an annual period.
 */
function invoiceLineInterval(invoice: Record<string, unknown>): BillingInterval | null {
  const lines = record(invoice.lines);
  const period = record((Array.isArray(lines.data) ? record(lines.data[0]) : {}).period);
  const start = seconds(period.start);
  const end = seconds(period.end);
  if (start === null || end === null || end <= start) return null;
  return end - start > 180 * 86_400 ? "annual" : "monthly";
}

/**
 * End of the period the invoice paid for: when its credits lapse (no rollover).
 * The invoice's own period_end is not it: on a subscription invoice that is
 * where the new period starts. Without line periods it is counted from the start.
 */
export function paidPeriodEnd(invoice: Record<string, unknown>, start: number, interval: BillingInterval): Date {
  const data = record(invoice.lines).data;
  const ends = (Array.isArray(data) ? data : []).map((l) => seconds(record(record(l).period).end)).filter((e): e is number => e !== null && e > start);
  if (ends.length > 0) return new Date(Math.max(...ends) * 1000);
  const end = new Date(start * 1000);
  const day = end.getUTCDate();
  end.setUTCMonth(end.getUTCMonth() + (interval === "annual" ? MONTHS_PER_YEAR : 1));
  if (end.getUTCDate() !== day) end.setUTCDate(0); // 31 January + 1 month is the last day of February
  return end;
}

/**
 * Plan credits one paid invoice covers. Stripe invoices an annual plan once a
 * year, so that invoice carries all twelve months of the allowance; granting
 * one month would leave an annual founder with a twelfth of what they paid for.
 */
export function creditsForInvoice(plan: PlanId, interval: BillingInterval): number {
  const perMonth = planById(plan)!.creditsPerMonth;
  return interval === "annual" ? perMonth * MONTHS_PER_YEAR : perMonth;
}

function periodEnd(value: unknown): Date | null {
  const at = seconds(value);
  return at === null ? null : new Date(at * 1000);
}

function subscriptionRow(input: {
  externalId: string;
  workspaceId: string;
  plan: PlanId;
  interval: BillingInterval;
  status: SubscriptionRow["status"];
  currentPeriodEnd?: Date | null;
  cancelAtPeriodEnd?: boolean;
}): SubscriptionRow {
  return {
    externalId: input.externalId,
    workspaceId: input.workspaceId,
    plan: input.plan,
    interval: input.interval,
    status: input.status,
    currentPeriodEnd: input.currentPeriodEnd ?? null,
    cancelAtPeriodEnd: input.cancelAtPeriodEnd ?? false,
  };
}

export async function applyStripeEvent(event: StripeEventEnvelope, deps: WebhookDeps): Promise<WebhookResult> {
  if (await deps.eventAlreadyApplied(event.id)) return { outcome: "duplicate" };

  const object = record(event.data?.object);
  let workspaceId: string | null = null;
  let result: WebhookResult = { outcome: "ignored", detail: `unhandled event ${event.type}` };

  if (event.type === "checkout.session.completed") {
    const metadata = record(object.metadata);
    workspaceId = text(object.client_reference_id) ?? text(metadata.workspace_id);
    const externalId = text(object.subscription);
    const plan = planFrom(metadata.plan);
    const interval = intervalFrom(metadata.interval);

    if (!workspaceId || !externalId || !plan || !interval) {
      result = { outcome: "ignored", detail: "checkout session without a subscription and its references" };
    } else {
      const customer = text(object.customer);
      if (customer) await deps.saveStripeCustomer(workspaceId, customer);

      // A second live subscription would bill the founder twice. The checkout
      // route refuses this in the common case; this catches the race.
      const existing = await deps.findBlockingSubscription(workspaceId);
      if (existing && existing.externalId !== externalId) {
        const cancelled = await deps.cancelSubscription(externalId);
        result = {
          outcome: "duplicate-cancelled",
          detail: cancelled
            ? `workspace already had ${existing.externalId}; cancelled ${externalId}`
            : `workspace already had ${existing.externalId}; could not cancel ${externalId}`,
        };
      } else {
        // Payment is confirmed by invoice.paid, not by this event.
        await deps.upsertSubscription(
          subscriptionRow({ externalId, workspaceId, plan, interval, status: "incomplete" }),
        );
        result = { outcome: "applied" };
      }
    }
  } else if (event.type === "invoice.paid") {
    const externalId = invoiceSubscriptionId(object);
    const metadata = subscriptionMetadata(object);
    const existing = externalId ? await deps.findSubscription(externalId) : null;
    workspaceId = existing?.workspaceId ?? text(metadata.workspace_id);

    const plan = planFrom(existing?.plan) ?? planFrom(metadata.plan);
    const interval =
      intervalFrom(existing?.interval) ?? intervalFrom(metadata.interval) ?? invoiceLineInterval(object) ?? "monthly";
    const periodStart = invoicePeriodStart(object);

    if (!externalId || !workspaceId || !plan || periodStart === null) {
      result = { outcome: "ignored", detail: "paid invoice without a subscription, workspace or period" };
    } else {
      await deps.upsertSubscription(
        subscriptionRow({
          externalId,
          workspaceId,
          plan,
          interval,
          status: "active",
          currentPeriodEnd: paidPeriodEnd(object, periodStart, interval),
          cancelAtPeriodEnd: Boolean(object.cancel_at_period_end),
        }),
      );
      await deps.grantCredits(
        workspaceId,
        creditsForInvoice(plan, interval),
        planGrantKey(externalId, periodStart),
        `${planById(plan)!.name} plan credits`,
        paidPeriodEnd(object, periodStart, interval),
      );
      result = { outcome: "applied" };
    }
  } else if (event.type === "customer.subscription.updated" || event.type === "customer.subscription.deleted") {
    const externalId = text(object.id);
    const metadata = record(object.metadata);
    const existing = externalId ? await deps.findSubscription(externalId) : null;
    workspaceId = existing?.workspaceId ?? text(metadata.workspace_id);

    const plan = planFrom(existing?.plan) ?? planFrom(metadata.plan);
    const interval = intervalFrom(existing?.interval) ?? intervalFrom(metadata.interval) ?? "monthly";

    if (!externalId || !workspaceId || !plan) {
      result = { outcome: "ignored", detail: "subscription event without a workspace to attach it to" };
    } else {
      await deps.upsertSubscription(
        subscriptionRow({
          externalId,
          workspaceId,
          plan,
          interval,
          status: event.type === "customer.subscription.deleted" ? "canceled" : normalizeStatus(object.status),
          currentPeriodEnd: periodEnd(object.current_period_end),
          cancelAtPeriodEnd: Boolean(object.cancel_at_period_end),
        }),
      );
      result = { outcome: "applied" };
    }
  }

  await deps.recordEvent(event.id, event.type, workspaceId);
  return result;
}
