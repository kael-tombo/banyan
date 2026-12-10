# Banyan — AI Architecture

## 1. Principles

1. The model is replaceable; the product context and record are the product.
2. Deterministic code for deterministic work (metrics, state, entitlements, scheduling).
3. Route by task, not by vendor loyalty.
4. Every call is logged with tokens and cost when pricing is known; unknown prices are never guessed.
5. Human approval gates anything published in the customer’s name.
6. Failed or fallback work is not billed.

## 2. Layers

```
Task (strategy / draft / research / analysis / chat)
  │
  ▼
Agent runtime (direct, platform, OpenCode)
  │  tools, verification, retries, task ledger
  ▼
Model router
  │  task tier, quota, model selection, price table
  ▼
Provider adapter (OpenAI-compatible, platform, local/fallback)
```

### Runtime modes

- **Direct:** single model call with prompt template and structured output.
- **Platform:** central-brain agents/workflows with signed tool callbacks.
- **OpenCode:** embedded agent loop for tool-rich tasks.
- **Template fallback:** deterministic, labelled, free; never presented as generated copy.

## 3. Task tiers

| Tier | Tasks | Model class | Why |
| --- | --- | --- | --- |
| Fast | Classification, formatting, short rewrite | Small/cheap | High volume, low reasoning |
| Standard | Channel drafts, summaries | Mid | Quality/cost balance |
| Deep | Strategy, research synthesis, complex analysis | Strong | Reasoning quality matters |

Routing rules live in `src/lib/model/router.ts`; do not hardcode a model in a handler.

## 4. Context management

- Approved product profile, audience, brand voice and prior results are stored and reused.
- Do not re-scan the website on every draft.
- Retrieve only the relevant facts/sources for the task.
- Keep prompts versioned (`src/lib/ai/prompts`) and record prompt name/version per call.
- Cap input context; summarize long history rather than sending everything.

## 5. Tool permissions

- Signed tool callbacks for platform agents.
- Tools are scoped to the workspace and the task.
- Agents cannot publish, approve, change billing or widen autonomy.
- Tool calls are recorded; outputs are verified before task completion.
- Unknown schema names fail loudly.

## 6. Cost and credits

- Reserve credits before a billable run.
- Settle only for produced output; release unused/failed holds.
- Per-cycle budget caps.
- `ModelCall` records tokens, estimated micro-USD, latency, prompt version, schema validity.
- Alert on cost per cycle >2× median.
- Use prompt caching where supported.

## 7. Quality and evaluation

- A fixed evaluation set of product profiles and expected draft qualities.
- Human review of 20 drafts per prompt change.
- Track edit distance before approval (quality signal).
- Track rejection reasons and claims-guard flags.
- Do not ship a prompt change without a before/after evaluation.

## 8. Safety

- Claims guard blocks unsupported claims at approval.
- Approval is server-enforced, not a UI state.
- No chain-of-thought exposure to customers; show summaries, evidence and tool actions.
- Prompt injection from scraped pages is treated as untrusted content; tools are not driven by page text.
- Private workspace content is not used for shared training without consent.

## 9. Failure behavior

| Failure | Behavior |
| --- | --- |
| Provider timeout | Retry within task policy; then fail with a plain reason |
| Rate limit | Backoff; task remains retryable |
| Invalid schema | One repair attempt; then fail verification |
| Unknown model price | Record tokens, cost 0, name unpriced model |
| Fallback used | Label the output; do not charge credits |
| Worker crash mid-run | Release stale reservation; task lease expires and requeues |

## 10. Open questions

- Which runtime is primary for customer work? Platform is currently quota-limited; direct/OpenCode may be cheaper.
- What is the real cost per completed cycle? Measure before finalizing plan credits.
- Can a smaller model meet draft quality? Evaluate.
- What evaluation set represents “a founder would publish this”?
