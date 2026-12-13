# Progress

Living status board. Updated as work lands. Companion to
[`worklog.md`](worklog.md) (what changed, when) and
[`docs/IMPLEMENTATION_REPORT.md`](docs/IMPLEMENTATION_REPORT.md) (detailed report).

**Last updated:** 2026-10-30

## Milestones

| # | Milestone | State | Evidence |
| --- | --- | --- | --- |
| 1 | **Capability** — the product can run the whole loop | Met | goal → plan → campaign → content → approval → publish → measure → learn is implemented and reachable; the complete-cycle intake and cockpit are live at `/app/cycles`; all app and API routes build |
| 2 | **Reliability** — behaves correctly under real conditions | In progress | approvals, idempotency, rate limiting, bounded publication retries, fail-fast env guards, SSRF choke point, uniform body caps enforced server-side; **354 unit tests + 42-check live E2E acceptance (42/42 PASS)**; real publishing still unverified against live Postiz credentials |
| 3 | **Growth** — real campaigns produce measurable outcomes | Not started | requires real attributed signups; none observed |

Milestone 3 is deliberately not claimed. Capability and reliability do not imply it.

## What works today

- **Auth & tenancy** — signup, login, cookie sessions, workspace isolation on every route.
- **Onboarding** — optional six-step wizard; skippable; app usable without it.
- **Workspace** — product profile, audience, goal, channels, brand voice.
- **Audience** — insight records with source and confidence.
- **Campaigns** — create, filter, duplicate, detail, status transitions.
- **Content** — channel/format drafts, generation, revisions, editing.
- **Approval** — queue, approve/reject; enforced server-side.
- **Calendar** — scheduled, approved-but-unscheduled, and confirmed publications.
- **Publishing** — connection management (Postiz), re-test, disconnect, blocked states, and automatic bounded retry of transient failures (network, timeout, rate limit) via the worker queue.
- **Analytics** — tracked links, first-party funnel, manual metrics, provenance labels.
- **Experiments** — create, run, draft evidence-based conclusions.
- **Growth** — Banyan's own self-distribution view with honest milestones.
- **Measurement loop** — `/t/[slug]` records clicks and attributes later signups.
- **Complete cycle** — `/app/cycles/new` reads one public product page, shows the observed fields for correction, saves the reviewed snapshot with provenance, and creates a goal with explicit metric/target/window/channels; `/app/cycles/[goalId]` shows the plan, three assets, approval gate, provider-confirmed publications, measured outcomes, and next recommendation. Short-form video is a prepared manual handoff, never a fake publish.
- **Interface** — "Banyan Studio" theme and primitives across every app route; canopy rail with grouped, collapsible navigation; contextual top bar; ⌘K command palette over the full navigation and seven quick actions; goal hero + live signal dashboard; responsive overlay drawer; optional onboarding as a slim prompt, never a gate.
- **Tooling** — `npm run setup` (migrate + seed), `npm run worker`, 354 unit tests, 42-check E2E acceptance script, Dockerfile + CI workflow.

## Partial

- **Publishing** — adapter, lifecycle, idempotency, blocked states, and bounded automatic retry of transient failures implemented;
  **never exercised against a live Postiz account**.
- **Analytics** — provider engagement metrics only exist when an adapter reports
  them (Postiz reports none); manual entry is the only source today.
- **AI generation** — works against any OpenAI-compatible endpoint; without a key it
  uses an always-labelled local template.

## Not started

- Notifications; PostgreSQL, object storage, multi-user collaboration.
- Automated market/competitor scraping. Product intake reads exactly one public page through the SSRF guard; it does not crawl, log in, or scrape at scale.
- Fastlane adapter activation (needs `FASTLANE_API_KEY` verification).
- Reviewed legal copy.

## Next up

1. **Push the CI workflow** — `.github/workflows/ci.yml` is written; pushing it needs a token with `workflow` scope (contents-write is not enough).
2. **Validate the Docker build** on a machine with a docker daemon.
3. **Prove one real publication** end to end with live Postiz credentials.
4. **Production hosting + domain**, then run the runbook smoke checklist.

## How to verify the current state

```bash
npm install
cp .env.example .env      # set APP_SECRET
npm run setup             # migrate + seed
npm run typecheck         # 0 errors
npm test                  # 354 passing
npm run build             # production build green
BASE_URL=http://localhost:3000 bash scripts/e2e-acceptance.sh   # 42 checks
npm run dev               # sign in: SEED_USER_EMAIL / SEED_USER_PASSWORD
```

## Agentic execution runtime (2026-10-28)

