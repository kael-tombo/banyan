# Execution Baseline — BANYAN

Captured: 2026-11-29
Repository: `C:\Users\All in one\OneDrive\Desktop\banyan`
Branch: `mvp/socialflow-foundation`
HEAD: `e932177 Make posting by hand a clear three-step path, and count it down on the cycle` (2026-11-08)

This baseline follows TASK-000 of the execution brief. It records what exists **before** any change. No
destructive change, database reset, volume deletion or backend rewrite has been made.

## 1. Working tree

- 40 tracked files are modified, all pre-existing work from the current branch. They include the agent
  runtime (`src/lib/agents/runtime/**`), model ledger, onboarding, distribution handlers, Docker files,
  tests and worklogs. They are **not** to be reverted.
- The branch is `mvp/socialflow-foundation`, not `main`.
- No untracked files were present at baseline time besides generated build output excluded by Git.

## 2. Stack as built

| Concern | Brief asks | Repository has | Decision |
| --- | --- | --- | --- |
| Backend | FastAPI | Next.js 15 route handlers (Node 24) | **Do not rewrite.** Reuse the working implementation (brief §0.2: reuse existing working code). |
| Frontend | Preserve viable framework | Next.js 15 + React 19 + Tailwind 4 | Keep. |
| Database | PostgreSQL | PostgreSQL 16 + Prisma 6, 13 migrations | Keep. |
| Background jobs | Celery | BullMQ worker (`worker/index.ts`, `dist/worker.js`) on Redis | Keep; equivalent role, already deployed. |
| Queue/cache | Redis | Redis 7, AOF enabled | Keep. |
| Deployment | Docker Compose | `Dockerfile`, `docker-compose.yml`, `docker-compose.prod.yml` | Validate, do not replace. |
| Architecture | Modular monolith | One Next.js app (UI + API) plus a worker process | Matches the intent; ADR-001 explains the single process. |
| Distribution | SocialFlow.ai primary, Postiz removed | SocialFlow adapter (REST + MCP) behind `SOCIALFLOW_VERIFIED`; no Postiz runtime code | Keep; live verification blocked. |
| AI | Provider-neutral | `src/lib/model/router.ts` + runtime selection (`direct`, `opencode`, `platform`) | Keep. |

A FastAPI/Celery rewrite would replace a working, tested system and is not justified by the brief's own
reuse rule. It remains an explicit product decision, not an implementation detail.

## 3. Existing engineering artifacts

The brief's deliverables largely exist under equivalent paths; new duplicates were not created.

| Brief artifact | Existing equivalent | State |
| --- | --- | --- |
| 60+ user stories | `docs/USER_STORIES.md` (77 stories), `docs/user-stories.json` (77) | Present |
| Dependency graph | `docs/USER_STORY_DEPENDENCIES.md`, `docs/user-stories.json` (`criticalPath`) | Present |
| Sprint/release plan | `docs/SPRINT_PLAN.md`, `docs/IMPLEMENTATION_ROADMAP.md` | Present |
| Frontend/backend/database/infra audit | `docs/PROJECT_AUDIT.md`, `docs/CURRENT_ARCHITECTURE.md`, `docs/MVP_GAP_ANALYSIS.md`, `docs/TECHNICAL_DEBT.md` | Present |
| Distribution audit | `docs/ARCHITECTURE_DECISIONS.md` (ADR-003), `docs/mvp-blockers/01-no-live-publishing-rail.md` | Present |
| SocialFlow audit | `docs/SOCIALFLOW_INTEGRATION_AUDIT.md`, `docs/SOCIALFLOW_INTEGRATION.md` | Present; live access missing |
| Progress log | `docs/DEVELOPMENT_PROGRESS.md`, `progress.md`, `worklog.md` | Present |
| Test/acceptance criteria | `docs/ACCEPTANCE_CRITERIA.md`, `docs/TESTING.md` | Present |

The brief's `docs/audit/*` and `docs/backlog/*` filenames were not created as empty duplicates; the
equivalent documents above are the source of truth.

## 4. Postiz status (TASK-005)

`src` contains **no Postiz adapter or integration**. The only runtime mention is the guard comment in
`src/lib/distribution/providers.ts` ("Postiz was removed (US-028) and must not be re-added"), plus
historical references in docs and acceptance criteria. `US-028`/`US-029` record the removal and its
verification. No code removal is pending.

## 5. SocialFlow.ai status (TASK-006 / TASK-032)

Present in the repository:

- `src/lib/distribution/socialflow/{adapter,client,contract,mcp-transport}.ts`
- REST and MCP transports, contract validation, idempotent publishing, status sync, retries
- `scripts/smoke-socialflow.ts` (`npm run smoke:socialflow -- --publish`)
- Optional Compose profile `socialflow` (SocialFlow Lite)

