# Ecosystem architecture review — SocialFlow, Banyan, CENTRAL-BRAIN

Date: 2026-12-11 · Status: **Stage 0 (audit) and Stage 1 (proposed contracts). Nothing here is approved or implemented.**
Companion files: [ADRS.md](ADRS.md) (15 proposed decisions) · [MONID_ASSESSMENT.md](MONID_ASSESSMENT.md) (Phase 7 gate).

Evidence base: the local repositories listed in §2, read on 2026-12-11; GitHub CI state; Monid's public pages and terms
(read 2026-12-11). Labels used throughout:

| Label | Meaning |
| --- | --- |
| **Verified** | Exists, and was exercised (tests, CI, a live run) |
| **Unverified** | Exists in code; never run against the real dependency |
| **Proposed** | Does not exist; a recommendation in this document |
| **Migrate** | Exists; recommended to move or change |
| **Deprecate** | Exists; recommended for removal |

---

## 1. Executive summary

1. **The ecosystem is already mostly Go-first where it matters.** SocialFlow (the OpenPost fork) is a Go 1.26 server
   with about 20 platform connectors, and SocialFlow Lite is Go. There is effectively **no Python** in any of the five
   repositories (two `.py` files in SocialFlow). The "Python policy" therefore has nothing to retire; the real
   question is whether Banyan (TypeScript) and the CB platform (TypeScript) should move, and the answer is **no**
   (ADR-01, ADR-10).
2. **There are two SocialFlows, and that is the most important unresolved architectural fact.** *SocialFlow* is a
   rebrand of OpenPost (AGPL, ~7,800 files, web + mobile + server + docs, 20 platforms, media tools, its own AI,
   billing and MCP). *SocialFlow Lite* is a 2,800-line Go publisher for LinkedIn and X built for Banyan. Banyan
   integrates only with Lite. The full fork's local working tree currently has **all 6,903 tracked files staged for
   deletion** (nothing pushed). **Decided 2026-12-11 (ADR-04, accepted): SocialFlow Lite is the publisher; the fork is
   parked.**
3. **The domain boundaries in the brief are largely already the boundaries in the code** — Banyan as its own control
   plane for growth, SocialFlow as the side-effect boundary, CB as agent infrastructure. The disagreements are
   specific: who owns billing/credits, who owns model keys, and where social intelligence lives (§4).
4. **Nothing customer-facing is proven yet.** No real post has been published by any system; Banyan production runs a
   month-old `main`; the CB platform runs only on a developer laptop through a subscription whose terms forbid
   customer use. The architecture is ahead of the evidence. The roadmap (§12) therefore puts *one proven cycle*
   before any consolidation.
5. **Recommendation:** approve the remaining boundaries and ADRs as proposed (ADR-04 is accepted), and keep
   Stages 2–8 behind the first live Banyan cycle. Monid is assessed and **not** recommended for production until
   its data provenance is confirmed (MONID_ASSESSMENT.md).

---

## 2. Repository and service inventory

