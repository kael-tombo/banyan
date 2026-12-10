# Ecosystem ADRs (proposed)

Date: 2026-12-11. **Every record here is Proposed unless marked Accepted.** None is accepted until the founder approves it. Accepted so far: ADR-04, ADR-06, ADR-07 (2026-12-11). Existing
accepted records stay authoritative: Banyan [ADR-001…007](../ARCHITECTURE_DECISIONS.md) and the CB platform's
`docs/adr/`. Where a proposal touches one of those, it says so.

Format: Context · Options · Decision (proposed) · Consequences and risks · Migration · Validation.

---

## ADR-01 Go-first, scoped to where Go already wins

**Context.** Social connectors (SocialFlow fork, SocialFlow Lite) are Go. Banyan (~51k lines) and the CB platform
(~14k lines incl. tests) are TypeScript. No component is CPU-bound.
**Options.** (a) Rewrite everything in Go. (b) Go for new credential-holding, ingestion and scheduler services;
control planes stay TS. (c) No rule.
**Decision.** (b).
**Consequences.** No rewrite. A new service that holds platform tokens, ingests social data at volume or runs a
long-lived scheduler starts in Go, using Lite's conventions. Risk: two languages to maintain — already the case.
**Migration.** None. **Validation.** Each new service's ADR states which side of the rule it falls on.

## ADR-02 Modular monoliths, three deployables

**Context.** Each system is already one deployable (plus a worker for Banyan).
**Options.** Microservices per bounded context; modular monolith per product.
**Decision.** Modular monolith per product: Banyan (web + worker from one image), SocialFlow publisher, CB platform.
Extract only for a named reason (security boundary, scaling, failure isolation).
**Consequences.** Low ops cost (philosophy principle 9). **Validation.** Any extraction ADR names its reason.

## ADR-03 CB is execution and governance, never business logic

**Context.** CB platform's own architecture already says products own tools, approvals and side effects.
**Decision.** Confirm it. CB owns runs, routing, leases, budgets, audit, holds, the tool gateway. It never publishes,
never bills a customer, never stores product data beyond run inputs and outputs.
**Consequences.** CB stays small and replaceable; the console's "AI company" features are a separate product, not
platform scope. **Validation.** No product table or product-specific branch in `apps/platform/src/core`.

## ADR-04 Which SocialFlow — **Accepted 2026-12-11** (founder)

**Context.** *SocialFlow Lite* (2.8k lines, LinkedIn + X, built to Banyan's contract) and *SocialFlow* (OpenPost
fork, ~7,800 files, 20 platforms, media tools, its own AI, billing and users). Banyan integrates only with Lite. The
fork's local tree has all tracked files staged for deletion.
**Options.**
(a) **Lite is the publisher for now; the fork is parked.** Smallest surface; proves the cycle; expand Lite one
platform at a time by porting adapters from the fork.
(b) **The fork becomes SocialFlow, Lite is retired.** 20 platforms at once, but a large AGPL codebase to own, an
upstream to track, and its own users/billing/AI that overlap Banyan.
(c) **Track upstream OpenPost unmodified and call it over its API.** Least code owned; depends on upstream's API.
**Decision.** (a): SocialFlow Lite is the publisher; the OpenPost fork is parked, not developed and not deleted.
Revisit after ten paying Banyan workspaces.
**Consequences.** Brief's "40+ integrations" is not claimed. Porting an adapter from the fork is the expansion path.
**Validation.** Founder approved 2026-12-11. Still open: the fork checkout's staged deletion is for its owner to
resolve. Next for Lite: the first live post (blocker 01), LinkedIn token refresh, webhooks to Banyan, and REST as
Banyan's default transport (ADR-06).

## ADR-05 Hermes, OpenClaw, OpenCode, Codex, LangGraph

**Context.** CB has adapters for Hermes, Hermes-ACP, OpenClaw, OpenCode V1/V2; its own rule sanctions V2 only.
Codex and LangGraph are absent.
**Decision.** OpenCode V2 plus `openai-compat` (the commercial route) are the only runtimes. Delete the Hermes,
OpenClaw, V1 and fake adapters (CB M-84). Coding agents (OpenCode, Codex) are developer tools, not product
runtimes. LangGraph is not adopted: Banyan's orchestrator and CB's engine already provide graph state, durability
and retries.
**Would change it.** A workload a sanctioned runtime cannot serve, measured.