**Done**
- Goal entity with NL creation, structured plan, human approval gate, progress
- Orchestrator with persisted task state, retries, crash recovery, parallel-safe batching, verification
- Full distribution workflow as agent tasks: research → strategy → campaign → content → approval → publish → measure → evaluate → recommend
- Business context with provenance (ProfileFact) + inspect/correct UI (/app/context)
- Model router separate from runtime: managed access first, quotas, usage ledger, labeled fallback
- Capability registry incl. Fastlane evaluation (creative/schedule/analytics verified from docs; adapter unverified until credentials; brand analysis not offered by vendor)
- Evidence-backed recommendations with disclosed uncertainty
- 116 unit tests covering transitions, graph resolution, failure recovery, verification, parsing, quotas, permissions
- Execution-first dashboard and goal cockpit UI

**Partial**
- Fastlane adapter: implemented against documented API, needs credentials + live verification
- Publishing: works end-to-end only with a configured Postiz connection; otherwise honestly blocked

**Not started**
- Long-running scheduler (multi-day task pacing), multi-campaign waves, inter-workspace delegation
- External research provider (no verified source available)

## Launch readiness (2026-10-28)

**Done**
- Launch audit (docs/LAUNCH_AUDIT.md) + frozen backlog (docs/LAUNCH_BACKLOG.md); all P0 and P1 items shipped with verification evidence
- Security: SSRF safe-fetch choke point; uniform 512 KB body caps; fail-fast production `WORKER_SECRET`; root 404 + global error boundary; dependency criticals cleared (vitest 5, prisma chain)
- E2E acceptance script committed — 42/42 checks PASS against a live server
- Dockerfile + .dockerignore; CI workflow written (push pending workflow-scoped token)
- Release runbook (docs/RELEASE_RUNBOOK.md) + launch assets (docs/LAUNCH.md)

**Partial**
- ci.yml not yet pushed (GitHub requires `workflow` scope on the PAT)
- Docker image not yet built (no daemon in the build sandbox)

**Documentation set completed (2026-10-28)**
- docs/ARCHITECTURE.md, docs/DATA_MODEL.md, docs/API.md, docs/TESTING.md, docs/SECURITY.md, CHANGELOG.md, CONTRIBUTING.md; README refreshed (173 tests, full document index)

## Vision application — second pass (2026-10-28)

**Done**
- Connections page (growth loop setup N-of-5, data flow pipeline with flowing/stalled health, data quality panel, access & data use trust section) under nav "System"
- Dashboard Agent team panel (6 roles, live status from the AgentTask audit trail) + Recent activity feed (ActivityEvent rendered with evidence links) + attribution coverage signal
- `src/lib/growth-loop.ts` pure helpers + 19 tests → 200/200 unit tests, E2E 42/42, build green, browser-checked 1440/390px

## Learning memory (2026-10-30)

**Done**
- Concluded experiments are now reusable context: `src/lib/learning-memory.ts` (pure) qualifies only complete + interpreted experiments, orders them, and renders bounded word-safe prompt lines.
- Plan draft, research, strategy and channel content prompts (agent and manual generation) receive a labelled "Prior learning" block, read from the Experiment records at call time — no duplicated learning table to drift.
- Command-center chat carries the newest conclusions in its brief and the labelled fallback surfaces the latest one.
- `/app/context` has a visible "Learning memory" section with interpretation, limits, next action and an honest empty state.
- Tests: 331/331 (16 for learning memory + 2 chat assertions, 18 new), typecheck clean, production build green; live browser verification of the memory card and a chat answer quoted from the concluded experiment; E2E acceptance 42/42.

**Partial**
- Learning is per workspace and only as good as the recorded interpretation; it is not statistical evidence and the UI says so.
- An experiment marked complete without an interpretation is excluded (shown as "needs decision" on Experiments) until conclusions are recorded.

**Not started**
- Cross-workspace or cross-product learning; automatic re-running of a follow-up experiment from a conclusion.

## Platform interior redesign (2026-10-30)

**Done**
- "Banyan Studio" theme: warm bone canvas, canopy gradient rail, Inter interface type with serif page titles/figures, tabular numbers, rounded layered surfaces; old micro-radius/flat-card grammar retired inside the app (landing unchanged by scoping).
- Rebuilt primitives (`src/components/ui.tsx`) inherited by all app routes: buttons, fields, cards, badges, empty states, page headers, section headers, segmented tabs.
- New shell: 264px grouped/collapsible canopy rail, workspace + goal card, approvals count, contextual top bar with breadcrumb and live waiting-on-you pill, mobile overlay drawer with Escape/focus/scroll handling.
- Shared navigation model (`src/components/app-nav.ts`) feeding rail, drawer and the command palette (⌘K / Ctrl-K) — 22 destinations + 6 quick actions, keyboard-driven, ARIA combobox/listbox.
- Dashboard: canopy goal hero with honest task-completion figure; four live signal tiles (waiting, in motion, tracked visits, signups) with true-zero-safe 14-day deltas; restructured panel hierarchy with chat below state.
- Auth and onboarding restyled; onboarding remains optional and non-blocking.