| Component | Repo / location | Language, stack | Size | Data | Last change | Classification |
| --- | --- | --- | --- | --- | --- | --- |
| **Banyan** | `banyan` (`mvp/socialflow-foundation`) | TypeScript, Next.js 15, React 19, Prisma 6, BullMQ | ~51k lines, 38 models, 27 migrations, 81 API routes, 1,162 tests | PostgreSQL 16, Redis 7 | 2026-12-11 | **Functional but incomplete** — loop built, never run with real accounts; prod on Vercel runs `main` of 2026-11-01 |
| **SocialFlow Lite** | `socialFlow` repo, branch `socialflow-lite` | Go 1.26, stdlib HTTP, modernc SQLite | ~2,800 lines + 1,300 test lines | SQLite file | 2026-11-07 | **Functional but incomplete** — contract-tested in Banyan CI against a stand-in; never posted live |
| **SocialFlow** (OpenPost fork) | `socialFlow` `main` | Go 1.26 (Echo + Huma, bun ORM), web app, mobile, docs | 1,099 Go files; ~7,800 files total | PostgreSQL or SQLite, S3 | 2026-10-29 | **Experimental / unowned** — a rebrand with upstream links still in the README; local tree staged for full deletion |
| **CB agent platform** | `central-brain-agent-platform` | TypeScript, Node 22, raw SQL on pg | 7.6k lines + 6.1k test lines, 10 migrations | PostgreSQL 17 | main 2026-11-18; ~10 worktrees to 2026-12-08 | **Functional, internal-only** — strong engine; cannot serve customer work (licence) |
| **Central-brain console** | `Central-brain` | TypeScript, Next.js | ~57k lines, 309 commits | PostgreSQL 17 (:5435) | 2026-12-08 | **Experimental** — separate product idea ("AI company" console); main consumer of the platform |
| **OpenCode V2** | `@opencode/sdk` 2.2.6 in Banyan; local service via Desktop | TypeScript (vendor) | — | Its own store | vendor | **Unverified in prod** — Banyan embeds it behind `AGENT_RUNTIME=opencode`; platform uses the local service |
| **Hermes** (Nous Research) | Installed desktop app; platform adapters `hermes.ts`, `hermes-acp.ts` | vendor | 935 adapter lines | — | — | **Experimental** — the platform's own rule makes OpenCode V2 the only sanctioned runtime |
| **OpenClaw** | Installed tray app; platform adapter `openclaw.ts` | vendor | 730 adapter lines | — | — | **Experimental** |
| **Codex** | Not found in any repo | — | — | — | — | **Absent** |
| **LangGraph** | Not found | — | — | — | — | **Absent** (ADR-05: not proposed) |
| **Monid** | External SaaS | — | — | — | — | **Not integrated** (Phase 7 gate) |

### Integrations by system

| Integration | Where | Status |
| --- | --- | --- |
| LinkedIn (personal), X | SocialFlow Lite | Unverified live; `doctor` checks app setup |
| ~20 platforms: Bluesky, Discord, Facebook, Instagram, Threads, LinkedIn, X, TikTok, YouTube, Pinterest, Google Business, Mastodon, Lemmy, PeerTube, Pixelfed, PieFed… | SocialFlow (fork) `apps/server/internal/platform` | Inherited from upstream; status unknown in this fork |
| YouTube, Reddit, Bluesky, Hacker News, DEV, Wikipedia (read) | Banyan trend radar `src/lib/research/trends` | Verified with keys where set; others labelled `needs_key` / `no_api` |
| Hacker News, Stack Overflow (read) | Banyan onboarding market scan | Verified |
| OpenAI-compatible models | Banyan `src/lib/ai`, SocialFlow (openai-go) | Banyan: dev model only; prod key not set |
| Stripe | Banyan | Unverified (no account) |
| Paddle | SocialFlow fork | Inherited |
| SMTP | Banyan email outbox | Unverified (no vendor) |
| Google, Microsoft, GitHub, LinkedIn, Facebook, X sign-in | Banyan | Built; live status per provider unknown |
| MCP servers | Banyan (read-only, PAT), SocialFlow Lite (9 tools), SocialFlow fork (stdio CLI), CB platform (tool gateway) | Four separate MCP surfaces |
| Media generation | SocialFlow fork (image prep, text cards, memes, screenshot templates, stock media, video codec); Banyan (video *scripts* only) | No generative image/video provider anywhere |

---

## 3. Component dossiers (significant components only)

| | Banyan | SocialFlow Lite | CB platform |
| --- | --- | --- | --- |
| **Responsibility** | Growth control plane: product understanding, strategy, cycles, approvals, autonomy policy, credits, measurement | Model-free publisher: connect accounts, publish/schedule, idempotency | Run one task's inner loop durably: routing, leases, retries, budgets, audit, holds |
| **Incoming** | Browser; Stripe webhooks; CB signed tool callbacks (`/api/agent-tools`); worker tick | Banyan REST/MCP with API key; OAuth callbacks | Products' REST with project key; console |
| **Outgoing** | SocialFlow Lite; model provider; CB platform; SMTP; Stripe | LinkedIn, X | OpenCode V2 service; signed callbacks to products; webhooks |
| **Owns data** | Workspaces, products, strategies, content, approvals, publications, credits, tracked links | Accounts, encrypted tokens, posts, idempotency keys | Runs, steps, attempts, events, quota pools, holds |
| **Security boundary** | Workspace isolation on every query; approval gate re-checked at publish | API-key hash; tokens AES-GCM; connect links single-use | Project isolation; tools deny-all + allowlist; HMAC tool calls |
| **Operational limits** | Vercel prod has no worker or Redis; agent work inline or by cron | Single instance (SQLite + in-process scheduler); LinkedIn tokens expire ~60 days, no refresh | Needs a signed-in desktop OpenCode service; no API rate limit; no secret rotation |
| **Replacement cost** | Very high (the product) | Low (small, well-specified contract) | Medium; Banyan can run without it (`direct`) |
| **Opportunity** | One pipeline, one runtime, one prod topology | Stay narrow; add refresh; REST as Banyan's transport | Freeze; delete non-V2 adapters; P1 before any customer use |