## ADR-06 REST between products, MCP for agents, no gRPC — **Accepted 2026-12-11** (founder)

**Decision.** Product-to-product: REST/JSON with idempotency keys and a contract version. Agent-facing: MCP.
gRPC: not justified at this volume. Banyan's default SocialFlow transport moves from MCP to REST.
**Validation.** Banyan's smoke script passes over REST; MCP stays for the founder's own operator agent.

## ADR-07 Signed webhooks from producer outboxes; no shared broker — **Accepted 2026-12-11** (founder)

**Context.** No cross-system event volume exists. Each system has a local reliable mechanism.
**Options.** Kafka/NATS/Redis Streams shared bus; signed webhooks from outboxes.
**Decision.** Signed webhooks with the envelope in the review §8, producer-side outbox, consumer dedupe on event id.
**Would change it.** More than three consumers of one event type, or measured delivery lag.

## ADR-08 Database ownership

**Decision.** One database per product (a shared Postgres *server* per environment is fine). No cross-product
table reads. Redis per product. Object storage owned by the media owner (SocialFlow) when media exists.
No vector database until a retrieval workload exists.

## ADR-09 Provider abstraction: aligned shape, separate registries

**Decision.** Each system keeps its registry, using the common descriptor (review §7). Advertise only `verified`
providers to agents; refuse `internal_only` for customer work in every system.
**Consequences.** No central provider-registry service to run. **Validation.** Banyan adds the `licence` field
and refusal; test that an internal-only route is never chosen for a customer workspace.

## ADR-10 Python retention

**Context.** No Python in any repo beyond two files in the fork.
**Decision.** Nothing to retain or retire. Python admitted only for ML/media processing behind an HTTP or job
contract, deployed as its own service.

## ADR-11 Media pipeline

**Context.** No generative media provider anywhere; the fork has deterministic media tools; Banyan ships video
scripts as manual handoffs.
**Decision.** Out of scope until a cycle needs it. When it does: the media owner is SocialFlow (assets, transforms,
storage); generation providers sit behind the provider descriptor with cost metering; Banyan approves the asset
version like it approves text.

## ADR-12 Social intelligence lives in Banyan's research module

**Context.** The brief assigns it to SocialFlow (Phase 7) and to Banyan ("audience research, competitor
analysis"). Banyan already has a provider-based trend radar with an explicit no-scraping rule; the consumers of the
data are Banyan's strategist and onboarding; SocialFlow Lite is deliberately model-free and read-free.
**Options.** (a) New Social Intelligence Engine in SocialFlow (Go). (b) Extend Banyan's trend radar providers.
(c) A separate intelligence service.
**Decision.** (b). New providers implement the radar's provider interface; findings carry provenance and status.
**Consequences.** No new service; the publisher stays narrow. If a second product needs the same data, extract the
provider layer then. **Validation.** A new provider ships with fixture tests and a `needs_key`/`failed` path.

## ADR-13 Identity and authorization

**Decision.** Separate user identity per product; tenant ids passed by the product, never from model output;
per-pair service credentials, hashed, rotatable with overlap; per-project signing secrets in CB before a second
product. A hosted secrets manager at the production host.

## ADR-14 Cost governance: products bill, CB accounts

**Context.** Brief asks CB to centralize credits and billing. Banyan has a credit ledger, plans and Stripe
(ADR-007: one ledger). CB cannot serve customer work today.
**Decision.** The product with the customer owns credits, plans and charging. CB reports per-run cost (tokens,
route, price) with each result; the product records it in its ledger. Revisit when two products bill the same
customer.

## ADR-15 Deployment topology

**Context.** Banyan on Vercel lacks a worker and Redis, so production runs a different path from dev; Lite needs a
host with disk; CB needs a long-lived process.
**Decision.** One small host (or Railway/Fly) running the existing Compose stack: Banyan web + worker, Postgres,
Redis, SocialFlow Lite. Vercel serves only the marketing site, or nothing. CB is not deployed for customers until
ADR-03/ADR-13 prerequisites and a commercial route exist.
**Validation.** `scripts/smoke-prod.sh` passes on the host; dev and prod run the same worker path.
