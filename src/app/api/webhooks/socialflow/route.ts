import { NextRequest } from "next/server";
import { z } from "zod";
import { apiError, json } from "@/lib/api-utils";
import { env } from "@/lib/env";
import { applySocialFlowEvent, verifySocialFlowSignature } from "@/lib/distribution/socialflow/webhook";
import { socialFlowWebhookDeps } from "@/lib/distribution/socialflow/webhook-deps";

const eventSchema = z.object({
  id: z.string().min(1).max(200),
  type: z.string().min(1).max(200),
  data: z.record(z.string(), z.unknown()).default({}),
});

/**
 * SocialFlow Lite reports what happened to a post or an account (US-036, ADR-07).
 *
 * The body is read raw because the signature covers the exact bytes sent, and
 * the event id is taken from the signed body, not from the unsigned header. An
 * unset secret refuses every delivery (503). Any non-2xx is retried by Lite.
 */
export async function POST(req: NextRequest) {
  const secret = env.SOCIALFLOW_WEBHOOK_SECRET.trim();
  if (!secret) {
    return apiError("SocialFlow webhooks are not configured on this deployment: no signing secret is set.", 503);
  }

  const payload = await req.text();
  if (!verifySocialFlowSignature(payload, req.headers.get("x-socialflow-timestamp"), req.headers.get("x-socialflow-signature"), secret)) {
    return apiError("Invalid or expired SocialFlow signature.", 401);
  }

  let event: z.infer<typeof eventSchema>;
  try {
    event = eventSchema.parse(JSON.parse(payload));
  } catch {
    return apiError("Malformed event.", 400);
  }

  try {
    return json({ received: true, ...(await applySocialFlowEvent(event, socialFlowWebhookDeps())) });
  } catch (err) {
    console.error("[socialflow-webhook] failed", event.id, event.type, err instanceof Error ? err.message : err);
    return apiError("The event could not be applied; SocialFlow will retry.", 500);
  }
}