---

## 4. Domain ownership — brief versus code

| Responsibility | Brief assigns to | Code today | Proposal |
| --- | --- | --- | --- |
| Social accounts, tokens, publishing, scheduling, retries | SocialFlow | SocialFlow Lite | **Agree** |
| Publishing history, execution records | SocialFlow | Both: Lite stores posts; Banyan stores `Publication` with provider response | **Agree, with Banyan keeping its own record** — Banyan's approval-to-publication audit is its product, not a cache |
| Content management, media assets | SocialFlow | Banyan owns drafts, revisions, approvals; no media store anywhere | **Split:** Banyan owns *approved copy* (the approval is about exact text); SocialFlow owns *media assets and their transformations* when media arrives |
| AI content generation | SocialFlow (domain 9) | Banyan (drafting, critic, claims guard) | **Banyan.** Generation is inseparable from strategy, voice and the claims guard; moving it would split the approval boundary |
| Social analytics | SocialFlow | Lite returns `not_found`; Banyan has first-party tracked links | **Split:** SocialFlow owns *provider* metrics; Banyan owns *first-party outcomes* (visits, signups) |
| Social intelligence (search, trends, competitors) | SocialFlow (Phase 7) **and** Banyan ("audience research, competitor analysis") | Banyan trend radar + market scan | **Banyan** (ADR-12). The brief contradicts itself; the code, the data use and the consumer are all Banyan's |
| Agent lifecycle, routing, governance | CB | Banyan's own orchestrator; CB platform optional | **CB provides execution; Banyan keeps its orchestrator** (already ADR-006). An agent's *permission* to act comes from the product |
| Model provider keys, routing | CB | Banyan `src/lib/model` (router, quota, `ModelCall` ledger) | **Banyan for now** (ADR-14). CB has no production key and no route customers may use |
| Credits, billing, customer charging | CB (Phase 10) | Banyan credit ledger + Stripe | **The product.** Customer money stays with the product that has the customer; CB reports cost, it does not bill (ADR-14) |
| Secrets | CB | Each system its own env + AES-GCM | **Each system** until a hosted secrets manager exists (ADR-13) |

---

## 5. Architecture diagrams

### 5.1 Current state (as found)

```
                         ┌──────────────── Banyan  [Verified in CI; Unverified live] ────────────────┐
 Founder ── browser ───▶ │ Next.js app + API ── Prisma ── PostgreSQL 16                              │
                         │ worker (BullMQ, Redis)  [dev/Compose only; absent on Vercel prod]          │
                         │ AGENT_RUNTIME = direct | opencode | platform                               │
                         └───┬──────────────────────────────┬───────────────────────────┬────────────┘
             REST or MCP,    │                              │ HTTP + signed callbacks   │ OpenAI-compatible
             Idempotency-Key │                              ▼                           ▼
                             ▼              CB agent platform [Verified locally,   model provider
              SocialFlow Lite [Unverified    internal-only] ── OpenCode V2 service  [dev model only]
               live] ── SQLite                     ▲            (desktop, Go plan)
                    └─▶ LinkedIn, X                │  Hermes / OpenClaw adapters [Experimental]
                                                   │
                                        Central-brain console [Experimental]

   SocialFlow (OpenPost fork) [Experimental; local tree staged for deletion] — not connected to anything above
```

### 5.2 Target state (proposed, after the first proven cycle)

