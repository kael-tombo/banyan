import { mkdirSync } from "node:fs";
import { hostname, tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { env } from "@/lib/env";
import { log } from "@/lib/log";
import { buildOpenCodeConfig, modelTiers } from "../roster";
import { channelRules, flagDraft, proposeChatPost, proposeDraft, proposeRecommendation, readContext, readResults, recordNote, ToolRefused, type ChatPostInput, type ChatRecommendationInput, type DraftTask, type NoteInput } from "./banyan-tools";
import { OpenCodeAgentRuntime, taskForSession, type OpenCodeHost } from "./runtime";

/**
 * One embedded OpenCode host per process (ADR-006 §1), loaded only when the opencode runtime
 * is selected. The SDK needs Node 24, so it is imported by a name the bundlers leave alone, and
 * a process on an older Node never loads it.
 */

export const OPENCODE_SDK_VERSION = "2.2.6";

export function nodeSupportsOpenCode(version = process.versions.node): boolean {
  return Number(version.split(".")[0]) >= 24;
}

/** One database per live process: a second host on the same file duplicates live runs (conformance V08). */
export function databasePath(): string {
  return resolve(env.AGENT_OPENCODE_DB || join(".data", `opencode-${hostname()}.db`));
}

type Sdk = { OpenCode: { create(options: unknown): Promise<OpenCodeHost & { close(): Promise<void> }> } };
type EffectSchema = { Schema: Record<string, (...args: never[]) => unknown> };

let hostPromise: Promise<OpenCodeHost> | null = null;
let runtime: OpenCodeAgentRuntime | null = null;

/** Tools as the plugin registers them. Exported for tests and the live check. */
export function banyanToolDefinitions(workspaceId: string, hostRef: () => OpenCodeHost | null) {
  const taskContext = async (sessionID: string): Promise<DraftTask> => {
    const known = taskForSession(sessionID);
    if (known) return { ...known.context, taskId: known.taskId };
    // Resumed by the host after a restart, before any worker reattached: the session says which task.
    const metadata = (await hostRef()?.sessions.get({ sessionID }))?.metadata ?? {};
    if (typeof metadata.taskId !== "string") throw new ToolRefused("This session has no Banyan task.");
    const text = (key: string) => (typeof metadata[key] === "string" ? (metadata[key] as string) : undefined);
    return { taskId: metadata.taskId, channel: text("channel"), format: text("format"), campaignId: text("campaignId") };
  };
  const taskOf = async (sessionID: string): Promise<string> => (await taskContext(sessionID)).taskId;
  const asJson = async (work: () => Promise<unknown>) => {
    try {
      return JSON.stringify(await work());
    } catch (err) {
      return JSON.stringify(refusal(err));
    }
  };
  const refusal = (err: unknown) => {
    if (err instanceof ToolRefused) return { refused: err.message };
    throw err;
  };
  return {
    banyan_read_context: async () => readContext(workspaceId).catch((err) => `Refused: ${refusal(err).refused}`),
    banyan_results: async () => readResults(workspaceId).catch((err) => `Refused: ${refusal(err).refused}`),
    /** Chat proposals are workspace-level, not task-level: a chat turn has no task to bind them to. */
    banyan_propose_post: async (input: ChatPostInput) => asJson(() => proposeChatPost(workspaceId, input)),
    banyan_propose_recommendation: async (input: ChatRecommendationInput) => asJson(() => proposeRecommendation(workspaceId, input)),
    banyan_record_note: async (input: NoteInput, context: { sessionID: string }) => {
      try {
        return JSON.stringify(await recordNote(workspaceId, await taskOf(context.sessionID), input));
      } catch (err) {
        return JSON.stringify(refusal(err));
      }
    },
    banyan_channel_rules: async (context: { sessionID: string }) =>
      channelRules(workspaceId, await taskContext(context.sessionID)).catch((err) => `Refused: ${refusal(err).refused}`),
    banyan_propose_draft: async (input: { body: string }, context: { sessionID: string }) =>
      asJson(async () => proposeDraft(workspaceId, await taskContext(context.sessionID), input)),
    banyan_flag: async (input: { kind: string; excerpt: string; note: string }, context: { sessionID: string }) =>
      asJson(async () => flagDraft(workspaceId, await taskContext(context.sessionID), input)),
    /** The question itself is read back from this call by the task (R4); the tool only ends the turn. */
    banyan_ask_founder: async (input: { question: string }, context: { sessionID: string }) => {
      const task = taskForSession(context.sessionID);
      if (task?.context.asked === "1") {
        return "You already asked the founder one question for this task. Do not ask again: make a reasonable assumption, say so in missingInfo, and finish.";
      }
      const question = (input.question ?? "").trim();
      if (question.length < 10 || question.length > 500) return "Ask one clear question of 10 to 500 characters.";
      return "Your question is with the founder. Stop here: finish with one line, \"Waiting for the founder.\"";
    },
  };
}

export type BanyanToolImplementations = ReturnType<typeof banyanToolDefinitions>;

/** The slice of OpenCode's `Schema` the tool registration uses; a fake is enough in tests. */
export type ToolSchema = {
  Struct(fields: Record<string, unknown>): unknown;
  String: unknown;
  Literals(values: readonly string[]): unknown;
  optionalKey(schema: unknown): unknown;
};

/**
 * Every tool the Banyan plugin adds, with the exact schema the host registers. Kept separate from
 * `createHost` so the registration can be checked without loading the Node 24-only SDK: the names,
 * the required and optional inputs, and what each tool does when the model calls it.
 */
export function banyanToolSpecs(schema: ToolSchema, impl: BanyanToolImplementations) {
  const S = schema;
  return [
    {
      name: "banyan_read_context",
      options: { codemode: false },
      description: "Read this product's approved profile, its facts with their provenance, and the learning from concluded experiments.",
      input: S.Struct({}),
      output: S.Struct({ text: S.String }),
      execute: async () => {
        const text = await impl.banyan_read_context();
        return { output: { text }, content: text };
      },
    },
    {
      name: "banyan_results",
      options: { codemode: false },
      description: "Read this product's recorded outcomes: the first-party funnel (tracked visits, signups, onboarding completed), confirmed publications and their live URLs, tracked-link clicks, recorded campaign metrics and experiment conclusions. Only stored records; a true zero is 0 and missing data is absent, never estimated.",
      input: S.Struct({}),
      output: S.Struct({ text: S.String }),
      execute: async () => {
        const text = await impl.banyan_results();
        return { output: { text }, content: text };
      },
    },
    {
      name: "banyan_record_note",
      options: { codemode: false },
      description: "Record one research finding with its provenance. Use hypothesis unless you have a source; an external observation must name its source.",
      input: S.Struct({ text: S.String, provenance: S.Literals(["hypothesis", "external_observation"]), source: S.optionalKey(S.String) }),
      output: S.Struct({ text: S.String }),
      execute: async (input: NoteInput, context: { sessionID: string }) => {
        const text = await impl.banyan_record_note(input, context);
        return { output: { text }, content: text };
      },
    },
    {
      name: "banyan_channel_rules",
      options: { codemode: false },
      description: "Read the rules for this task's channel: format guide, length limit, brand voice, banned terms, call to action and the campaign's allowed claims.",
      input: S.Struct({}),
      output: S.Struct({ text: S.String }),
      execute: async (_input: unknown, context: { sessionID: string }) => {
        const text = await impl.banyan_channel_rules(context);
        return { output: { text }, content: text };
      },
    },
    {
      name: "banyan_propose_draft",
      options: { codemode: false },
      description: "Save this task's post as a draft for the founder's review. Calling it again replaces the text. It is never published by this tool. Returns the checks the founder will see; fix them and save again.",
      input: S.Struct({ body: S.String }),
      output: S.Struct({ text: S.String }),
      execute: async (input: { body: string }, context: { sessionID: string }) => {
        const text = await impl.banyan_propose_draft(input, context);
        return { output: { text }, content: text };
      },
    },
    {
      name: "banyan_propose_post",
      options: { codemode: false },
      description: "Save one channel-native post as a proposal for the founder to accept. It is inert until they accept it, and this tool never publishes. Pick a supported channel and format for this product.",
      input: S.Struct({ channel: S.String, format: S.String, body: S.String, title: S.optionalKey(S.String) }),
      output: S.Struct({ text: S.String }),
      execute: async (input: ChatPostInput) => {
        const text = await impl.banyan_propose_post(input);
        return { output: { text }, content: text };
      },
    },
    {
      name: "banyan_propose_recommendation",
      options: { codemode: false },
      description: "Save one evidence-backed next move for the founder to accept. Cite recorded results, one per line, and state an honest confidence; without evidence the tool refuses. It never starts the work itself.",
      input: S.Struct({ title: S.String, rationale: S.String, evidence: S.String, confidence: S.optionalKey(S.String), uncertainty: S.optionalKey(S.String) }),
      output: S.Struct({ text: S.String }),
      execute: async (input: ChatRecommendationInput) => {
        const text = await impl.banyan_propose_recommendation(input);
        return { output: { text }, content: text };
      },
    },
    {
      name: "banyan_ask_founder",
      options: { codemode: false },
      description: "Ask the founder one question you cannot answer from the context or the goal. The run pauses until they answer. You may ask only once.",
      input: S.Struct({ question: S.String }),
      output: S.Struct({ text: S.String }),
      execute: async (input: { question: string }, context: { sessionID: string }) => {
        const text = await impl.banyan_ask_founder(input, context);
        return { output: { text }, content: text };
      },
    },
    {
      name: "banyan_flag",
      options: { codemode: false },
      description: "Flag one problem in the draft: kind is unsupported_claim, off_voice, banned_term or risky_topic; quote the exact words as excerpt and explain in note. Do not rewrite the draft.",
      input: S.Struct({ kind: S.Literals(["unsupported_claim", "off_voice", "banned_term", "risky_topic"]), excerpt: S.String, note: S.String }),
      output: S.Struct({ text: S.String }),
      execute: async (input: { kind: string; excerpt: string; note: string }, context: { sessionID: string }) => {
        const text = await impl.banyan_flag(input, context);
        return { output: { text }, content: text };
      },
    },
  ];
}

async function createHost(): Promise<OpenCodeHost> {
  // Variables keep webpack and esbuild from bundling the SDK; Node resolves it at runtime.
  const sdkName = "@opencode/sdk";
  const effectName = "effect";
  const { OpenCode } = (await import(/* webpackIgnore: true */ sdkName)) as Sdk;
  const { Schema } = (await import(/* webpackIgnore: true */ effectName)) as EffectSchema;
  const S = Schema as unknown as ToolSchema;

  const { tiers, warnings } = modelTiers(env, { production: env.NODE_ENV === "production" });
  for (const warning of warnings) log("warn", "agent_runtime_config", { warning }, "worker");
  const sandbox = join(tmpdir(), `banyan-agents-${hostname()}`);
  mkdirSync(sandbox, { recursive: true });
  const database = databasePath();
  mkdirSync(dirname(database), { recursive: true });
  // No keys here: OpenCode reads each provider's own environment variable, so no secret enters a config.
  const config = {
    ...buildOpenCodeConfig(tiers, { webResearch: false }),
    model: tiers.strong,
    share: "disabled",
    update: "disable",
    ...(env.AGENT_OPENCODE_PROVIDERS ? { providers: JSON.parse(env.AGENT_OPENCODE_PROVIDERS) } : {}),
  };

  let host: (OpenCodeHost & { close(): Promise<void> }) | null = null;
  const plugin = (workspaceId: string) => ({
    id: "banyan",
    async setup(ctx: { tool: { transform(fn: (tools: { add(tool: unknown): void }) => void): Promise<unknown> } }) {
      const impl = banyanToolDefinitions(workspaceId, () => host);
      const specs = banyanToolSpecs(S, impl);
      await ctx.tool.transform((tools) => {
        for (const spec of specs) tools.add(spec);
      });
    },
  });

  host = await OpenCode.create({
    config: { directory: sandbox, project: false, content: JSON.stringify(config) },
    models: { fetch: true },
    fs: { filewatcher: false },
    database: { path: database },
    instances: {
      key: (session: { metadata?: Record<string, unknown> }) => String(session.metadata?.workspaceId ?? "none"),
      configure: (workspaceId: string) => ({ plugins: [plugin(workspaceId)] }),
    },
  });
  log("info", "agent_runtime_started", { runtime: "opencode", sdk: OPENCODE_SDK_VERSION, database }, "worker");
  return host;
}

export function getOpenCodeRuntime(): OpenCodeAgentRuntime {
  if (!nodeSupportsOpenCode()) throw new Error(`The OpenCode runtime needs Node 24 or later; this is Node ${process.versions.node}.`);
  runtime ??= new OpenCodeAgentRuntime({
    host: () => {
      hostPromise ??= createHost().catch((err) => {
        hostPromise = null; // let a later task retry a failed start
        throw err;
      });
      return hostPromise;
    },
    sandbox: join(tmpdir(), `banyan-agents-${hostname()}`),
    replica: hostname(),
    timeoutMs: env.AGENT_RUN_TIMEOUT_MS,
  });
  return runtime;
}
