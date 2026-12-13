import { prisma } from "@/lib/db";
import { recordActivity } from "@/lib/activity";
import { credentialsFromConnection, providerFor } from "@/lib/distribution/providers";
import type { SocialFlowWebhookDeps } from "@/lib/distribution/socialflow/webhook";
import { UNUSABLE_CONNECTION_STATUSES, executePublication } from "@/lib/publishing/publish";
import { fillPublishedUrl } from "@/lib/publishing/status-sync";

/**
 * The webhook handler's real dependencies (US-036). `providerId` is a parameter
 * only so scripts/publication-sync-check.ts can run them with a scripted provider.
 */
export function socialFlowWebhookDeps(providerId = "socialflow"): SocialFlowWebhookDeps {
  return {
    async alreadyHandled(eventId) {
      return (await prisma.socialFlowEvent.count({ where: { id: eventId } })) > 0;
    },

    async markHandled(eventId, type) {
      // skipDuplicates: two deliveries racing each other both end here without an error.
      await prisma.socialFlowEvent.createMany({ data: [{ id: eventId, type }], skipDuplicates: true });
    },

    publicationsForPost(externalId) {
      return prisma.publication.findMany({
        where: { provider: providerId, externalId },
        select: { id: true, status: true, externalUrl: true },
      });
    },

    async attemptNow(publicationId) {
      // An accepted post waits for its next check with a future scheduledFor, and an attempt that
      // is not due is refused. Bring it forward, but only while it is still waiting.
      const now = new Date();
      const waiting = { id: publicationId, status: "scheduled", externalId: { not: null } };
      await prisma.publication.updateMany({ where: { ...waiting, scheduledFor: { gt: now } }, data: { scheduledFor: now } });
      return (await executePublication(publicationId)).status !== "skipped";
    },

    fillUrl: fillPublishedUrl,

    async workspacesForAccount(accountId, platform) {
      const provider = providerFor(providerId);
      if (!provider) return [];
      const connections = await prisma.channelConnection.findMany({
        where: { adapter: providerId, status: { notIn: UNUSABLE_CONNECTION_STATUSES }, ...(platform ? { channel: platform } : {}) },
        select: { workspaceId: true, configEncrypted: true },
      });
      const holders = await Promise.all(
        connections.map(async (c) => {
          const res = await provider.listAccounts({ workspaceId: c.workspaceId, credentials: credentialsFromConnection(c) });
          if (res.ok) return res.value.some((a) => a.id === accountId) ? c.workspaceId : null;
          // A revoked key will never answer, so it must not hold up everyone else's notice.
          if (res.error.retryable) throw new Error(`SocialFlow could not list accounts: ${res.error.message}`);
          return null;
        }),
      );
      return [...new Set(holders.filter((w): w is string => w !== null))];
    },

    async noteAccount(workspaceId, summary, meta) {
      await recordActivity({ workspaceId, type: "connection", actorType: "system", summary, meta });
    },
  };
}