```
 Founder ─▶ Banyan web + worker [Migrate: off Vercel to one host with Compose]
              │  owns: strategy, approvals, generation, credits, billing, first-party outcomes
              │  research module: trend radar providers (+ Monid only if ADR-12 gate passes) [Proposed]
              │
              ├── REST, Idempotency-Key, contract version ──▶ SocialFlow Lite publisher  [ADR-04 accepted]
              │                                                 owns: accounts, tokens, publishing, provider metrics, media
              │
              ├── signed webhooks (envelope §8) ◀──────────────┘  social.content.published / failed, account.expiring
              │
              └── optional: CB platform for agent inner loops [Proposed: only with a commercial route, P1 done]
                     CB owns: execution, routing, leases, budgets, audit, holds — never publishing, never billing
```

### 5.3 Agent runtime integration (proposed)

```
 Banyan orchestrator (system of record for tasks, approvals, credits)
     │ AgentRuntime interface (src/lib/agents/runtime/types.ts)  [Verified]
     ├── direct     — one model call, product's provider key        [Verified; production default]
     ├── opencode   — embedded @opencode/sdk, worker only           [Unverified live; dev flag]
     └── platform   — CB HTTP, signed tool callbacks                [Verified locally; dev flag]
                         └── CB runtime gateway
                               ├── opencode-v2  [sanctioned]
                               ├── openai-compat [keep: the commercial route]
                               └── hermes, hermes-acp, openclaw, opencode(V1), fake  [Deprecate per CB AGENTS.md / M-84]
```

---

## 6. Technology stack and the Go/Python question

| Layer | Banyan | SocialFlow Lite | SocialFlow fork | CB platform | Console |
| --- | --- | --- | --- | --- | --- |
| Language | TS | Go 1.26.5 | Go 1.26.10 | TS (Node 22) | TS |
| HTTP | Next.js route handlers | net/http | Echo + Huma (OpenAPI) | node:http | Next.js |
| DB access | Prisma 6 | database/sql | bun | pg, raw SQL | pg |
| Queue | BullMQ/Redis | in-process | internal `queue` | Postgres (claims, outbox) | — |
| Validation | zod 4 | hand-written | Huma schemas | contracts package | — |
| Tests | Vitest | go test | go test, Playwright | Vitest + real Postgres | Vitest, Playwright |

**Go assessment.** Go already owns every component that talks to social platforms. That matches the brief's
preferred ownership. Moving Banyan or the CB platform to Go would rewrite ~60k lines of tested TypeScript for no
measured benefit: neither is CPU-bound, both are I/O-bound orchestration, and Banyan's UI and API share types today.
Proposed rule (ADR-01): **new services that hold platform credentials, ingest social data at volume, or run
long-lived schedulers are Go; product control planes stay TypeScript.**

**Python assessment.** Two files in the SocialFlow fork; none elsewhere. Classification: nothing to keep, refactor
or retire. Python is admitted later only behind a job or HTTP contract, for ML or media processing (ADR-10).

---

## 7. Provider architecture (proposed)

Each system already has a provider abstraction; the proposal is to align their *shape*, not merge them into one
registry service.

| Existing abstraction | Where |
| --- | --- |
| `PublishingAdapter` / distribution providers, capability registry with honest status | Banyan `src/lib/publishing`, `src/lib/distribution`, `src/lib/capabilities` |
| Trend radar providers with `live` / `needs_key` / `no_api` / `failed` | Banyan `src/lib/research/trends` |
| `AgentRuntime` with capability probes, quota pools | CB `runtimes/contract.ts`, `runtimes/capabilities.ts` |
| Platform registry, `provider_contract.go`, `feature_support.go`, `providerlimits`, `providerpolicy` | SocialFlow fork |

**Common descriptor (proposed)** every provider exposes, in each system's own language:
`id, version, kind (publish | read | model | runtime | media), capabilities[], auth (none | api_key | oauth),
permissions[], limits {per_hour, per_day, reset}, cost {unit, price, currency, source}, licence (commercial |
internal_only | provider_terms), status (verified | unverified | needs_key | disabled | failed), health_checked_at`.

