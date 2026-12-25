import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * SocialFlow Lite's webhooks (ADR-07, docs/ecosystem/ADRS.md; the sender is
 * Lite's internal/server/webhooks.go).
 *
 * An event is a reason to look again, never the record itself: Banyan re-reads
 * the post from SocialFlow with the workspace's own key through the normal
 * publication path, which already knows how to record a confirmed post, a
 * failure, or an answer that is still pending. So a forged or stale event can at
 * worst make Banyan ask SocialFlow a question early.
 *
 * Dependencies are injected so the decisions can be tested without a database;
 * webhook-deps.ts holds the real ones.
 */

/** How old a delivery may be before it is refused as a possible replay. */
export const MAX_AGE_SECONDS = 300;

export function signSocialFlow(secret: string, timestamp: number, rawBody: string): string {
  return "v1=" + createHmac("sha256", secret).update(`${timestamp}.${rawBody}`).digest("hex");
}

export function verifySocialFlowSignature(
  rawBody: string,
  timestampHeader: string | null,
  signatureHeader: string | null,
  secret: string,
  nowSeconds: number = Math.floor(Date.now() / 1000),
): boolean {
  if (!timestampHeader || !signatureHeader || !secret) return false;
  const timestamp = Number(timestampHeader);
  if (!Number.isInteger(timestamp) || Math.abs(nowSeconds - timestamp) > MAX_AGE_SECONDS) return false;
  const expected = Buffer.from(signSocialFlow(secret, timestamp, rawBody));
  const given = Buffer.from(signatureHeader);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

export type SocialFlowEvent = {
  id: string;
  type: string;
  data: Record<string, unknown>;
};

/** A publication Banyan sent to SocialFlow, as the handler needs to see it. */
export type WaitingPublication = {
  id: string;
  status: string;
  externalUrl: string | null;
};

export type SocialFlowWebhookDeps = {
  alreadyHandled(eventId: string): Promise<boolean>;
  markHandled(eventId: string, type: string): Promise<void>;
  /** SocialFlow publications whose provider post id is externalId. */
  publicationsForPost(externalId: string): Promise<WaitingPublication[]>;
  /**
   * Run the publication's next attempt now; it reads the post's status from SocialFlow first.
   * False when nothing ran (another worker has it, or its campaign is paused).
   */
  attemptNow(publicationId: string): Promise<boolean>;
  /** A confirmed publication missing its live URL: ask SocialFlow for it. False when there is still none. */
  fillUrl(publicationId: string): Promise<boolean>;
  /**
   * Workspaces whose SocialFlow connection holds this account, read from SocialFlow with each
   * workspace's own key. Throws when SocialFlow cannot answer right now, so the event is redelivered.
   */
  workspacesForAccount(accountId: string, platform: string | null): Promise<string[]>;
  noteAccount(workspaceId: string, summary: string, meta: Record<string, unknown>): Promise<void>;
};

export type SocialFlowWebhookResult = {
  outcome: "applied" | "ignored" | "duplicate";
  detail?: string;
};

function text(v: unknown): string | null {
  return typeof v === "string" && v.trim() !== "" ? v : null;
}

const PLATFORM_NAMES: Record<string, string> = { linkedin: "LinkedIn", x: "X" };

function accountLabel(data: Record<string, unknown>): string {
  const platform = PLATFORM_NAMES[text(data.platform) ?? ""] ?? "social";
  const handle = text(data.handle);
  return handle ? `${platform} account ${handle}` : `${platform} account`;
}

export async function applySocialFlowEvent(event: SocialFlowEvent, deps: SocialFlowWebhookDeps): Promise<SocialFlowWebhookResult> {
  if (await deps.alreadyHandled(event.id)) return { outcome: "duplicate" };
  const data = event.data ?? {};
  let result: SocialFlowWebhookResult = { outcome: "ignored", detail: `unhandled event ${event.type}` };

  if (event.type === "social.content.published" || event.type === "social.content.failed") {
    const postId = text(data.post_id);
    if (!postId) {
      result = { outcome: "ignored", detail: "post event without a post id" };
    } else {
      const pubs = await deps.publicationsForPost(postId);
      let acted = 0;
      for (const p of pubs) {
        // "attempting" is left alone: a worker is reading this post right now, and the
        // sweep retries if it read too early.
        if (p.status === "scheduled") {
          if (await deps.attemptNow(p.id)) acted++;
        } else if (p.status === "published" && !p.externalUrl && event.type === "social.content.published") {
          if (await deps.fillUrl(p.id)) acted++;
        }
      }
      result = acted > 0
        ? { outcome: "applied", detail: `re-read ${acted} publication(s)` }
        : { outcome: "ignored", detail: pubs.length ? "nothing left to update" : "no publication for this post" };
    }
  } else if (event.type === "social.account.reconnect_required" || event.type === "social.account.expiring") {
    const accountId = text(data.account_id);
    if (!accountId) {
      result = { outcome: "ignored", detail: "account event without an account id" };
    } else {
      const label = accountLabel(data);
      let summary: string;
      if (event.type === "social.account.expiring") {
        const at = text(data.token_expires_at);
        const day = at && !Number.isNaN(new Date(at).getTime())
          ? new Date(at).toLocaleDateString("en", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })
          : null;
        summary = `The ${label} stops publishing${day ? ` on ${day}` : " within a week"}. Reconnect it in Publishing so scheduled posts keep going out.`;
      } else {
        summary = `The ${label} needs to be reconnected before anything else can be published to it. Reconnect it in Publishing.`;
      }
      const workspaces = await deps.workspacesForAccount(accountId, text(data.platform));
      for (const w of workspaces) await deps.noteAccount(w, summary, { accountId, event: event.type });
      result = workspaces.length
        ? { outcome: "applied", detail: `noted in ${workspaces.length} workspace(s)` }
        : { outcome: "ignored", detail: "no workspace holds this account" };
    }
  }

  // Recorded only after handling, so a failure is redelivered rather than lost.
  await deps.markHandled(event.id, event.type);
  return result;
}
