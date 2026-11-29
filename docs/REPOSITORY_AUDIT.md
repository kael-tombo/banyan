# Repository Audit — BANYAN

Captured: 2026-11-29. Supersedes the 2026-11-01 snapshot in `PROJECT_AUDIT.md` where they differ.
Companion documents: [EXECUTION_BASELINE.md](EXECUTION_BASELINE.md),
[CURRENT_ARCHITECTURE.md](CURRENT_ARCHITECTURE.md), [MVP_GAP_ANALYSIS.md](MVP_GAP_ANALYSIS.md),
[SOCIALFLOW_INTEGRATION_AUDIT.md](SOCIALFLOW_INTEGRATION_AUDIT.md).

## 1. Existing architecture

A modular monolith in one **Next.js 15 / React 19** application, plus a thin **BullMQ** worker:

- 78 API route handlers under `src/app/api`, 34 application pages under `src/app/app`.
- 36 Prisma models on **PostgreSQL 16**; 13 migrations.
- One worker process (`worker/index.ts`) consuming Redis via BullMQ; HTTP-tick fallback without Redis.
- Domain logic in `src/lib` (auth, workspace, product intelligence, agents, campaigns, content,
  publishing, credits, analytics, model router, queue).
- Provider-neutral model layer (`direct`, `opencode`, `platform`) with a labelled template fallback.
- Docker Compose: `postgres`, `migrate`, `redis`, `web`, `worker`, optional `socialflow` profile.

The brief's FastAPI/Celery stack is **not** used; ADR-001/ADR-002 keep the TypeScript monolith and a
Redis-backed worker. No migration is planned without an explicit product decision.

## 2. Functional capabilities

| Area | Implemented | Evidence |
| --- | --- | --- |
| Auth, sessions, password reset, OAuth | Yes | API routes, E2E login/logout/session invalidation |
| Organizations, workspaces, memberships | Yes | `Organization`, `OrganizationMember`, `Workspace`, `Membership`; role guards |
| Onboarding (9 stages, resume, skip) | Mostly | `onboarding` APIs, wizard, progress; two stages not wired (see §4) |
| Product URL intake, SSRF-safe analysis | Yes | `product/intake`, `net/safe-fetch`, analysis runner |
| Product profile edit/approve/versions | Yes | `/api/product/profile*`, approval fields |
| Brand voice / audience | Yes | `ProductProfile.brandVoice`, `AudienceInsight`, facts |
| Strategy generation/review/approve | Yes | `Strategy` model, API routes, review UI |
| Campaigns and lifecycle | Yes | `Campaign`, lifecycle guards, detail UI |
| Content generation/edit/version/approval | Yes | `ContentItem`, `ContentRevision`, approval gate, regenerations |
| Publishing orchestration | Yes | `Publication` idempotency, retries, approval re-check |
| SocialFlow adapter | Built, disabled | REST + MCP client/contract; `SOCIALFLOW_VERIFIED=false` |
| Credits ledger / reservations | Yes | `CreditAccount`, `CreditEntry`, concurrency scripts/tests |
| Analytics (first-party + provider) | Partial | tracked links, metrics, status sync; live provider metrics blocked |
| Agent runtime | Yes | direct/opencode/platform; planner, research, writer, critic, commander |
| Docker Compose | Yes | stack healthy; 13 migrations applied |

## 3. Working features

- Registration, login, logout, session invalidation, password reset tokens.
- Workspace creation at signup, membership roles, tenant-scoped queries (cross-workspace 404 tests).
- Product URL intake and snapshot analysis with SSRF protections and prompt-injection isolation.
- Goal → plan → human approval → agent drafts → per-item human approval.
- Export/manual publishing with a recorded live URL; nothing publishes without approval.
- Credit ledger with reservations and expiry.
- Agent planning/research/drafting, including mounted platform runtime and signed tool callbacks.
- Docker Compose startup, migrations, health endpoint, worker.
- **1086 passing tests, 7 skipped** (103 files), `tsc --noEmit` clean.

## 4. Partially implemented

- **Onboarding stages:** `first_campaign` completes when a campaign is created, and `activation`
  completes on the first confirmed publication (provider-confirmed, adopted after a timeout, or a
  founder-recorded manual URL). Both have focused tests. The wizard still ends at the plan, so the
  later stages appear on the progress rail rather than as wizard steps.
- **SocialFlow:** adapter, contract, REST/MCP transports, smoke script and Compose profile exist; no live
  verified call. `SOCIALFLOW_VERIFIED` must remain false until `npm run smoke:socialflow -- --publish`
  passes on real accounts.
- **Analytics:** first-party tracked links and provider status exist; platform metric syncing is
  unverified, and estimated metrics are intentionally absent.
- **Notifications:** transactional email and digest code exist; SMTP is optional and unverified.
- **Agent platform:** all task agents are wired, but live model quota was exhausted; coverage is mocked.

## 5. Broken or degraded

- Historical queue: 19 `maintenance.sweep` jobs failed while Postgres was starting. Root cause fixed
  (direct Postgres readiness gate, retries/backoff); the existing rows remain until queue maintenance.
