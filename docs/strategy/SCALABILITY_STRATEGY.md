# Banyan — Scalability Strategy

## 1. Position

The current bottleneck is not traffic. It is distribution, activation, publishing reliability and cost per
cycle. Do not scale infrastructure ahead of demand.

## 2. Stages

### Stage 1 — 0–1,000 workspaces (current)

- One Next.js web process, one worker, one Postgres, one Redis.
- Pooled resources; workspace-scoped queries.
- Queue for publication/maintenance.
- Constraints: single web replica; in-process rate-limit fallback; no read replicas.
- Action: make the single node reliable, observable and backed up.

### Stage 2 — 1,000–10,000 workspaces

Triggers: p95 latency >500 ms, queue depth >1,000, DB CPU >70%, publish backlog.

- Run 2+ web replicas behind a load balancer.
- Move rate limiting fully to Redis (remove per-process fallback as primary).
- Separate worker concurrency by job type.
- Add DB indexes based on query plans; connection pooling.
- Move media/assets to object storage.
- Add structured logs/metrics/tracing.

### Stage 3 — 10,000–100,000 workspaces

Triggers: DB write contention, analytics query cost, queue throughput.

- Read replicas for analytics/dashboards.
- Partition high-volume tables (MetricEvent, ModelCall, ActivityEvent) by time/workspace.
- Dedicated analytics store if needed.
- Background export/report jobs.
- Consider service extraction only for a proven hot boundary (not by default).

### Stage 4 — Enterprise/multi-region

Only with contracts and data residency requirements. Avoid premature multi-region complexity.

## 3. Known bottlenecks

| Bottleneck | Symptom | Mitigation |
| --- | --- | --- |
| Rate limiter per-process | Inconsistent limits across replicas | Redis-only limiter; fail closed on auth |
| Synchronous AI calls | Slow requests/timeouts | Queue long runs; progress UI |
| Large content/context prompts | Cost/latency | Retrieval, summarization, caching |
| Analytics table scans | Slow dashboards | Indexes, pre-aggregation, replicas |
| Credit ledger contention | Lock waits | Organization balance design, shorter transactions |
| Publication retries | Duplicate risk | Idempotency + status reconciliation |
| Queue starvation | Delayed posts | Priority queues, concurrency caps |

## 4. Reliability targets

- Web availability 99.9% after paid launch.
- Publish success ≥95% on verified provider; failures surfaced within 5 minutes.
- Queue job failure rate <1%; oldest failed job reviewed daily.
- RPO 24h/RTO 4h initially; tighten for enterprise.
- No duplicate external post (zero tolerance).

## 5. Cost scaling

- Cost per workspace must not grow linearly with headcount.
- Cache product context; avoid re-analysis.
- Route models by task; cap agent steps.
- Use usage deciles to find unprofitable customers.
- Review infrastructure cost per 100 workspaces monthly.

## 6. When to extract a service

Only when:

1. a boundary has independent scaling needs;
2. it has a stable contract and tests;
3. the operational cost is justified by measured load;
4. the team can own another deployable.

Candidates: publishing worker, analytics ingestion. Not candidates: auth, content CRUD, credits.

## 7. What not to do

- Kubernetes before 10k workspaces.
- Per-tenant databases.
- Event sourcing the whole domain.
- A separate vector DB before retrieval evaluation.
- Microservices for resume-driven development.
