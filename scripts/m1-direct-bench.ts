/**
 * M1 direct-path bench (temporary; restored for the n = 30 re-measure, `M-08`).
 *
 * Mirrors what `handleResearch` does when the agent runtime is off: the same system/user text, `maxTokens: 900`,
 * `temperature: 0.6`, then Banyan's `RESEARCH_OUTPUT` parse — no clamp, no retry, no template substitution. A run whose
 * answer does not validate is recorded as invalid, which is the behaviour being measured.
 *
 * Two transports, because the local Postgres was unavailable for the n = 30 run:
 *   default   `routeComplete()` — the exact production call, including quota check and the ModelCall ledger.
 *   M1_NO_DB=1 `OpenAICompatProvider.complete()` with the same key/base URL/model — the same model request without the
 *              ledger. Failure rate is unaffected; latency excludes the ledger write.
 *
 *   M1_WORKSPACE=<ws> M1_PROMPT=…/prompt.json M1_OUT=…/direct-runs.json M1_RUNS=30 \
 *     npx tsx --env-file=.env scripts/m1-direct-bench.ts
 */
import { readFileSync, writeFileSync } from "node:fs";
import { z } from "zod";
import { extractJSON, OpenAICompatProvider } from "@/lib/ai/provider";
import { env } from "@/lib/env";
import { routeComplete } from "@/lib/model/router";

const RUNS = Number(process.env.M1_RUNS ?? 30);
const PROMPT = JSON.parse(readFileSync(process.env.M1_PROMPT ?? ".data/m1/prompt.json", "utf8")) as { system: string; user: string };
const OUT = process.env.M1_OUT ?? ".data/m1/direct-runs.json";
const WORKSPACE = process.env.M1_WORKSPACE ?? "cmw7du5yl0005ufxscykze8fg";
const NO_DB = process.env.M1_NO_DB === "1";

// The handler's contract, copied verbatim from planning.ts (caps 10/6/10, defaults on the last two fields).
const RESEARCH_OUTPUT = z.object({
  questions: z.array(z.string().min(5)).min(1).max(10),
  hypothesisAngles: z.array(z.string().min(10)).min(1).max(6),
  sourcesNeeded: z.array(z.string()).max(10).default([]),
  labelledAs: z.literal("hypothesis").default("hypothesis"),
});

const provider = NO_DB ? new OpenAICompatProvider(env.OPENAI_API_KEY!, env.OPENAI_BASE_URL, env.OPENAI_MODEL) : null;

async function main() {
  const results: unknown[] = [];
  for (let i = 0; i < RUNS; i++) {
    process.stdout.write(`run ${i + 1}/${RUNS} … `);
    const started = Date.now();
    let text: string;
    let usage: unknown;
    let modelCallId: string | null = null;
    let routerLatencyMs: number | null = null;
    try {
      if (provider) {
        const res = await provider.complete({ system: PROMPT.system, user: PROMPT.user, maxTokens: 900, temperature: 0.6 });
        text = res.text;
        usage = res.usage;
        routerLatencyMs = Date.now() - started;
      } else {
        const res = await routeComplete({
          workspaceId: WORKSPACE,
          purpose: "research",
          system: PROMPT.system,
          user: PROMPT.user,
          maxTokens: 900,
          temperature: 0.6,
        });
        text = res.text;
        usage = res.usage;
        modelCallId = res.modelCallId;
        routerLatencyMs = res.latencyMs;
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      results.push({ path: "direct", index: i + 1, measuredAt: new Date().toISOString(), latencyMs: Date.now() - started, routerLatencyMs, usage: null, modelCallId, quotaDeferred: false, providerError: message, jsonValid: false, error: message, shape: null });
      console.log(`ERROR ${message.slice(0, 120)}`);
      continue;
    }

    const latencyMs = Date.now() - started;
    let jsonValid = false;
    let error: string | null = null;
    let shape: { questions: number; hypothesisAngles: number; sourcesNeeded: number } | null = null;
    try {
      const parsed = RESEARCH_OUTPUT.parse(extractJSON(text));
      jsonValid = true;
      shape = { questions: parsed.questions.length, hypothesisAngles: parsed.hypothesisAngles.length, sourcesNeeded: parsed.sourcesNeeded.length };
    } catch (err) {
      error = err instanceof Error ? err.message : String(err);
    }
    results.push({ path: "direct", index: i + 1, measuredAt: new Date().toISOString(), latencyMs, routerLatencyMs, usage, modelCallId, quotaDeferred: false, providerError: null, jsonValid, error, shape });
    console.log(`${jsonValid ? "valid" : "INVALID"} ${latencyMs}ms`);
  }

  writeFileSync(OUT, JSON.stringify({ measuredAt: new Date().toISOString(), noDb: NO_DB, runs: results }, null, 2));
  const ok = (results as { jsonValid: boolean }[]).filter((r) => r.jsonValid).length;
  console.log(`direct: ${ok}/${results.length} usable; results in ${OUT}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
