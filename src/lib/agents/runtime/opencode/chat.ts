import { log } from "@/lib/log";
import { checkRunQuota, recordAgentRun } from "@/lib/model/router";
import { runCommanderOnPlatform } from "../platform/client";
import { currentRuntimeSelection, type RuntimeSelection } from "../select";
import { incidentReason, modelsOf, runAgentTask } from "./agent-task";

/**
 * The command center's chat turn as an agent run (roadmap R6, first slice).
 * The commander keeps one session per workspace across turns — its session id
 * derives from the workspace, not the turn — so it never re-reads what it
 * already read, and answers the founder from Banyan's records through its read
 * tools.
 *
 * Any failure returns a reason, never throwing; the route then serves the
 * records-based template reply, labelled, exactly as an over-budget agent task
 * degrades to the template. A run that started is in the ledger either way
 * (`runAgentTask` records it), so a stopped run is counted, not hidden.
 */

export type AgentChat =
  | { ok: true; answer: string; label: string; latencyMs: number; notes: number; sessionRef: string | null }
  | { ok: false; reason: string };

/**
 * One chat turn as an agent run: one session per workspace chat (`chat-<wid>`),
 * so an ordinary second turn is the follow-up of the first and the runtime's
 * prompt dedupe keeps a retried turn from asking twice (conformance V07:
 * at-least-once). The quota is a plain run quota: one turn, one unit.
 */
export async function chatWithAgent(
  args: { workspaceId: string; content: string },
  /** Test seam: lets a test pin the runtime without changing the deployment's configuration. */
  selection: RuntimeSelection = currentRuntimeSelection()
): Promise<AgentChat> {
  const quota = await checkRunQuota(args.workspaceId);
  if (!quota.allowed) return { ok: false, reason: quota.reason ?? "Daily model quota reached." };

  if (selection.runtime === "platform") return chatOnPlatform(args);

  let result: Awaited<ReturnType<typeof runAgentTask>>;
  try {
    result = await runAgentTask({
      workspaceId: args.workspaceId,
      taskId: `chat-${args.workspaceId}`,
      // One session per workspace chat, kept across turns: the founder's agent
      // remembers what it already read without a task row anywhere.
      runId: "chat",
      agent: "commander",
      brief: args.content,
      followUp: args.content,
      purpose: "chat",
      attempt: 1,
    });
  } catch (err) {
    log("warn", "agent_chat_fallback", { reason: "host failure", error: (err as Error).message.slice(0, 200) }, "worker");
    return { ok: false, reason: `the agent runtime failed: ${(err as Error).message.slice(0, 120)}` };
  }

  if (result.status === "completed" && result.summary) {
    return {
      ok: true,
      answer: result.summary,
      label: `OpenCode commander agent (${modelsOf(result)})`,
      latencyMs: result.latencyMs,
      notes: result.proposals.length,
      sessionRef: result.sessionRef,
    };
  }
  const reason =
    result.stopped !== null
      ? `the commander agent stopped (${incidentReason(result)})`
      : "the commander agent ended without an answer";
  log("warn", "agent_chat_fallback", { reason, runRef: result.sessionRef }, "worker");
  return { ok: false, reason };
}

/** The same chat turn through the central-brain agent platform (HTTP); usage lands in the one ledger. */
async function chatOnPlatform(args: { workspaceId: string; content: string }): Promise<AgentChat> {
  let run: Awaited<ReturnType<typeof runCommanderOnPlatform>>;
  try {
    run = await runCommanderOnPlatform(args);
  } catch (err) {
    const reason = `the platform runtime failed: ${(err as Error).message.slice(0, 160)}`;
    log("warn", "agent_chat_fallback", { reason }, "worker");
    return { ok: false, reason };
  }
  await recordAgentRun({
    workspaceId: args.workspaceId,
    purpose: "chat",
    runtime: "platform",
    // The platform routes by tier and does not report the model; 0 cost stands unless it reports one.
    perModel: [{ model: "central-brain-platform", inputTokens: run.inputTokens, outputTokens: run.outputTokens }],
    steps: run.steps,
    toolCalls: 0,
    latencyMs: run.latencyMs,
    ok: run.status === "completed" && run.answer.length > 0,
    error: run.status === "completed" ? null : run.answer.slice(0, 200),
    attempt: 1,
  }).catch(() => {});
  if (run.status === "completed" && run.answer) {
    return { ok: true, answer: run.answer, label: "Central-brain platform commander", latencyMs: run.latencyMs, notes: 0, sessionRef: run.sessionRef };
  }
  const reason = `the commander agent stopped on the platform: ${run.answer.slice(0, 160)}`;
  log("warn", "agent_chat_fallback", { reason, runRef: run.sessionRef }, "worker");
  return { ok: false, reason };
}