**Verified**
- Typecheck clean; 331/331 unit tests; `npx next build` green; E2E acceptance 42/42 on a live server; seeded `/app` returns HTTP 200 with the new command-center markers.
- Environment note: `npm run build`'s Prisma generate can hit Windows `EPERM` while a dev server holds the SQLite engine. The Next build itself was verified directly and the local SQLite client regenerated after stopping the server; CI does not run a concurrent dev server.

**Not started**
- No visual-regression suite; the design system has no automated screenshot baseline yet.

## Complete cycle intake (2026-10-30)

**Done**
- `POST /api/product/intake` reads one public product page through the existing SSRF-safe fetcher (8/min, HTML only, no persistence) and returns a deterministic snapshot of title/Open Graph/meta/h1. It never invents problem, audience or positioning.
- `POST /api/product/snapshot` saves the founder-reviewed profile and `ProfileFact` rows with `user_provided` provenance. `/app/cycles/new` labels observed fields, removes the label when edited, and requires the founder's own problem/audience/value proposition.
- `POST /api/goals` accepts explicit `successMetric`, `metricTarget`, `deadlineDays` and `channels`; these win over model extraction. The strategy handler reads the channel constraint and cannot drop a selected channel.
- `/app/cycles` and `/app/cycles/[goalId]` implement the seven-stage cockpit: plan and assumptions, three assets, approval gate, provider-confirmed publications, manual video handoff, measured clicks/signups, blockers with retry, and the next recommendation.
- Publishing partitions live channels from the manual video channel. A cycle with only approved video content is blocked with an explicit handoff, not marked published. The publish task records `manualHandoff` separately from live attempts.
- Fixed the no-credentials video path: the template provider returns prose, and the video generator now accepts valid JSON, structures prose, or falls back to a labeled context-built skeleton. A malformed video response can no longer exhaust retries and block the whole cycle.
- X and LinkedIn fallbacks are now context-grounded rather than generic template prose: they build from the founder's profile, campaign key message, recorded evidence and CTA, clipped to each channel's limit. They remain labelled `isFallback` and editable.

**Verified**
- `npm run typecheck` clean; **354/354 unit tests** (23 new: intake extractor, channel parser, video normalizer, context-post fallback); `npx next build` green.
- Live end-to-end in a throwaway workspace: public intake returned `Example Domain` with only the name observed; snapshot saved; goal stored `signups`, target 5, 14-day deadline, `channels: linkedin, x, shortvideo`; plan approved; all three drafts completed; the gate waited for human review; approval closed it; the publish task attempted only LinkedIn and X, recorded both blocked for lack of a connection, and kept the video in `manualHandoff` with no publication row. The cycle page rendered `3 of 3 drafted`, `Publishing is blocked`, `Manual handoff: short-form video`, and `No next move has been proposed`. Test workspace and user removed afterwards.

**Partial**
- With no `OPENAI_API_KEY`, all three drafts are context-grounded but deterministic. The fallback is labelled and should still be edited for voice before approval; a live model remains the stronger path for nuance.
- Real publishing remains unverified against live Postiz credentials; a connected channel is required to produce tracked links and measured outcomes.

## Agent `banyan_results` read tool (2026-11-28)

**Done**
- The roster's `banyan_results` permission is backed by a real tool: recorded funnel, confirmed publications split provider/manual with live URLs, tracked-link clicks, recorded campaign metrics and experiment conclusions. Registered in the OpenCode host for the commander, planner, strategist, critic and analyst.
- Honesty rules are structural: a true zero prints as `0`, a completed experiment without a recorded conclusion is labelled unresolved, and unmeasured data is absent rather than estimated.
- Typecheck clean; 20/20 in the affected tool, chat and runtime-tool tests (6 new).
- Proven against real PostgreSQL 16.15 by a guarded integration test (groupBy equals raw SQL; empty aggregate nulls render as true zeros).

## R6 chat proposals (2026-11-28)

