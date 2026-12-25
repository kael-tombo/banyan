# ADR-001 — Modular monolith with an asynchronous worker

**Status:** Accepted · 2026-11-28 · Owner: CTO

## Problem

Banyan needs reliable AI workflows, publishing retries and a web app without paying the operational cost of
distributed systems before product-market fit.

## Options

1. Microservices per domain (auth, content, publishing, analytics, agents).
2. Modular monolith + worker + Postgres/Redis.
3. Serverless functions per route with managed queues.

## Trade-offs

| Option | Advantage | Disadvantage |
| --- | --- | --- |
| Microservices | Independent scaling/deploy | Network, observability, consistency, team overhead |
| Modular monolith | Simple deploy, transactions, shared types, fast iteration | Single deploy unit; discipline required at module boundaries |
| Serverless | Elastic, low idle cost | Cold starts, long agent runs, local dev complexity, vendor coupling |

## Decision

Keep the Next.js modular monolith, a BullMQ worker, Postgres and Redis. Extract a service only for a measured
hot boundary with a stable contract.

## Evidence

The current system already runs this shape with a large test suite (last recorded: 1,092 passed, 7 skipped),
Docker Compose, 24 migrations and a working worker. A rewrite would discard working functionality and delay
customer validation. The bottleneck is distribution and retention, not architecture.

## Impact assessment

| Dimension | Assessment |
| --- | --- |
| Implementation cost | Low: no new services; existing code/tests retained |
| Customer impact | Positive: faster iteration and consistent behavior |
| Revenue impact | Neutral directly; enables faster shipping |
| Architectural impact | One deploy unit; module boundaries must be enforced |
| Operational risk | Medium: a bad deploy affects all surfaces; mitigated by tests/rollback |

## Consequences

- One deploy unit; rollbacks affect everything.
- Must enforce module boundaries and tenant scoping in code review.
- Rate limiting must move fully to Redis before multiple web replicas.
- Worker must remain idempotent and observable.

## Change conditions

Extract publishing or analytics when p95 latency/queue depth or DB load cannot be solved with vertical
scaling/indexes, and the team can operate another deployable.