- Web logs show `[ratelimit] Redis unavailable, using the per-process limiter` during startup/reconnect
  even though `/api/health` reports Redis reachable. Rate limiting silently degrades to per-process.
- The running Docker containers predate the current Compose change; they have not been recreated.
- Onboarding plan falls back to a labelled template while the model route is unavailable.

## 6. Missing

- A live, verified SocialFlow.ai API connection and real X/LinkedIn accounts.
- Provider webhook handling (only polling/status sync where supported).
- Media upload/attachment support in the SocialFlow contract (capability not verified).
- An `activation` completion trigger tied to the first confirmed publication.
- A consolidated `docs/product/` backlog; the source of truth remains `docs/USER_STORIES.md` (77
  stories) and `docs/user-stories.json`.

## 7. Duplicate implementations

- Several architecture documents describe older states (`ARCHITECTURE.md`, `CURRENT_ARCHITECTURE.md`,
  `PROJECT_AUDIT.md`) that still mention Postiz or say Compose/Redis are missing. They are historical,
  not runtime code.
- Local environment has two Postgres instances in play (app on `55420`, `.env` on `5434`); see §8.

## 8. Security risks

- **Tenant isolation:** enforced in queries and E2E-tested for goals/content; new endpoints need the
  same cross-workspace tests. Agent tool callbacks are signed and task-scoped, but route tests mock the DB.
- **Secrets:** channel configs are AES-256-GCM encrypted; logs are redacted; no tokens are returned to
  the browser. The seeded demo password is the published default in this local database.
- **Rate limiting:** falls back to an in-process limiter when Redis is unavailable, so limits are
  per-replica rather than global during that window.
- **SSRF:** centralized safe-fetch with DNS/redirect/size controls; tests cover cloud metadata.
- **AI tools:** signed HMAC callbacks, 300-second freshness, tenant + task correlation, no publish tool.
- **Dev cookies:** `SameSite=None; Secure; Partitioned` in development for embedded previews; production
  uses Lax + Secure.

## 9. Technical debt

- Uncommitted agent-platform work (40 files) must be reviewed and committed deliberately.
- Two database targets in the local environment cause state changes to land in the wrong database.
- `maintenance.sweep` failures were only visible in Redis/health, not surfaced in the UI.
- Documentation drift (Postiz-era docs, stale route/model counts).
- No automated test boots the real worker scheduler; the new job options are unit-tested only.

## 10. Postiz removal status

No Postiz adapter, SDK, container, env var or API call exists in `src`, `worker`, `prisma` or
`docker-compose.yml`. The only runtime mention is the guard comment in
`src/lib/distribution/providers.ts`; historical mentions remain in docs. `US-028` and `US-029` record
the completed removal and E2E verification. **No further removal is needed.**

## 11. SocialFlow.ai integration status

| Capability | Evidence | Status |
| --- | --- | --- |
| Authentication / API key | `socialflow/client.ts`, adapter config | Built, unverified live |
| Account discovery | adapter/contract types | Built, contract-tested only |
| Publishing | `adapter.ts`, idempotent publish | Built, no live confirmation |
| Scheduling | provider payload + publication scheduling | Built, unverified live |
| Status sync | `publishing/status-sync.ts` | Built, unverified live |
| Analytics | provider metric mapping | Partial |
| Webhooks | none found | Missing |
| Media | not verified | Missing |

The provider is disabled unless `SOCIALFLOW_API_URL` is set and `SOCIALFLOW_VERIFIED=true`; export/manual
publishing is the honest live path.

## 12. Recommended target architecture

Keep the current modular monolith and worker. Enforce module boundaries already present in `src/lib`:
identity/workspaces, product intelligence, strategy, campaigns/content, approvals, distribution
(`socialflow/`), analytics, agents, notifications, credits, audit. Add no new services for the MVP.
The only architectural change worth making is consolidating integration access behind the existing
provider interface and finishing the SocialFlow boundary.

## 13. Migration risks

- Rewriting the backend would invalidate 1086 tests, Prisma migrations, Docker images and the agent
  runtime work; high risk, no user value.
- Recreating Docker volumes or resetting the database would destroy 67 local users and workspace data.
- Changing the session cookie policy would break embedded preview sign-in.
- Setting `SOCIALFLOW_VERIFIED=true` without a live smoke pass would make the UI claim an integration
  that does not work.

## 14. Reusable components

Auth/session, workspace/role guards, safe-fetch, product intake/analysis, model router and quota,
agent runtime and signed tool route, campaign/content state machines, approval gate, publication
idempotency/retry, credit ledger, tracked links, Docker/Compose and the existing test harness.

## 15. Implementation priorities

1. **P0:** verify SocialFlow live with real credentials/accounts; keep export mode until then.
2. **P0:** recreate the Docker stack with the new readiness gate and confirm the sweep no longer fails.
3. **P1:** show the completed `first_campaign`/`activation` stages in the wizard and dashboard, not
   only in the progress API.
4. **P1:** fix the rate-limiter Redis fallback and surface queue failures in operations.
5. **P1:** consolidate the backlog into `docs/product/` only if the team requires that exact layout;
   do not rewrite the 77 existing stories superficially.
6. **P2:** webhooks, media, richer analytics once the provider contract is confirmed.
