import { createHmac, timingSafeEqual } from "node:crypto";
import { env } from "@/lib/env";
import { channelRules, flagDraft, proposeChatPost, proposeDraft, proposeRecommendation, readContext, readResults, recordNote, ToolRefused, type ChatPostInput, type ChatRecommendationInput, type DraftTask } from "@/lib/agents/runtime/opencode/banyan-tools";

/**
 * The central-brain agent platform's tool callback (signed). The platform runs
 * one task's inner loop and calls back here for Banyan's records and proposals:
 *
 *   POST { idempotencyKey, tenant, runId, stepId, tool, input }
 *   x-cb-timestamp: seconds, x-cb-signature: HMAC-SHA256 hex over `${timestamp}.${rawBody}`
 *
 * `tenant` is Banyan's workspace id, and every call is scoped to it. A refusal
 * goes back as a normal result so the model can correct itself; a bad signature
 * is a 401 and no tool runs. Nothing here publishes, schedules or approves.
 */

const MAX_AGE_SECONDS = 300;

function verify(secret: string, rawBody: string, headers: Headers): boolean {
  const timestamp = headers.get("x-cb-timestamp");
  const signature = headers.get("x-cb-signature");
  if (!timestamp || !signature) return false;
  const age = Math.abs(Date.now() / 1000 - Number(timestamp));
  if (!Number.isFinite(age) || age > MAX_AGE_SECONDS) return false;
  const expected = createHmac("sha256", secret).update(`${timestamp}.${rawBody}`).digest();
  const given = Buffer.from(signature, "hex");
  return given.length === expected.length && timingSafeEqual(given, expected);
}

type ToolCall = { tenant?: unknown; tool?: unknown; input?: unknown; correlationId?: unknown };

/** The task context Banyan attached to the run; the model never supplies it. */
function taskOf(call: ToolCall): DraftTask | null {
  if (typeof call.correlationId !== "string") return null;
  try {
    const c = JSON.parse(call.correlationId) as Record<string, unknown>;
    if (typeof c.taskId !== "string" || !c.taskId) return null;
    return {
      taskId: c.taskId,
      channel: typeof c.channel === "string" ? c.channel : undefined,
      format: typeof c.format === "string" ? c.format : undefined,
      campaignId: typeof c.campaignId === "string" ? c.campaignId : undefined,
    };
  } catch {
    return null;
  }
}

export async function POST(req: Request) {
  if (!env.AGENT_PLATFORM_SIGNING_SECRET) return Response.json({ error: "The platform tool endpoint is not configured." }, { status: 503 });
  const rawBody = await req.text();
  if (!verify(env.AGENT_PLATFORM_SIGNING_SECRET, rawBody, req.headers)) {
    return Response.json({ error: "Invalid signature." }, { status: 401 });
  }
  let call: ToolCall;
  try {
    call = JSON.parse(rawBody) as ToolCall;
  } catch {
    return Response.json({ error: "The body is not JSON." }, { status: 400 });
  }
  if (typeof call.tenant !== "string" || typeof call.tool !== "string") {
    return Response.json({ error: "tenant and tool are required." }, { status: 400 });
  }
  const workspaceId = call.tenant;
  const input = (call.input ?? {}) as Record<string, unknown>;
  const task = taskOf(call);
  const noTask = () => Response.json({ refused: "This run has no Banyan task, so this tool cannot act on one." });

  try {
    switch (call.tool) {
      case "banyan_read_context":
        return new Response(await readContext(workspaceId), { headers: { "content-type": "text/plain; charset=utf-8" } });
      case "banyan_results":
        return new Response(await readResults(workspaceId), { headers: { "content-type": "text/plain; charset=utf-8" } });
      case "banyan_channel_rules":
        return task ? new Response(await channelRules(workspaceId, task), { headers: { "content-type": "text/plain; charset=utf-8" } }) : noTask();
      case "banyan_record_note": {
        if (!task) return noTask();
        const note = input as unknown as { text?: string; provenance?: string; source?: string };
        if (typeof note.text !== "string" || (note.provenance !== "hypothesis" && note.provenance !== "external_observation")) {
          return Response.json({ refused: "text and provenance (hypothesis or external_observation) are required." });
        }
        return Response.json(await recordNote(workspaceId, task.taskId, note as never));
      }
      case "banyan_propose_draft": {
        if (!task) return noTask();
        if (typeof input.body !== "string") return Response.json({ refused: "body is required." });
        return Response.json(await proposeDraft(workspaceId, task, { body: input.body }));
      }
      case "banyan_flag": {
        if (!task) return noTask();
        const flag = input as unknown as { kind?: string; excerpt?: string; note?: string };
        if (typeof flag.kind !== "string" || typeof flag.excerpt !== "string" || typeof flag.note !== "string") {
          return Response.json({ refused: "kind, excerpt and note are required strings." });
        }
        return Response.json(await flagDraft(workspaceId, task, flag as never));
      }
      case "banyan_propose_post": {
        const post = input as unknown as ChatPostInput;
        if (typeof post.channel !== "string" || typeof post.format !== "string" || typeof post.body !== "string") {
          return Response.json({ refused: "channel, format and body are required strings." });
        }
        return Response.json(await proposeChatPost(workspaceId, post));
      }
      case "banyan_propose_recommendation": {
        const rec = input as unknown as ChatRecommendationInput;
        if (typeof rec.title !== "string" || typeof rec.rationale !== "string" || typeof rec.evidence !== "string") {
          return Response.json({ refused: "title, rationale and evidence are required strings." });
        }
        return Response.json(await proposeRecommendation(workspaceId, rec));
      }
      default:
        return Response.json({ refused: `Unknown tool "${call.tool}".` });
    }
  } catch (err) {
    if (err instanceof ToolRefused) return Response.json({ refused: err.message });
    // A refusal is data for the model; an unexpected failure is not safe to echo.
    return Response.json({ refused: "The tool failed unexpectedly." }, { status: 200, headers: { "x-banyan-error": "1" } });
  }
}

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