**Done**
- New `ChatProposal` table (migration `20261128120000_chat_proposals`): chat proposals are no longer task-bound, and a proposal is inert until a person decides.
- Tools `banyan_propose_post` and `banyan_propose_recommendation`, registered for the commander; drafts reuse the channel/length/banned-term checks, recommendations require a recorded citation.
- Accept/dismiss API and command-center UI: accepting creates a review-queue draft (with its pre-review flags) or an open recommendation in one serializable transaction; a second click is idempotent, a dismissed proposal creates nothing.
- Compose passes `AGENT_RUNTIME` and the model tiers into the Node 24 image, so the stack can run the embedded runtime.

**Not started / needs configuration**
- The running stack is still `AGENT_RUNTIME=direct` and this machine's Node is 22, so the tools are not exercised unless the runtime is set to `opencode` on Node 24 with model tiers.
- A measured commander run on a live model that calls both propose tools.
- Plan and strategy proposals from chat (the table is generic; acceptance needs a goal/strategy decision first).

## Vision review and end-to-end story traceability (2026-12-12)

**Review**
- Vision/goal set reviewed: `vision.md` (philosophy, sound), `STRATEGY.md` (accepted strategy), the strategy library (`docs/strategy/`, 2026-11-28) and `docs/product/PRODUCT_REQUIREMENTS.md` (living requirements). All coherent; two facts had drifted in STRATEGY.md and are now corrected: publishing runs through **SocialFlow.ai** (Postiz removed) and **billing is built** on Stripe. §9/§10 status tables and Appendix A were brought in line with the code.
- Found the story system had forked: a generated US backlog (77 stories) and a hand-written BOS backlog (72 stories) tracked in three places, with stale statuses and no anchor to the vision.

**Done**
- Unified backlog: 86 stories in `scripts/backlog/stories-*.mjs`, one generated set of docs.
- Every story anchors to a stage of the STRATEGY.md §7 founder journey (or foundation / end-to-end suites); the generator validates coverage — a story without an anchor or a stage without a story fails `render.mjs --check`.
- New generated doc `docs/VISION_STORY_MAP.md`: the promise, the nine stages with their stories and statuses, the coverage read-out and the end-to-end workflow (goal → story → build → verify → regenerate).
- Status refresh with evidence: 24 stories moved from Backlog/Review to Done, 4 to Review, 1 to In Progress; blockers updated where SocialFlow Lite unblocked them.
- Six new stories for work built after the backlog froze: US-078 cycle report, US-079 chat proposals, US-080 Stripe checkout, US-081 supervised autonomy, US-082 opt-in continuous cycles, US-083 multi-product organizations (anchors the BOS backlog).
- Backlog summary now: **86 stories · Done 59 · Ready 2 · Backlog 10 · Blocked 1**; P0 not-Done: US-010/011 (production SMTP), US-019, US-037, US-049, US-075.

**Not started**
- The BOS backlog still lives in `docs/user-stories/MULTI_PRODUCT_BACKLOG.md` (detailed) — only its anchor US-083 is in the generated set. Fully migrating BOS-001…072 into the generated pipeline is a follow-up.

## Onboarding story review — deep pass (2026-12-12)

Focused review of every onboarding story against the code. The onboarding epic is now 11 stories: US-018, US-019, US-020, US-026, US-038, US-039, US-040, US-041, US-084, US-085, US-086 (plus the onboarding-adjacent PROFILE and AUTH stories US-010–015, US-021–025).