Lifecycle: **discover → register → validate (doctor/smoke) → authenticate → authorize → execute → meter → monitor →
deprecate**. A provider is advertised to agents only in `verified` status; `licence: internal_only` is refused for
customer work everywhere (CB already enforces this; Banyan should too).

**MCP's place.** MCP is the *agent-facing* surface (founder's own agents, CB tool gateway). Product-to-product calls
stay REST with idempotency keys (ADR-06). Banyan → SocialFlow Lite should switch its default from MCP to REST.

---

## 8. Event and data architecture (proposed)

**There is no shared event bus, and none is proposed yet.** Each producer already has a reliable local mechanism —
CB's transactional outbox, Banyan's BullMQ jobs and email outbox, SocialFlow's queue. Cross-system events should be
**signed webhooks from a producer-side outbox**, the pattern CB already implements (ADR-07).

Envelope:

```json
{
  "id": "evt_01J…",            "type": "social.content.published",   "schema_version": 1,
  "occurred_at": "2026-12-11T09:00:00Z",   "source": "socialflow-lite",
  "tenant": "<consumer's opaque tenant id>",   "correlation_id": "<Banyan publication id>",
  "subject": { "kind": "post", "id": "<provider post id>" },   "data": { }
}
```
Headers: `x-signature: HMAC-SHA256(timestamp.body)`, `x-timestamp`. Consumers dedupe on `id`; producers retry with
backoff to a dead-letter state after N attempts (CB: 10).

Initial event set (only those with a consumer): `social.content.published`, `social.content.failed`,
`social.account.expiring`, `social.account.revoked` (SocialFlow → Banyan); `agent.run.completed` (CB → product,
exists). The other names in the brief (`social.trend.detected`, `campaign.*`) have no cross-system consumer today and
stay internal.

**Data ownership.** One PostgreSQL *server* per environment may host several *databases*; no product reads another's
tables. Redis is per product (Banyan only today). Object storage: proposed for SocialFlow media when media arrives.
Vector database: none exists and none is justified yet (no retrieval workload).

---

## 9. Identity, security, multi-tenancy

| Concern | Today | Proposal |
| --- | --- | --- |
| User identity | Separate per product (Banyan users; SocialFlow fork users; console users) | Keep separate (ADR-13). Shared SSO only when one customer uses two products |
| Tenant | Banyan workspace → organization; Lite "organization" = API key; CB `tenant` opaque | Products pass their own tenant id; never derived from model output (already true) |
| Service-to-service | API keys (Lite), project keys + HMAC (CB), Bearer worker secret | Per-pair credentials, hashed at rest, rotatable with overlap. CB signing-secret rotation is an open gap |
| Agent identity | CB: agent versions; Banyan: roster roles | An agent has no standing permissions; each attempt gets an allowlist (CB) and every proposal is re-checked by the product (Banyan) |
| Prompt injection | Banyan fences crawled text; CB fences inputs and checks `tool.called` | Same rule for any social-data provider: content is data, sanitized, fenced, never routed to a privileged tool |
| Cross-tenant trust root | One CB signing secret covers all tenants | Per-project secrets before CB serves a second product |
| Secrets | Env + AES-GCM in each system | Hosted secrets manager at the production host (Stage 8) |

---

## 10. Model and cost governance

What exists: Banyan has a model router, per-workspace daily quota and a `ModelCall` ledger with tokens and cost
(ADR-007), and a credit ledger with reservations; CB has run budgets, priced spend and quota pools.

**Proposal (ADR-14):** the *product* owns customer-facing money (credits, plans, Stripe); CB owns *execution cost
accounting* and reports it per tenant, agent, workflow and route back to the product with each run. Cost categories
to attribute: inference, social API, media generation, infrastructure, storage. BYOK and enterprise billing are not
proposed until a customer asks.

---

## 11. Observability and reliability

Today: Banyan has redacted JSON logs and `/api/health`; CB has `/ready`, `/admin/stats`, events; Lite has an access
log. No traces, no metrics backend, no alerts anywhere.

Proposed minimum before the first outside founder: health checks on every service, uptime alerts, an alert on dead
letters (Banyan queue, CB outbox, Lite failed posts), and log correlation by Banyan publication id across Banyan and
Lite. OpenTelemetry later, when a second host exists.

