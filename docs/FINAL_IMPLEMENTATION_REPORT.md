# Final Implementation Report — Banyan

Date: 2026-11-29
Branch: `mvp/socialflow-foundation`
Status: **not complete** against the brief's live-publishing definition of MVP. This report records what
is actually built and verified, what remains blocked, and the evidence.

## 1. What existed before

A working Next.js 15 / React 19 modular monolith with PostgreSQL 16 and Prisma (36 models, 13
migrations), a BullMQ worker on Redis, Docker Compose, auth/workspaces, product intake and analysis,
onboarding, strategies, campaigns, content and approvals, a credit ledger, tracked links, an agent
runtime (direct, embedded OpenCode, central-brain platform) and 77 user stories with existing audits.
Postiz had already been removed from runtime code.

## 2. What changed in this implementation pass

- Added the current repository audit (`docs/REPOSITORY_AUDIT.md`) and execution baseline
  (`docs/EXECUTION_BASELINE.md`).
- Fixed maintenance-sweep dead letters caused by Postgres startup races:
  - `docker-compose.yml` now gates web and worker on `postgres: service_healthy`.
  - `maintenanceJobOptions` adds 3 attempts with exponential backoff.
  - Regression test in `tests/queue-and-claim.test.ts`.
- Onboarding milestones now reflect real actions:
  - creating a campaign marks `first_campaign` done (`tests/campaign-route.test.ts`);
  - a confirmed publication — provider, adopted-after-timeout, or manual live URL — marks `activation`
    done (`tests/publishing-activation.test.ts`).
- Added product requirements and backlog mapping under `docs/product/`.

## 3. What is fully functional

- Register, login, logout, sessions, password reset, OAuth scaffolding, role checks.
- Organization → workspace → membership with tenant-scoped queries and cross-workspace 404 tests.
- Product URL intake, SSRF-safe extraction, profile editing/approval.
- Goal → plan → human approval → agent drafts → per-item approval.
- Campaign creation, lifecycle transitions, duplicate/cancel controls.
- Content editing, revisions, regeneration, calendar, approval gate.
- Export/manual publication with a recorded live URL; no publish without approval.
- Credit ledger with reservations, expiry and concurrency coverage.
- Docker Compose stack with migrations, health checks, Redis queue and worker.

## 4. What is partially functional

- SocialFlow.ai: contract, REST/MCP client, adapter, status sync, smoke script and Compose profile
  exist; **no verified live call**.
- Analytics: first-party tracked links and manual/provider status exist; provider metric retrieval is
  unverified and media/webhooks are absent.
- Agent platform: planner, researcher, writer, critic and commander are wired with signed tools; live
  model quota was exhausted, so coverage is mocked.
- Notifications: email outbox and digest code exist; SMTP is optional and unverified.
- Onboarding stage rail shows completed stages via the API; the wizard itself still ends at the plan.

## 5. What remains blocked

1. **SocialFlow.ai live access** — base URL, credentials and real X/LinkedIn accounts. The provider is
   disabled (`SOCIALFLOW_VERIFIED=false`); export mode is the honest path.
2. **Docker rebuild** — the host has 1.9 GB free; the running containers predate the Compose change and
   were not recreated.
3. **Live model run** — quota exhaustion prevents verifying real plan/research/draft output.
4. **Rate limiter** — web logs show the per-process fallback during startup/reconnect even though
   health reports Redis reachable.
5. **Historical queue rows** — 19 old failed sweep jobs remain in Redis; the cause is fixed.

## 6. What was tested

- `npm test`: **1089 passed, 7 skipped**, 105 files, exit 0.
- `tsc --noEmit`: clean.
- `docker compose config --quiet`: exit 0.
- Live stack: postgres/redis/web/worker up; web and postgres/redis healthy.
- `GET :3100/api/health`: `ok: true`, database reachable, schema present, Redis reachable, 13
  migrations applied.

## 7. Integration verification

| Integration | Verified |
| --- | --- |
| PostgreSQL migrations and persistence | Yes, in the running stack |
| Redis queue connectivity | Yes, health reports reachable |
| SocialFlow.ai authentication/publish/status | No live verification |
| SocialFlow contract behavior | Unit/contract tests only |
| Model provider | Labelled template fallback observed; live provider not verified |

## 8. Known limitations

- SocialFlow.ai has no stable public API Banyan can verify; SocialFlow Lite is the supported target.
- No webhook receiver or media upload path.
- Analytics cannot claim reach/engagement without a verified provider.
- Docker stack uses production-like local credentials; rotating the seeded password is still required
  for any real deployment.
- Two local Postgres targets (app `55420`, `.env` `5434`) can cause state to land in the wrong database.
- Documentation still contains historical Postiz-era statements in older architecture files.

## 9. Deployment

Existing instructions remain in `README.md` and `docs/DOCKER_DEPLOYMENT.md`. Summary:

1. Copy `.env.example` to `.env`; set `POSTGRES_PASSWORD`, `APP_SECRET` (64 hex), `WORKER_SECRET`.
2. `docker compose up -d --build`.
3. Watch `docker compose ps` until postgres/redis/web are healthy; `migrate` exits 0.
4. Open `http://localhost:${WEB_PORT:-3000}` and check `/api/health`.
5. Optional SocialFlow Lite: `docker compose --profile socialflow up -d --build`, then set
   `SOCIALFLOW_API_URL` and run `npm run smoke:socialflow -- --publish` before trusting it.

A rebuild is currently unsafe on this host until disk space is freed.

## 10. Remaining P1/P2 priorities

1. Recreate the Docker stack with the readiness gate; confirm no new sweep failures.
2. Verify SocialFlow live with real accounts; set `SOCIALFLOW_VERIFIED=true` only after a passing smoke.
3. Surface onboarding milestones (`first_campaign`, `activation`) in the wizard/dashboard.
4. Fix the rate-limiter Redis fallback and surface queue failures in operations.
5. Add webhooks/media/analytics once the provider contract is confirmed.
6. Consolidate the historical architecture docs and rotate local seed credentials.