**Done**
- Added the three missing stories that the 360° onboarding actually implements: US-084 *Onboarding is the first cycle* (4-step intake: site → confirm → market → first cycle; detailed setup as an alternative; explore-first; completes with the first cycle), US-085 *Read the market around the product* (sourced competitors, threads, people, opportunities; founder edits steer a rescan), US-086 *Trend radar* (official APIs where allowed, one-click research elsewhere, idea → cycle angle). All three Done with ONBOARDING_360.md + CI-journey evidence.
- US-025 (analysis failure) → Done: the failed state IS rendered on `/app/product` with Try again / Describe it yourself, and the intake returns to the URL step with retry / start-from-scratch.
- US-018/019/026/039 re-grounded: US-018 notes the nine-stage tracker now backs "Detailed setup"; US-019 pins the real remaining gap (schedule entry/display still uses the browser zone, not the workspace zone — the autonomy scheduler does use it); US-026 lists exactly what is wired (tone/language/themes/avoid/CTA into generation and banned-term checks) and what remains (structured do/don't lists, guidelines); US-039's remaining scope is frequency/formats/audience-focus.

**Verified against code**: onboarding completes when the first cycle starts (`POST /api/profile` sets `onboardingCompletedAt`, applies the browser zone while the workspace holds the default, records `onboarding_complete`); stage marks converge from wizard saves, analysis, campaign creation and first publication (`markStage` in onboarding, analysis-runner, campaigns, publishing); the landing hero prefills the intake URL (`?url=`); "Look around first" never gates.

**Remaining onboarding gaps (open stories)**: US-019 time-zone display, US-026 guidelines, US-039 frequency/formats, US-010/011 production email verification, US-077 landing promise copy.

## Signed SocialFlow webhooks (US-036, 2026-12-13)

**Done**
- `POST /api/webhooks/socialflow`: HMAC-SHA256 over the raw body, 300 s window, one row per event id. 503 without a secret, 401 on a bad signature, 500 (so Lite redelivers) when applying fails.
- An event never decides an outcome. It brings the publication's next status read forward; SocialFlow's own answer still decides. A forged event can at worst cause one early read.
- "Reconnect" and "expiring" account events become an activity entry in each workspace whose own key can see that account.
- Config: `SOCIALFLOW_WEBHOOK_SECRET` (one variable turns both sides on in docker-compose; `WEBHOOK_URL` + `WEBHOOK_SECRET` on the standalone SocialFlow server). Unset, polling works as before.

**Left**
- SocialFlow Lite's sender is on `feat/linkedin-refresh-and-webhooks`; merge it into `socialflow-lite` (the branch Docker and CI build). Until then CI prints SKIP for the delivery check.
- A post Banyan gave up on that later goes out is still only noticed when someone retries it (`checkPriorAttempts`).

## Agent definitions version themselves (2026-12-13)

Found in the founder-journey run: with `AGENT_RUNTIME=platform`, every agent run failed with 409 because Banyan registered each definition as version 1 while the platform already held different content under it, and versions there are immutable. A definition's version is now a fingerprint of its content (`contentVersion`), and workflows and runs follow it. Covered by a unit test that applies the platform's own rule; not yet run against the live local platform.

## Time zones, schedules that go out, and failure paths (US-019, US-075, 2026-12-13)

**Fixed**
- **Posts scheduled from the editor never went out.** The button marked the content as scheduled but created no publication, and the worker only delivers publications. It now goes through the same path as the autopilot, and refuses at once when no connection could send it. A migration returns stuck posts to Approved, so a missed time does not go out by surprise.
- **Two time zones.** Onboarding saved one on the workspace (used by the autopilot), the Workspace page another on the profile (named by the calendar), and times were entered in the browser's. The workspace's is now the only one. A migration keeps a zone chosen on the Workspace page.
- Retries no longer come sooner than a provider's Retry-After; a double click on Publish no longer answers with a server error; published content is no longer reported as "must be approved".

**Added**
- `scripts/failure-paths-check.ts` in CI: every mandatory failure scenario, with the stored state and the founder's message.

## Account security, notifications and the audit log (US-015, US-065, US-072, 2026-12-14)

**Added**
- Settings → Security: change the password, see where the account is signed in, sign out one device or all others.
- A notification bell: what waits on the founder and what went wrong, each linking to the item.
- An audit log at /app/activity/log: every approval, publication and credit movement, linked to its post, campaign and ledger entry.

**Fixed**
- Approving a draft now covers exactly the text that was checked. If it changed or was decided in between, the approval is refused instead of applying to copy nobody reviewed.
- A publishing outcome and its log entry are one write, so a crash cannot leave one without the other.

## Distribution preferences and expiring credits (US-039, US-061, 2026-12-14)

**Added**
- Founders choose platforms, posts per week, formats and the audience to focus on (onboarding and Workspace). The next strategy follows them, with or without a model.
- Every credit grant is a batch with its own expiry, or none, and the one that expires soonest is spent first. The credits page lists them, and a notification comes seven days before any lapse.
- 25 free credits a month from an organization's second month, unless a paid plan is active. `FREE_MONTHLY_CREDITS` changes or disables it.
- `npm run credits:grant` takes `--expires YYYY-MM-DD`.

**Changed**
- Credits from a paid invoice lapse when the paid period ends, as the price book says. Credits granted before this release keep no expiry.

## Pausing, brand rules, a restore drill and dead code (US-048, US-026, US-068, US-070, 2026-12-14)

**Fixed**
- **Free drafts after a failed run.** When a drafting run stopped before its first draft, retrying reused the hold that had already been returned, so the drafts were written without charge or balance check.
- Cancelling a campaign left its scheduled posts on the calendar for good. They now go back to Approved.
- Pausing or cancelling a campaign while drafts are being written now stops the run and returns the unused credits.

**Added**
- Brand voice on the Workspace page: up to three tones, banned words, always/never rules and guidelines. Until now it could only be set during onboarding.
- `npm run db:drill` proves a backup restores completely, and runs in CI.

**Removed**
- Unused landing components and about 650 lines of styles nothing used.