**Failure isolation (required, mostly already true):** Banyan down does not stop Lite publishing scheduled posts
(true — Lite schedules in-process). CB down degrades Banyan to `direct` (true — `select.ts`). A social-data provider
down shows `failed` on the radar without affecting publishing (true — separate path).

---

## 12. Migration roadmap

| Stage | Objective | Status | Gate to start | Effort |
| --- | --- | --- | --- | --- |
| **0 Audit** | This document | **Done** (2026-12-11) | — | — |
| **1 Contracts** | Approve ADRs, domain matrix, envelope, provider descriptor | **Proposed** — awaiting approval | — | 1 day of review |
| **— Proof** | One live Banyan cycle: Lite deployed, LinkedIn + X apps, 2 real posts, 1 tracked visit, prod key | **Not started** (needs founder: dev apps, host, key) | Stage 1 | 1 week |
| **2 Go foundation** | Conventions for Go services (layout, logging, testing, Docker) taken from Lite | Proposed | Proof | 2 days |
| **3 Incremental** | Lite: LinkedIn refresh, webhooks to Banyan, contract version; Banyan: REST transport, one pipeline | Proposed | Proof | 2 weeks |
| **4 CB integration** | Commercial route, per-project secrets, rate limits; Banyan `platform` runtime as an option | Proposed | A commercial route exists | 2–3 weeks |
| **5 Provider alignment** | Common descriptor in Banyan, Lite and CB; `internal_only` refused in Banyan | Proposed | Stage 3 | 1 week |
| **6 Social intelligence** | Extra radar providers; Monid only if MONID_ASSESSMENT gate passes | Proposed, **gated** | Stage 5 + provenance answer | 1 week |
| **7 Intelligent workflows** | Radar findings → strategy inputs → cycles, with traceable links | Partly exists (radar → onboarding) | Stage 6 | 2 weeks |
| **8 Hardening** | Secrets manager, alerts, backups off-box, load test on publishing | Proposed | First paying founders | ongoing |

Rollback: every stage is additive behind a flag or env var; no stage removes a working path until its replacement
has run in production.

---

## 13. Technical debt (ecosystem level; Banyan's own register is `docs/TECHNICAL_DEBT.md`)

| ID | Debt | Severity |
| --- | --- | --- |
| ED-1 | Two SocialFlows — **decided: Lite (ADR-04)**; the parked fork's local tree still has every file staged for deletion | Low (owner to resolve) |
| ED-2 | Banyan prod (Vercel) runs a different execution path from dev (no worker, no Redis) and a month-old `main` | High |
| ED-3 | Four separate MCP surfaces with different auth | Medium |
| ED-4 | CB: six runtime adapters, one sanctioned; ~2,000 lines of debt (M-84) | Medium |
| ED-5 | CB: ~10 worktrees and feature branches unmerged; `main` from 2026-11-18 | Medium |
| ED-6 | Banyan ↔ Lite contract duplicated in TS and Go without a version handshake | Low |
| ED-7 | One CB signing secret across tenants; no rotation | Medium (before a second product) |
| ED-8 | SocialFlow fork README still links upstream OpenPost (brand and AGPL source-offer hygiene) | Low |
| ED-9 | No cross-system alerts or correlation | Medium |

## 14. Risk register

| Risk | Likelihood | Impact | Mitigation |
| --- | --- | --- | --- |
| X or LinkedIn API access/cost blocks "two live channels" | Medium | High | Prove with real apps first; export path stays honest |
| Building ecosystem breadth before one customer outcome | **High** (observed) | High | Roadmap gates every stage on the proof |
| Using OpenCode Go for customer work | Medium | High (terms) | CB refuses it; Banyan should refuse `internal_only` too |
| Non-official social data (Monid) violates platform terms | Unknown | High | Gate in MONID_ASSESSMENT.md |
| AGPL obligations on modified SocialFlow services | Low | Medium | Keep source public and linked from the service |
| Losing the SocialFlow fork's uncommitted state | Medium | Medium | Ask the owner before touching that checkout |
| Single developer machine is the only home of CB and console | High | Medium | Push branches; document how to run elsewhere |
