# Banyan — System Architecture

As implemented on branch `mvp/socialflow-foundation`, 2026-11-28. This corrects older docs that still mention
Postiz and a worker without Redis.

## 1. Shape

**Modular monolith + asynchronous worker + PostgreSQL + Redis.**

```
Browser
  │ HTTPS, session cookie, same-origin mutations
  ▼
Next.js 15 (App Router, React 19, Node runtime)
  ├── /                 landing
  ├── /app/*            authenticated studio (34 route pages)
  ├── /api/*            78 route handlers
  ├── /t/[slug]         public tracked-link redirect
  └── middleware        cheap auth redirect
        │
        ├── Prisma 6 ──► PostgreSQL 16 (36 models, 24 migrations)
        ├── BullMQ ───► Redis (publication attempts, maintenance sweep)
        └── server-only providers
              ├── OpenAI-compatible / platform agents / OpenCode
              └── SocialFlow.ai (primary publishing boundary)
```

Processes:

| Process | Command | Responsibility |
| --- | --- | --- |
| Web | `npm run dev` / `npm start` | Pages, API, domain logic, DB ownership |
| Worker | `npm run worker` | BullMQ consumers, scheduled sweep, publication attempts |
| Postgres | Docker service | Transactional data |
| Redis | Docker service | Queue, rate-limit coordination when available |

The worker does not duplicate domain rules; it invokes shared server-side functions and APIs with a worker
secret. Publication idempotency lives in the database.

## 2. Domain modules

| Module | Responsibility |
| --- | --- |
| `auth/` | Password hashing, sessions, OAuth, email verification, reset |
| `organizations/`, `products/` | Org → workspace hierarchy, roles, active product cookie |
| `workspace.ts`, `permissions.ts` | Server-side tenant resolution and capabilities |
| `product/`, `research/` | URL intake, SSRF-safe extraction, profile |
| `strategy/`, `campaign/` | Strategy proposals, campaigns, lifecycle |
| `content/` | Drafts, revisions, formats, approval state |
| `publishing/` | Adapter contract, SocialFlow/manual/export, retries, status sync |
| `credits/` | Ledger, reservations, settlement, refunds, budgets |
| `agents/` | Workflow graph, handlers, runtime adapters, tools, verification |
| `model/` | Router, quotas, price table, ModelCall ledger |
| `analytics/` | Tracked links, metric events, funnel |
| `autonomy/` | Policy, earned trust, spot checks |
| `queue/` | BullMQ jobs, options, Redis connection |
| `security/` | Same-origin, SSRF, crypto, rate limiting |
| `activity/`, `notifications/` | Audit trail and email |

## 3. Request lifecycle

Every mutation:

1. same-origin check;
2. rate limit (Redis when available, per-process fallback);
3. JSON body cap + zod validation;
4. session → user → organization/workspace membership;
5. role capability check;
6. state-machine / approval / credit guard;
7. transaction + audit event.

All tenant queries filter by `workspaceId` (directly or through a relation). Cross-workspace IDs return 404,
not 403, to avoid existence leaks.

## 4. Data ownership

- `Organization` owns `Workspace` (product).
- `Workspace` owns profile, goals, campaigns, content, channels, publications, credits, analytics.
- `User` relates through organization and workspace memberships.
- `ModelCall`, `CreditEntry`, `ActivityEvent` are workspace-scoped.
- Current credit account is workspace-scoped with an organization-level starter grant; moving the balance to
  the organization is a planned migration (BOS-061) and must not be assumed implemented.

## 5. Asynchronous work

BullMQ handles:

- publication attempts for scheduled items;
- maintenance sweep (stale reservations, due schedules, cleanup).

Options: bounded attempts, exponential backoff, failed-job retention. The worker waits for Postgres/Redis
health in Docker Compose. Queue state is observable; failures are not silently dropped.

## 6. Provider boundaries

- **Model providers:** adapter interface with OpenAI-compatible, platform and OpenCode runtimes; a labelled
  template fallback exists and is never presented as generated copy.
- **Publishing:** one `PublishingAdapter` contract; SocialFlow is primary; manual/export is the honest fallback.
  Provider responses and external IDs are stored; success requires confirmation.
- **No Postiz** in runtime code or Docker configuration.

## 7. Deployment

Docker Compose: postgres, redis, web, worker, optional migrate. Health checks for Postgres/Redis; web and
worker depend on healthy Postgres. One image runs migrations then the web server; the worker uses the same
image.

Constraints: single web replica today due to in-process rate-limit fallback and some in-memory assumptions.
Do not claim horizontal scalability until shared rate limiting and idempotent queue consumers are verified.

## 8. What not to add yet

- Microservices.
- A separate vector database before retrieval needs are proven.
- A second queue system.
- Per-tenant databases.
- A separate frontend app.

The monolith is not the bottleneck; cost, reliability and distribution are.
