import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";

export type ActivityType =
  | "strategy"
  | "content_created"
  | "content_generated"
  | "approval"
  | "rejection"
  | "publication_attempt"
  | "publication_retry_scheduled"
  | "publication_success"
  | "publication_failed"
  | "publication_blocked"
  | "publication_cancelled"
  | "signup"
  | "visit"
  | "onboarding_complete"
  | "experiment_update"
  | "recommendation"
  | "connection"
  | "metric"
  | "campaign"
  // Agentic execution runtime
  | "goal"
  | "plan"
  | "task"
  // Human control over the agentic runtime (pause/resume)
  | "agent_control"
  // Product profile review and approval (US-023)
  | "profile"
  // Supervised autonomy: policy changes (human) and each decision made under a policy
  | "autonomy_policy"
  | "autonomy"
  // The founder's after-the-fact verdict on a draft the policy approved (spot check)
  | "autonomy_spotcheck"
  | "autonomy_continuous"
  // Organizations and products (ADR-005)
  | "organization"
  // An agent run that stopped before finishing: its budget, its deadline, or a failure (R4)
  | "agent_incident"
  // Every credit ledger entry (US-065), written with the entry itself
  | "credit";

/** Pass the transaction as `db` when the event must exist exactly when the change does (US-065). */
export async function recordActivity(input: {
  workspaceId: string;
  type: ActivityType;
  actorType?: "user" | "system" | "ai";
  actorSummary?: string | null;
  summary: string;
  meta?: Record<string, unknown>;
}, db: Prisma.TransactionClient = prisma) {
  return db.activityEvent.create({
    data: {
      workspaceId: input.workspaceId,
      type: input.type,
      actorType: input.actorType ?? "user",
      actorSummary: input.actorSummary ?? null,
      summary: input.summary,
      meta: JSON.stringify(input.meta ?? {}),
    },
  });
}

export async function recordMetricEvent(input: {
  workspaceId: string;
  type: "visit" | "signup" | "onboarding_complete";
  campaignId?: string | null;
  linkId?: string | null;
  visitorId?: string | null;
  userId?: string | null;
  meta?: Record<string, unknown>;
}) {
  return prisma.metricEvent.create({
    data: {
      workspaceId: input.workspaceId,
      type: input.type,
      campaignId: input.campaignId ?? null,
      linkId: input.linkId ?? null,
      visitorId: input.visitorId ?? null,
      userId: input.userId ?? null,
      meta: JSON.stringify(input.meta ?? {}),
    },
  });
}