**Live integration is not verified.** The adapter is disabled unless both `SOCIALFLOW_API_URL` and
`SOCIALFLOW_VERIFIED=true` are set, and `SOCIALFLOW_VERIFIED` is only set after the live smoke test
passes on real accounts. The audit records that SocialFlow.ai exposes no stable public API Banyan can
verify (`docs/SOCIALFLOW_INTEGRATION_AUDIT.md`); the repository's supported target is SocialFlow Lite.
Export/manual publication is the honest live path until credentials and accounts exist.

## 6. Automated test baseline

Command: `npm test` (Vitest).

```
Test Files  103 passed (103)
Tests       1086 passed | 7 skipped (1093)
Duration    6.84s
Exit        0
```

`tsc --noEmit` was clean in the immediately preceding change. The 7 skipped tests are database
integration tests that require an explicit Postgres test target (see `tests/*.integration.test.ts`).

After the queue/Compose fix: `tests/queue-and-claim.test.ts` → 20 passed; `tsc --noEmit` clean;
`docker compose config --quiet` exit 0. The running containers were **not** recreated, so they still
use the previous Compose dependency graph and worker image.

## 7. Docker and runtime baseline

`docker compose config --quiet` → exit 0. Services: `postgres`, `migrate`, `redis`, `web`, `worker`
(plus optional `socialflow`).

`docker compose ps`:

| Service | Image | Status |
| --- | --- | --- |
| postgres | postgres:16-alpine | Up 29 minutes (healthy) |
| redis | redis:7-alpine | Up 29 minutes (healthy) |
| web | banyan-app:local | Up 29 minutes (healthy), `0.0.0.0:3100->3000` |
| worker | banyan-app:local | Up 29 minutes |

`GET http://127.0.0.1:3100/api/health` → `ok: true`; database reachable, schema present,
Redis reachable, 67 users, queue `waiting: 0, delayed: 1, failed: 19`.

Migration log: 13 migrations found; all applied successfully.

Diagnosed and fixed during this baseline:

- **Queue failures:** all 19 failed jobs are `maintenance.sweep` occurrences that ran while Postgres was
  still starting up (`FATAL: the database system is starting up`). The worker only depended on the
  one-shot `migrate` service, which does not re-run on later `compose up` calls. `docker-compose.yml`
  now gates `web` and `worker` directly on `postgres: service_healthy`, and the sweep job uses
  `maintenanceJobOptions` (3 attempts, exponential backoff, failed-job retention). The historical 19
  rows remain in Redis until a worker/queue maintenance action removes them.
- Web logs still show `[ratelimit] Redis unavailable, using the per-process limiter`; the health
  endpoint reports Redis reachable now, so this appears to be a startup/reconnect window. Not yet fixed.

**Not run:** `docker compose build` and a fresh `docker compose up`. The existing stack was built three
weeks ago. The system drive has 1.9 GB free of 238 GB, and Docker reports 22.85 GB of build cache and
10.54 GB of reclaimable images. A rebuild risks filling the disk; pruning requires explicit
authorization because it affects shared Docker state.

## 8. Journey status

| Stage | Status | Evidence |
| --- | --- | --- |
| Registration / login / workspace | Working | E2E suite; live browser sign-in |
| Guided onboarding | Working, with gaps | 9-stage progress; `first_campaign`/`activation` stages are not wired to campaign/publication creation |
| Product URL → analysis → profile approval | Working | Product intake and profile approval routes; E2E |
| SocialFlow connection | Blocked externally | Adapter built; no verified live API/accounts |
| Strategy generation → approval | Working | Strategy routes, review UI, tests |
| Content generation → review → approval | Working | Drafting runtime, approvals gate, tests |
| Publishing through SocialFlow | Not verified live | Manual/export path only; `SOCIALFLOW_VERIFIED=false` |
| Status sync / dashboard | Partial | Provider-confirmed and manual statuses; live SocialFlow sync blocked |

## 9. Blockers

1. **SocialFlow.ai live access**: base URL, API credentials/authorization and real X/LinkedIn accounts
   are required before `SOCIALFLOW_VERIFIED=true` can be honest.
2. **Disk headroom**: 1.9 GB free blocks a safe Docker rebuild without pruning or freeing space.
3. **Model quota**: the OpenCode Go allowance was exhausted earlier; platform plan/research/draft runs
   were exercised only against mocks. Onboarding plan currently falls back to a labelled template.
4. **Onboarding stage wiring**: `first_campaign` and `activation` never complete automatically.
5. **Queue health**: 19 failed jobs and the rate-limiter Redis warning need triage.

## 10. Next ready work

1. Triage the 19 failed queue jobs and the rate-limiter Redis warning (P0 reliability).
2. Finish onboarding truthfulness: `first_campaign` now completes on campaign creation (tested); wire
   `activation` to the first confirmed publication (P0).
3. Run the SocialFlow smoke test once credentials and accounts exist; keep export mode labelled until
   then (external dependency).
4. Re-run a Docker build after freeing disk space, then execute the full journey in the container stack.
5. Confirm whether a FastAPI/Celery migration is genuinely required; no such rewrite is started here.
