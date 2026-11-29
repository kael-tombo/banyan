# Worklog

Chronological record of changes. Newest entries at the bottom.

---

## 2026-10-27 — Repository audit and repair

**Starting point.** A substantial but non-compiling Banyan.ai MVP: Next.js 15 +
Prisma/SQLite, domain layer and API routes largely written, no tests, no README.

### `fc87ce4` — fix: make the project compile and stop rendering unstyled

The project had 39 TypeScript errors, and two of them were real runtime defects
rather than type noise:

- The body-parsing helper inferred a schema's **input** type instead of its output,
  and routes called it with an already-parsed body while it tried `req.json()` —
  every POST/PATCH route would have thrown.
- `src/app/layout.tsx` never imported `globals.css`, so **no page had any CSS**.
  The whole app rendered as unstyled text.

Also corrected wrong Prisma query shapes (`Publication` is reached via
`contentItem`, not a `workspaceId` column), a missing `"metric"` activity type, and
several prop/type mismatches in forms.

### `c2cca70` — feat: restore tracked links, seeding and the publishing worker

The measurement loop was dead: `trackedLinkUrl()` pointed at `/t/[slug]`, which had
no route, and `recordClick()` was never called. Added the redirect route (records
the click, sets the visitor cookie for attribution, restricts redirects to
http/https), the missing `prisma/seed.ts` (so `npm run setup` works, and Banyan has
its own self-distribution workspace), and `worker/index.ts` (so `npm run worker`
works).

### `6159861` — feat: add the dashboard pages that were linked but missing

`/app/approvals`, `calendar`, `publishing`, `analytics`, `experiments`, `settings`,
`growth` and `content/new` were referenced from the navigation and dashboard but did
not exist — dead links throughout the app. All implemented against real queries.

### `d6057e7` — test: add unit tests for the pure domain logic

Vitest configuration plus 32 tests covering workflow state machines, channel/format
validation, experiment summaries, secret encryption, rate limiting and AI output
schemas.

### `7a83579` — docs: add README and implementation report

Setup, architecture, routes, and an honest status report that separates what works
from what is unverified.

### `e6fbccb` — feat: make onboarding optional instead of a gate

New accounts were redirected out of the app until a six-step onboarding form was
finished, which blocked the product behind setup. Everyone now lands in the app;
an in-app prompt and a "Skip for now" link in the wizard guide setup without
preventing use.

### `d7a3acc` — feat(ui): group navigation, add a mobile menu and page states

Eleven flat nav items became three groups (plan / distribute / measure), with a
real collapsible mobile menu replacing a cramped horizontal strip. Added a skip
link, a loading skeleton, a recoverable error boundary, automatic label-to-control
association for form fields, and a confirmation before deleting an insight.

### Verified after each change

| Check | Result |
| --- | --- |
| `npm run typecheck` | Pass (0 errors, was 39) |
| `npm test` | Pass — 32 tests |
| `npm run build` | Pass — 48 routes |
| `npm run setup` | Pass — migration + seed |
| Runtime smoke | Public routes 200; protected → redirect to login; tracked link records a click; all authenticated pages 200; styled output confirmed in the browser |

---

## 2026-10-28 — Bounded retry policy for publications

### feat: retry transient publication failures with backoff (commit pending)

Before this change, any provider hiccup permanently failed the publication and
the content — a 30-second Postiz outage or one 429 killed a scheduled post for
good, with the user left to notice and restart it by hand.

- **`src/lib/publishing/retry.ts` (new)** — pure retry policy: transient vs
  permanent classification, `MAX_PUBLISH_ATTEMPTS = 4`, exponential backoff from
  one minute capped at thirty, deterministic 15% jitter, explicit provider
  `Retry-After` honored but also capped. Unknown errors are permanent by
  default — a retry must be a conscious policy decision, not a default.
- **Postiz adapter** now classifies HTTP statuses (408/429/5xx transient; other
  4xx permanent), parses `Retry-After`, and marks its own network/timeout
  failures transient. `PublishResult` gained `retryable` / `retryAfterMs`.
- **`executePublication`** on a transient failure reschedules the publication
  and rolls the content back to `scheduled` (a state-machine extension:
  `publishing → scheduled`), so the worker re-attempts it through the *same*
  guarded path — approval is re-verified and the duplicate-publication check
  still applies. Retries keep the existing publication row (same
  `idempotencyKey`), never create a second one.
- **Terminal after four attempts**: `publication_failed` with the full attempt
  count in the audit summary.
- **12 new tests** (44 total): classification of transient classes, the
  attempt cap, exponential growth, the cap, `Retry-After` handling, and jitter
  bounds.

Known limitation recorded honestly: a retry after a partial provider success
(e.g. the post landed but the response was lost) could duplicate a post, because
Postiz's public API offers no verified idempotency token. The bounded attempt
cap keeps the blast radius small; a dedup-by-`group` probe against a live
account remains the real fix.

## 2026-10-28 — Agentic execution and distribution upgrade

- New persistent execution model: `Goal`, `GoalPlan`, `AgentTask`, `TaskRun`,
  `ProfileFact`, `Recommendation`, `ModelCall` (+ `Campaign.goalId`).
  Migration `20261028072735_agentic_execution_runtime`.
- Central orchestrator (`src/lib/agents/orchestrator.ts`): dependency
  resolution, crash-recovery leases, bounded transient retries, parallel
  execution for independent tasks only, verification-before-completion,
  publish reconciliation, cached goal progress. Pure decision logic in
  `graph.ts` is unit-tested without a database.
- Agent handlers: plan_draft (human approval gate), research, strategy,
  campaign_plan, content_draft, approval_gate, publish, measure, evaluate,
  recommend — all with honest fallbacks and explicit outcomes.
- Model router (`src/lib/model/router.ts`): managed-first provider resolution,
  per-workspace daily live-call quota (`MODEL_MAX_CALLS_PER_DAY`), full usage
  ledger (`ModelCall`) with token/cost estimates, labeled template fallback.
- Capability registry (`src/lib/capabilities/`): Postiz, managed model,
  web-research (honest `unavailable`), and a Fastlane adapter implemented
  against Fastlane's documented API (creative/scheduling/post analytics;
  brand analysis does not exist in their API) — marked `unverified` until
  exercised with `FASTLANE_API_KEY`.
- Natural-language goal creation with deterministic heuristic parsing
  (`nl-goal.ts`) validated against model-based extraction; no invented
  numbers or dates.
- API: goals CRUD, plan approve/reject, advance, task retry/cancel/approve
  gate, profile facts with provenance corrections, usage summary; worker tick
  now advances workflows too.
- UI: Goals list + NL creation, goal execution cockpit (plan with assumptions
  and missing info, approve/reject, live task state, execution records,
  evidence-backed recommendations), Business Context page with provenance
  badges and corrections, dashboard reworked to be execution-first, nav adds
  Goals and Context.
- Fixed a latent publish bug: `isExportableContent` now accepts the
  publisher's transient `publishing` state (recorded approval still required).
- Tests: 44 → 116 (state machines, graph, failure recovery, verification, NL
  parsing, quotas, capabilities honesty, recommendation evidence, permissions).
- Verified end to end against a running server: NL goal → plan → approval →
  research/strategy/campaign → content draft → human approval → honest
  blocked publish → honest zero measurement → "not enough data" evaluation →
  evidence-backed low-confidence recommendation. Full narrative in
  `docs/AGENTIC_RUNTIME.md`.

## 2026-10-28 — Landing redesigns

- White banyan redesign (`e34c5c6`): animated hero tree (SVG banyan grows
  trunk → canopy → aerial roots → channel chips), bento runtime grid,
  philosophy section, reduced-motion safe, scoped to marketing surfaces.
- Modern redesign (`38acdac`): Inter via next/font, gradient hero + glass
  cards, geometric banyan with travelling agent dots (CSS offset-path),
  channel marquee, 9-cell bento, timeline how-it-works; fixed nested-<p>
  hydration and tree rendering defects found via browser screenshots.
  Desktop + mobile browser-verified; 120/120 tests, build green.

## 2026-10-28 — Launch mission (audit → fixes → acceptance)

- Phase A audit (`2a9accb`): evidence-based findings frozen into
  docs/LAUNCH_AUDIT.md + docs/LAUNCH_BACKLOG.md (P0/P1/P2/P3).
- SEC-2/SEC-4/ERR-1 (`27d7a45`): production WORKER_SECRET fail-fast (also
  rejects the dev default), session secret via validated env, root
  not-found + global-error.
- SEC-1 (`e5debfa`): src/lib/net/safe-fetch.ts — SSRF choke point
  (protocol/DNS private-IP/metadata/redirect/size guards) wired into the
  Postiz adapter; live-verified metadata + loopback blocked, no body echo.
- SEC-3 (`af2d6b8`): readJson 512 KB body cap across 25 mutating routes;
  live 413/400 verified.
- DEP-1 (`a5c2174`, `e6baf60`): prisma-chain audit fix + vitest 3→5
  (criticals cleared, advisories 10→5); NEXT_PHASE build exemption for the
  runtime env guard (build caught it on secret-less machines).
- OPS-1 (`d5b420f`): Dockerfile (multi-stage, migrate-on-start) +
  .dockerignore. ci.yml written locally — push requires a workflow-scoped
  token.
- E2E-1 (`a9a82cb`): scripts/e2e-acceptance.sh — 42/42 checks PASS live
  (signup → onboarding → goal → plan gate → agents → content review →
  honest blocked publish → manual publication → experiment → results →
  recommendation → persistence → isolation 404s → 413/400/SSRF/logout).
- Deliverables D+E (`aa7166a`): docs/RELEASE_RUNBOOK.md + docs/LAUNCH.md;
  backlog verification log updated.
- Final sweep: typecheck clean, 173/173 tests, production build green.

## 2026-10-28 — Documentation set completed

- New: docs/ARCHITECTURE.md (layers, request lifecycle, agent runtime,
  provider boundaries, extension points, known limits), docs/DATA_MODEL.md
  (23 entities, relationships, all state machines, schema conventions),
  docs/API.md (every endpoint: method, auth, role, rate limit, body),
  docs/TESTING.md (unit suite map, E2E run, quality gates), docs/SECURITY.md
  (threat model, verified controls, known gaps, reporting),
  CHANGELOG.md (release history from the git log), CONTRIBUTING.md
  (setup, workflow, quality gates, engineering rules, docs map).
- Updated: README.md (test counts 116→173, testing section, full document
  index), progress.md (milestone evidence, current next-up, launch
  readiness + documentation sections), this worklog.
- Verified before commit: typecheck clean, 173/173 tests.

## 2026-10-28 — SocialFlow.ai distribution integration (boundary + manual handoff)

- Verification (directive-mandated, evidence recorded in
  docs/SOCIALFLOW_INTEGRATION.md §1): socialflow.ai is a PARKED DOMAIN for
  sale; no developer portal, API docs, auth model, endpoints, media spec,
  platform coverage, rate limits, or error docs exist for the product (web
  search + direct fetch, Oct 28 2026). No API client was built and nothing
  is simulated — per the directive's scope-control rule.
- Implemented instead:
  - src/lib/publishing/socialflow.ts — SOCIALFLOW_REQUIRED_CAPABILITIES
    contract + buildSocialFlowHandoff/socialflowHandoffToText (pure,
    channel-formatted, video-script extras, execution checklist ending in
    recording the live URL).
  - GET /api/content/[id]/handoff — workspace-scoped, read-only handoff
    package ({handoff, text, approved, itemStatus}); cross-tenant 404.
  - Editor UI: "SocialFlow.ai handoff (manual execution)" — copies the
    package, states the approval requirement honestly; feeds the existing
    manual-publication recording (mode: "manual").
  - Capability registry: socialflow entry reports "unavailable" with the
    evidence; /app/publishing connector card updated ("manual handoff only").
  - Connections API still only accepts adapter "postiz" — nothing storable
    until an adapter exists.
- Status mapping, authorization, idempotency/no-blind-retry guarantees, and
  the activation checklist (connector-only future change) documented in
  docs/SOCIALFLOW_INTEGRATION.md; README, AGENTIC_RUNTIME.md, API.md,
  CHANGELOG, progress.md updated.
- Tests: +8 (handoff package, video extras, defensive parsing, capability
  contract, registry honesty) → 181/181 pass; typecheck clean; production
  build green.

## 2026-10-28 — Distribution OS vision applied to main app + landing

Sources: three founder-provided reference screenshots ("Distribution OS" growth
workspace dashboard, marketing site, agentic growth-strategy page). The vision's
information architecture was applied; the visual identity stays White Banyan
(forest/fig, rooted cards, serif headers). Honesty rules unchanged: every number
rendered is recorded data; the landing mockup is labeled illustrative.

- Landing (`src/app/page.tsx`): split hero per the vision — "Turn your product
  into a distribution system." + DISTRIBUTION WORKSPACE pill + product-URL form
  ("Build my plan →") + workspace mockup (pipeline, audience card, top
  recommendation with projected lift, channels to test — Banyan's real channels,
  honesty badge). How-it-works re-titled "From product URL to your next growth
  experiment." with the vision's 4 connected steps; old preview section retired
  (superseded by the hero mockup); nav adds Channels; CTAs say "Build my plan".
- Real wiring: hero URL → `/signup?next=/onboarding?url=…` → onboarding website
  field prefilled (BuildPlanForm.tsx; onboarding/page.tsx searchParams).
- Dashboard (`src/app/app/page.tsx`) rebuilt as the Growth workspace: goal card
  with big progress + task count; "This week's growth focus" numbered list built
  from real gates/blockers/running tasks + top recommendation; Active-experiment
  card (running · day N, hypothesis, variable, honest mid-run note); Customer
  journey funnel (visit/signup/onboarding_complete with true 14-day deltas vs
  previous window + daily sparkline — new `Sparkline.tsx`, true zeros kept);
  Publishing panel (connections + scheduled/published with real statuses);
  "Recommended next test" evidence banner (fig gradient, evidence checklist,
  limits) + remaining-recs pointer to strategy.
- New Growth strategy page (`src/app/app/strategy/`): goal & constraints chips,
  agent synthesis (plan summary + real counts + confidence), recommended growth
  bets (evidence list, disconfirmers, Create experiment), risks & assumptions
  with Validate actions, strategy-agent rail (planner/strategist/analyst tasks),
  explainability callout, opportunity→hypothesis→experiment flow. Nav: Strategy
  added to Plan group (Compass).
- Bets/risks "Create experiment"/"Validate" prefills the experiments form via
  `?title=` (experiments page + ExperimentManager prefillTitle).
- Verified: typecheck clean; 181/181 unit tests; production build green; E2E
  acceptance 42/42 against the dev server; browser-checked landing + dashboard
  (cold, goal, rich data) + strategy at 1440/390px; fixed a mobile flex-shrink
  defect on the goal card found during verification.
- scripts/seed-visual-check.js: idempotent visual-check seed (backdated
  first-party events, tracked link, scheduled/manual publications) used to
  exercise the data-rich dashboard states; dev database only, gitignored.

## 2026-10-28 — Vision gaps closed: agent team, activity feed, Connections page

Second pass over the three reference screenshots, this time auditing for what
was still missing rather than re-doing what shipped in the previous commit.
Gap analysis found four gaps; all closed.

- New **Connections page** (`src/app/app/connections/`, nav group "System"):
  Growth loop setup (N-of-5 real slots: product profile, context & audience,
  publishing, link tracking, experiment loop — each slot's status is a recorded
  state with a per-slot fix CTA, manual recording called out as the honest
  publishing fallback); Data flow pipeline (approved asset → published →
  tracked visit → attributed signup → activation → experiment learning) with
  real 14-day counts and flowing/stalled/not_started health where "stalled"
  means upstream activity but zero local events; Your connections list
  (status/adapter/last-checked/last-error) + Data quality panel (connection
  errors, configured-but-unverified, signups missing campaign source, blocked
  agent tasks, recent publication failures — recorded issues only); Access &
  data use trust section (AES-256-GCM credentials, minimal permissions, user
  control, workspace boundaries, server-side approval gates).
- Dashboard: **Agent team panel** — six real agent roles (planner, researcher,
  strategist, creator, publisher, analyst) with live status derived from the
  AgentTask audit trail (working / awaiting your review / blocked / queued /
  idle / no runs yet), latest action verbatim, relative time, deep link to the
  goal; **Recent activity feed** — the ActivityEvent table finally rendered
  (actor You/System/Agent, timeAgo, evidence links resolved from recorded meta
  keys contentItemId/experimentId/campaignId/goalId/publicationId/connectionId/
  taskId/planId/factId); **Attribution coverage** — share of 14-day signups
  traceable to a tracked source, with the not-enough-data state instead of a
  fabricated percentage and an unattributed-signups hint linking to the
  Connections page.
- New shared lib `src/lib/growth-loop.ts` (pure, unit-tested): computeLoopSetup,
  computeDataFlow, attributionCoverage, resolveActivityEvidence, timeAgo,
  computeAgentTeam + AGENT_META. 19 new tests (200 total).
- Nav: "System" group with Connections (matches the reference IA where
  connections is system-level).
- Verified: typecheck clean; 200/200 unit tests; production build green; E2E
  acceptance 42/42; browser-checked dashboard + Connections + landing at
  1440/390px including the data-rich seeded workspace (loop 3/5 connected,
  stalled learning step detected correctly, agent roles with awaiting/queued
  statuses, activity evidence links).

## 2026-10-29 — Vascular hero: the tree you can watch thinking

**`feat(landing): the Living Vascular Tree — a hero where information is
always moving`** — the hero rebuilt around a living banyan whose vascular
system is visible, per the GOD-TIER design brief. The tree remains a tree:
bark, tissue, foliage, aerial roots — what is new is the transport system
inside it, and the fact that it never stops moving.

- **`src/components/landing/vascularGeometry.ts`** — a seeded, deterministic
  procedural banyan as a transport graph: trunk corridor, three tiers of
  branches (lower reach wide, crown arches), secondary forks and twigs
  (endpoints), underground roots + rootlets (the intake interface), and
  aerial roots dropped to the ground line ("new ground"). Every edge carries
  arc-length tables, width taper, and parent/child topology. Unit-tested
  invariants in `tests/vascular-network.test.ts`: determinism, exact child
  anchors on parents, monotone arc tables, outward taper, frame bounds, and
  the full banyan inventory (16 tests).
- **`src/components/landing/VascularTree.tsx`** — zero-dependency Canvas 2D
  engine. Static layer (bark with rim light, translucent tissue, vascular
  channels, foliage, atmosphere, soil) pre-rendered once per size; per frame
  only the moving elements draw (≤ ~140 sprites, no per-frame React state).
  Phases run concurrently and continuously: root intake → trunk transport
  (slow light bands beneath the bark) → branch propagation → endpoint
  activation (heat + expanding ring) → return flows. Outbound particles are
  solid green; return flows are hollow fig-gold rings — measured results
  travel valid connected paths back to the trunk and down into the roots.
  Lifecycle: pauses off-viewport (IntersectionObserver) and on hidden tabs,
  ResizeObserver + rAF-debounced resize, DPR capped at 2, density adapts to
  viewport size / hardwareConcurrency / deviceMemory, per-edge occupancy
  caps keep the canopy from ever glowing everywhere at once, and
  `prefers-reduced-motion` renders a stable static composition with the
  flows frozen as light.
- **Hero restructure** (`src/app/page.tsx` + `globals.css`): dark botanical
  night stage (`.hero-night`) — left narrative (Intelligence in motion
  badge, line-rise headline with dark-stage shimmer, "Build your network" →
  /signup, "Explore how it works" → #how-it-works, integrity trust row),
  right the vascular tree with a two-flow legend and an explicit
  "Illustrative visualization … not live data" caption. The Surfaces marquee
  restyled as the ground under the tree at night. The LivingTree and its
  chain legend moved into "How it works" (S2) — the five-phase loop is the
  explanation; the vascular tree is the feeling. S3's "tree above" copy
  still holds.
- Verified: typecheck clean; **291/291 tests** (275 existing + 16 geometry);
  production build green; browser-verified at 1440×900 and 390×844 (hero,
  marquee band, S2 tree) with no console errors; canvas exposes
  `role="img"` + descriptive aria-label. Composition is stable across
  reloads (seed 8).

## 2026-10-29 — Command center chat: the conversation at the center

The `/app` dashboard (the command center) now opens with a real, persisted
conversation with the Banyan agent — not a simulated one. The project rule
"no simulated chat" is enforced structurally: every reply is grounded in
workspace records at send time, and every assistant message carries the label
of what generated it.

- **Grounding** (`src/lib/agents/chat.ts`, pure + unit-tested):
  `buildWorkspaceBrief` assembles a records-only brief (product profile, goal
  in motion with progress, approval-gate queue, agent task states, publishing
  connections with the publish-vs-copy-ready distinction, 14-day first-party
  funnel numbers with true zeros). `chatSystemPrompt` encodes the philosophy
  as rules — never estimate or invent numbers, propose-don't-publish, name the
  unmeasured, end with one concrete next action on a named surface.
  `fallbackChatReply` builds an honest chat-shaped template reply (records +
  pointers, explicitly "not generated copy") for deployments without live
  model credentials. `flattenChatPayload` bounds the model window to the last
  12 turns.
- **Persistence** (`ChatMessage` model + migration
  `20261029100000_command_chat`): one thread per workspace; assistant rows
  store `modelLabel`, `isFallback`, `latencyMs` so the UI can always show what
  generated a reply.
- **API** (`/api/chat` GET/POST/DELETE): same-origin + `guardRate` (15/min
  send, 3/min clear) + role gates (viewer read-only), zod-validated 1..2000
  char messages, the user message persisted before the model call so the
  transcript stays truthful, replies routed through the model router
  (`purpose: "chat"`, counted against the per-workspace daily live-call
  quota, ledger row per call).
- **UI** (`src/components/CommandChat.tsx`): placed as the first section of
  the dashboard — the conversation literally at the center, above the goal
  trunk. Suggestion chips when empty, optimistic user bubble with
  server-reconciliation, `role="log"` + `aria-live="polite"`, Enter sends /
  Shift+Enter newlines, 2000-char cap, and the honesty label rendered under
  every assistant reply (fallback replies say "not generated copy").
- **Provider boundary extension** (`src/lib/ai/provider.ts` +
  `src/lib/env.ts`): `OPENAI_EXTRA_HEADERS` (JSON object) merges optional
  headers into OpenAI-compatible requests — managed gateways that require
  routing/auth headers beyond the bearer token (e.g. `{"X-Z-AI-From":"Z",
  "X-Token":"…"}`) now work through the existing provider with zero vendor
  coupling. Invalid JSON is ignored (forgiving, falls back by design).
- **Sandbox preview runtime** (not committed): no postgres exists in this
  environment, so the preview runs on SQLite via a derived schema copy
  (`provider = "sqlite"`, must live inside the package root for `prisma
  generate` to target the right client) + `db push`; the committed schema and
  migrations stay PostgreSQL-canonical. The managed model gateway is wired
  through `AI_PROVIDER=openai` + `OPENAI_EXTRA_HEADERS` in `.env`.
- Verified: typecheck clean; **313/313 tests** (291 prior + 22 chat tests);
  production build green; live end-to-end via curl and browser — login →
  dashboard → suggestion chip → grounded reply labeled `Live model: glm-4.6`
  (~1.5s), multi-turn context honored (true zeros echoed back), history
  persisted, ledger rows recorded (`promptTokens`/`completionTokens`/
  `latencyMs`), DELETE clears the thread.

## 2026-10-30 — Learning memory: the loop compounds

The loop recorded conclusions and then forgot them: `handleEvaluate` wrote an
`Experiment`, but the next plan, strategy and content draft read only
`ProfileFact` rows, so a founder's hard-won experiment result never influenced
the next campaign. The product claimed continuous improvement; the code did
one-shot learning. This closes that gap without duplicating the learning into
a second table.

- **`src/lib/learning-memory.ts` (new, pure)** — the memory rules. An
  experiment is reusable only when it is `complete` **and** has a recorded
  interpretation; a completed experiment without one is a data point, not
  learning. Newest decision first (id tie-break), bounded to six, prompt lines
  bounded and cut at word boundaries. Missing limits/next actions are named as
  missing; nothing upgrades an inconclusive result into proof.
- **Prompts read the Experiment table at call time** (`loadBusinessContext` in
  `src/lib/agents/handlers/common.ts`). `contextBlock` now renders a
  "Prior learning from concluded experiments" section labelled as recorded
  conclusions, not proof. Plan draft, research, strategy and (via the new
  optional `learning` field in `generateContent`) channel drafts all receive
  it; the manual `/api/content/[id]/generate` route does too.
- **Chat grounding** — `ChatBriefInput.recentLearnings` is built from the same
  helper. The command center can now answer "what did we learn from the last
  experiment?" from records, and the labelled template fallback surfaces the
  latest conclusion when no model is available.
- **Visible memory** — `/app/context` gained a "Learning memory" card: each
  reusable conclusion with its variable, metric, interpretation, limits and
  next action, plus an honest empty state and the rule that a conclusionless
  experiment is not memory. No new table or migration: correcting an
  experiment changes what the next plan reads.
- **Tests** — `tests/learning-memory.test.ts` (16): qualification, ordering,
  ties, bounds, word-safe truncation, honest absences, UI shape, and the
  agent-context injection/omission. Chat fixtures extended for the new brief
  field (2 new chat assertions). **331/331 tests**, typecheck clean.
- **Verified live** — created an experiment, drafted conclusions from recorded
  data (honest "not enough evidence", 0 clicks), saw it appear in the context
  memory card, and asked the command chat: the reply quoted the concluded
  experiment and its limits. Production build green.
- Known limitation, stated rather than hidden: memory is **per workspace** and
  reflects the recorded interpretation, not statistical significance. An
  experiment marked complete without conclusions stays out until someone
  records what it meant.

## 2026-10-30 — The platform gets its own room: Banyan Studio

The marketing site was finished; the signed-in product still read as a generic
admin with a brand paint job. This pass rebuilt the interior as a working
studio — not a restyle of one screen. No API, schema, workflow or copy-honesty
rule changed.

### Theme — "Banyan Studio" (`src/app/globals.css`)

- **Warm bone paper** `#f7f4ec` replaces the murky lichen canvas; **canopy ink**
  `#0e2a21` is now the gradient rail rather than a flat block; **fig gold** is
  reserved for what needs a human; leaf green for measured progress. Inter runs
  the interface, the existing Charter/Georgia serif now carries page titles and
  measured figures. Tabular numbers wherever figures are compared.
- Surfaces became whole rounded sheets: 16px cards with layered, green-tinted
  shadows; 10px controls; pills for recorded state. The old "left root rule"
  accent is retired inside the app (scoped CSS, so the landing keeps it).
- `src/components/ui.tsx` rebuilt — Button, LinkButton, Input, Textarea, Select,
  Field, Card, Badge, EmptyState, PageHeader, SectionHeader, TabBar. Every one of
  the ~50 app routes inherits the new language through these primitives.

### Shell (`AppShell.tsx`, `app-nav.ts`, `CommandPalette.tsx`)

- **264px canopy rail**: brand, workspace + goal card, five collapsible groups
  (Plan · Context · Distribute · Measure · System), active route as an ivory
  pill, approvals count, pinned user footer. The navigation model now lives in
  `app-nav.ts`, shared by rail, drawer and palette — a route cannot exist in one
  and be missing from another.
- **56px contextual top bar**: breadcrumb, live "N waiting on you" pill,
  quick-jump. The onboarding prompt is a slim strip, still optional and
  non-blocking; the app remains fully usable without setup.
- **Command palette** (⌘K / Ctrl-K): all 22 destinations + six quick actions,
  scored search, arrow/Enter/Escape handling, ARIA combobox/listbox with
  `aria-activedescendant`, focus restoration and scroll lock.
- **Mobile**: overlay drawer with backdrop, Escape, focus moved to the close
  control and restored on exit, body scroll lock.

### Dashboard

- The goal moved into a canopy hero with a 46px progress figure and the real
  task counts; four live signal tiles (waiting on you, tasks in motion, tracked
  visits, signups) carry honest 14-day deltas with no invented baseline. Chat
  sits below state, not above it. Focus, experiment, journey, publishing, agent
  team, activity and recommendation panels keep their existing data and
  semantics; only hierarchy and presentation changed.
- Loading skeleton, auth split-screen and the optional onboarding wizard were
  brought onto the same system (including a stepped progress track and larger
  page titles).

### Verification

- `npm run typecheck` clean; **331/331 unit tests**; `npx next build` green;
  **E2E acceptance 42/42** on the live dev server; the seeded `/app` renders
  HTTP 200 with the new command-center markers.
- Environment caveat, recorded rather than hidden: `npm run build`'s
  `prisma generate` step hit Windows `EPERM` because the dev server held the
  SQLite query engine. The Next production build was verified directly, then
  the SQLite client was regenerated after stopping the server. CI (no dev
  server) is unaffected.

## 2026-10-30 — The complete cycle becomes the unit of proof

The strategy work made one recommendation concrete: do not ship a product that
returns a 20-page report about distribution. Ship one complete cycle. This pass
built the smallest honest version of that cycle over the existing goal runtime.

### Intake (`/app/cycles/new`)

- **One public page, one guarded read.** `POST /api/product/intake` normalizes a
  bare domain, calls the existing SSRF-safe fetcher (protocol allow-list, DNS
  check on every hop, bounded redirects, 750 KB cap, 12 s timeout), and reads
  only title/Open Graph/meta/h1. It returns the observed fields plus a
  `observedFields` list; it never invents a problem, audience or positioning.
- **The founder owns the snapshot.** `/app/cycles/new` labels each observed
  field, removes the label the moment it is edited, and requires the problem,
  value proposition and audience before a cycle can start. `POST
  /api/product/snapshot` stores the reviewed profile and `ProfileFact` rows as
  `user_provided` with the source URL recorded.
- **The cycle settings are explicit.** The same form chooses objective, metric,
  target, window and channels. `POST /api/goals` now accepts those fields and
  they win over model extraction; the selected channels are stored as a
  `channels:` constraint.

### The cockpit (`/app/cycles/[goalId]`)

- Seven stage cards (intake → strategy → three assets → approval → publishing →
  measurement → next move), the plan with assumptions/missing information/risks,
  the three drafts with per-item status, the approval gate, provider-confirmed
  publications, the manual video handoff, first-party clicks/signups, blocked
  work with retry, and the next recommendation. Every count comes from a
  persisted row; every zero is labelled as a true zero or as absent measurement.
- Navigation gains **Cycles** in the Plan group and a **Start a complete cycle**
  quick action; the dashboard's primary CTA and the goal cockpit link into the
  cycle view.

### Publishing boundary

- `handlePublish` now partitions approved content into live channels and the
  manual video channel. Short-form video is never passed to a provider, never
  counted as a publish attempt, and appears in the task output as
  `manualHandoff`. A cycle with only approved video is blocked with an explicit
  handoff instruction rather than marked published.

### Video generation repair

- The no-credentials template provider returns prose. The video path required
  JSON, so every short-form task exhausted its retries and blocked the approval
  gate. `normalizeVideoExtras` now uses valid JSON directly, structures prose
  into a reviewable script, salvages a `script` field from incomplete JSON, or
  builds a labeled context-grounded skeleton. A malformed response can no longer
  take the cycle down.

### Context-grounded text fallback

- Without a model key, X and LinkedIn drafts were generic template skeletons. They
  are now built from the profile, campaign key message, recorded evidence and CTA,
  clipped to the channel's limit (280 for a single X post, 3,000 for LinkedIn,
  numbered posts for a thread), and still labelled `isFallback` in
  `generationMeta` so they can never pass as model output.

### Verification

- `npm run typecheck` clean; **354/354 unit tests**; `npx next build` green
  (all new routes compiled).
- Live end-to-end in a throwaway workspace: intake returned `Example Domain`
  with only the name observed; snapshot saved; goal stored `signups`, target 5,
  14-day deadline and all three channels; plan approved; all three drafts
  completed; gate waited; approval closed it; publish attempted only LinkedIn
  and X, recorded both blocked for lack of a connection, and kept the video in
  `manualHandoff` (no publication row). The cycle page rendered `3 of 3
  drafted`, `Publishing is blocked`, `Manual handoff: short-form video`, and
  `No next move has been proposed`. Test workspace and user deleted afterwards.
- Known limitation: the context-built fallback is grounded and usable, but it is
  still a deterministic skeleton; a live model produces stronger voice. Real
  publishing still needs a verified Postiz connection.

---

## 2026-11-04 — Model governance before R2 (ADR-007)

**Starting point.** A review of the vision/philosophy against the OpenCode brain and
model architecture found the ADR-006 design well-aligned but three governance seams
undefined — each would quietly break a documented promise once real agent runs exist.
Drafted as [ADR-007](docs/ARCHITECTURE_DECISIONS.md) and implemented in the
config/pure layer, so R2 consumes tested modules instead of inventing governance
mid-build. No behaviour change for the direct path.

### One run = one quota unit = one ledger row

`MODEL_MAX_CALLS_PER_DAY` counted single-shot calls only, while one agentic run is a
tree of model calls. Now a run is gated by the same per-workspace daily quota,
checked *before* the session starts (`checkRunQuota`), and on completion recorded as
a single live `ModelCall` row with the session tree's aggregate usage
(`recordAgentRun`, `src/lib/model/router.ts`). Because runs land in the same ledger,
the existing count covers them — no second counter. The pure math
(`evaluateRunQuota`, `priceRunUsage`, `RUN_QUOTA_UNITS`) lives in
`src/lib/model/agent-run.ts`; the router's private count became the exported
`countLiveModelActionsToday`, one definition for both paths.

### Honest run pricing

A run spans several tier models, some unpriced. `priceRunUsage` sums known prices
only, and a non-zero `estCostMicros` is always a true total: when any model in the
run lacks a price, the row records tokens with cost 0 and a structured warning
(`agent_run_cost_incomplete`) names the unpriced models. A partial sum is never
presented as a total. `modelPriceKnown()` exported from `src/lib/model/quota.ts`.

### Tiers validate at the boundary

`AGENT_RUNTIME` (`direct` | `opencode`, default `direct`) and
`AGENT_MODEL_STRONG/FAST/CRITIC` joined the zod env schema (philosophy #7): a
non-empty value must look like `provider/model`, and a missing strong model fails
startup only when `AGENT_RUNTIME=opencode` — builds and direct deployments stay
green. Documented in `.env.example`. In production, `modelTiers` now **refuses** a
critic that names the writers' model (it was a warning only); development keeps the
warning. `resolveRuntimeSelection()` (`src/lib/agents/runtime/select.ts`) encodes
ADR-006's fallback rule: until R2 builds the embedded runtime, `opencode` resolves
to `direct` with a labelled reason — never silently, never a crash.

### Disambiguation

The dev-only "OpenCode brain" (`scripts/opencode-brain.mjs`,
`OpenCodeSessionProvider`) now states in both places that it is a V1 text-in/text-out
gateway, **not** the ADR-006 runtime, and retires when R2 ships.

### Verification

- `npm run typecheck` clean; **848/848 unit tests** (74 files), including 23 new:
  `tests/agent-run-ledger.test.ts` (pricing + run-quota math),
  `tests/runtime-select.test.ts` (every selection branch), `tests/env.test.ts`
  (7 new tier-validation cases), `tests/agent-runtime-roster.test.ts` (production
  critic rule).
- Docs kept in step: ADR-007, `AGENT_ORCHESTRATION.md` §5/§8/roadmap,
  `AGENTIC_RUNTIME.md` (run metering bullet), `CHANGELOG.md`.
- Known limitation: `recordAgentRun`/`checkRunQuota` have no caller yet — they are
  R2's contract, unit-tested at the pure layer; the DB wrappers follow the router's
  existing "the ledger must never break the workflow" pattern.

---

## 2026-11-06 — Fixes from the architecture review

**Starting point.** A review of the OpenCode brain found bugs on today's single-call path and
promises in ADR-007 that nothing enforced.

### The live path

- **Retries.** `routeComplete` caught every provider error and moved straight to the template,
  so the retry in `completeValidated` never ran for routed calls. The router now retries a
  transient failure once, unless the first try was already slow (30 s), so a request is not held
  for two full timeouts. Every try is a ledger row.
- **Quota.** The count ignored `ok`, so failed calls used up the allowance.
- **Status.** With `AI_PROVIDER=opencode` and a key set, selection served templates while
  `describeLiveModel` reported a live model. Both now share one rule.

### Tasks

`executeTask` held a fixed 5-minute lease and finished with an unconditional update. A handler
slower than the lease was requeued and could run twice, and a late result overwrote a founder's
cancel. It now renews the lease while the handler runs, and every outcome applies only if
`status = running` and `attempts` still match. Otherwise the `TaskRun` is marked `superseded`.
No handler changes its own task's status, so nothing legitimate is fenced off.

### Governance

`modelTiers` compared whole model names, so `anthropic/haiku` against `anthropic/opus` passed, and
an empty critic falling back to the strategist's model passed too. It now compares families, against
both the writers and the strategist, and refuses hosted OpenCode in production. `env.ts` calls it at
boot; before this, nothing did, so ADR-007's "fails at boot" was not true.

For `OPENAI_BASE_URL` on opencode.ai in production, Banyan degrades to the labeled template instead of
refusing to boot, because crashing a whole deployment over the model route is worse than a labeled
template, and the label says why.

### Verification

- `npm run typecheck` clean. New: `tests/model-router.test.ts` (the router had none),
  `tests/provider-selection.test.ts`, `tests/orchestrator-fencing.test.ts`.
- Not run: nothing here has run against a real database or a real model. The fencing tests use a
  mock that applies the where clause; the router tests mock the ledger.

### Still open

- Agent runs (R2) have not started. A separate platform (`central-brain-agent-platform`) addresses
  the design's other blockers, and adopting it would supersede ADR-006. That decision is open.
- The session provider is still here, pending the decision on whether to keep it as a backup.

---

## 2026-11-08 — Hardening the agent runtime surface (post-R4 review)

**Starting point.** A review of `1da8e0f..HEAD` (R2 research through the embedded runtime, R3
writer + critic, R4 asks and budgets, then the onboarding 360 and trend radar) found two
should-fixes and four nits. All six are now fixed.

### The two should-fixes

- **One draft per agent task at the database.** `proposeDraft` relied on find-then-create keyed
  on `sourceRef = 'task:<id>'`, while every other side-effect path in the repo is unique-key
  guarded in Postgres (ADR-002). A partial unique index on `(workspaceId, sourceRef)` for task
  refs (migration `20261108150000`) makes it a guarantee: the writer tool, the handler's fallback
  create and the content PATCH route now adopt or refuse a duplicate on P2002, so a replayed
  tool call (OpenCode recovery is at-least-once) or a concurrent create changes nothing. The
  migration dedupes existing rows in place rather than deleting history.
- **Session pointers back in the logs.** The log redactor masks any key matching /session/i, so
  fallback and incident logs carried `"sessionRef":"[redacted]"` — the field an operator needs
  to debug a stopped run. The agent logs now say `runRef`.

### The four nits

- **Partial cost posing as a total.** `costUsd` fell out as the sum of the messages that did
  report a cost, and `agent-task` handed that to the ledger as a reported total. The runtime now
  tracks `costComplete` (every assistant step priced, no truncation) and only then is the
  reported sum led; otherwise the price table prices the run and warns about unpriced models, as
  ADR-007 wants.
- **Usage truncated at 200 messages.** The runtime's price read took one ascending
  `message.list` call; it now pages on the list API's cursor (bounded at 50 pages, which the
  roster's hard step limits make unreachable; the cap only stops a pathological session), with
  the liveness reads still one bounded call each.
- **YouTube key in the query string.** The trend radar's YouTube reads send `x-goog-api-key` in
  a header now; `SECRET_VALUE` redaction would not have caught `key=...` in a logged URL.
- **The writer-critic family billed member by member.** `checkRunQuota` gated one unit, so a
  workspace with one slot left could start the writer and let the critic charge one past the
  daily cap. `checkRunQuota(workspaceId, units)` and `evaluateRunQuota(state, units)` now gate a
  whole family (drafting asks for 2) before the first member runs; `quota.remaining < 1` is gone.

### Docs

CHANGELOG (Fixed), worklog (this entry), `AGENT_ORCHESTRATION.md` §5/§6 (family reservation,
paged history, the draft uniqueness guarantee) and ADR-007 decision 3 (the reported-total rule
in its session-tree shape).

### Verification

- `npm run typecheck` clean; **1022/1022 tests pass (92 files)**, 4 new cases pinning the
  honest total, cursor pagination, the two-unit family reservation and the key-in-header rule.
- Not run against a real database: the migration's dedupe UPDATE and index apply on deploy; the
  P2002 adoption paths are covered by the in-memory Prisma stand-ins only.

---

## 2026-11-08 — R6 first slice: the founder's chat as an OpenCode session

The command center chat was a grounded single call with a template fallback. When the OpenCode
runtime is selected and this process can run it (Node 24), each turn is now one `commander`
agent run:

- One session per workspace chat (`chat-<workspaceId>`), kept across turns — the agent does not
  re-read what it already read, and the runtime's prompt dedupe keeps a retried turn from asking
  the work twice (conformance V07).
- The roster grew a `commander` primary agent on the strong tier, allowed the registered read
  tools only (context, channel rules; `banyan_results` when its tool lands). No ask tool: the
  founder is already present.
- Governance per ADR-007: `checkRunQuota` before the turn, one ledger row per turn via
  `runAgentTask`; an incident for a turn that stopped early, so a chat outage is visible where
  the other agent incidents are.
- Degradation: a quota-refused, stopped or failed turn serves the records-based template reply
  with the reason in the label — never a second paid call after a stopped run. Direct deployments
  and processes that cannot run the SDK (Node < 24) keep today's single grounded call.

### What is deliberately not in this slice

Propose tools for chat turns (whose proposals are not task-bound, so a schema change would come
first) are the next R6 increment. Not yet run against a real model on Node 24.

### Verification

- `npm run typecheck` clean; **1027/1027 tests pass (93 files)**, including 5 in the new
  `tests/opencode-chat.test.ts`. Typecheck covers the new roster entry and the route branch.

---

## 2026-11-28 — `banyan_results`: the read tool the roster already promised

The R6 note closed with "`banyan_results` are next", and the roster already allowed it for the
commander, planner, strategist, critic and analyst. But no implementation existed and the host
registered no tool of that name: an allowed tool the model could never see, and one clean gap
between the design document and the runtime.

### What the tool reads

- **First-party funnel**: tracked visits, signups recorded from tracked traffic or a recorded
  source, and onboarding completions — one `count` each, workspace-scoped.
- **Publications**: status counts grouped by status and manual flag, so a provider confirmation is
  never conflated with a live URL a founder pasted in; the five most recent confirmed posts with
  their channel, title, URL (or an explicit "no live URL recorded") and date.
- **Tracked links**: link count, total clicks, last click, and the five busiest links with targets.
- **Experiments**: the five most recent, quoting a recorded conclusion, limits and next action. A
  `complete` experiment without a recorded interpretation is labelled unresolved, not summarized —
  the same rule learning memory uses.
- **Campaign metrics**: the five most recent readings, labelled `entered by hand` or
  `provider-reported`, never blended.

The output opens and closes by saying what it is: stored records only, a 0 is a true zero, and
anything Banyan does not measure is absent rather than estimated.

### Registration and safety

- `readResults` lives with the other tools in `banyan-tools.ts` and, like each of them, re-checks the
  workspace on every call: archived, deleted or paused agents stop it at the next tool call.
- `host.ts` registers `banyan_results` with no input (the workspace is bound by the session
  closure) and returns its text; a refusal is returned to the model as text instead of failing the
  run, matching `banyan_read_context`.
- The prior uncommitted chat route referenced `nodeSupportsOpenCode` without importing it; the
  import is added so the R6 chat slice typechecks.

### Verification

- `npm run typecheck` clean.
- New `tests/opencode-results.test.ts` (6 tests): true zeros and missing-data wording, provider vs
  manual publication counts and URLs, link totals and per-link clicks, recorded vs unresolved
  experiment conclusions, manual vs provider metric labels, and refusal on pause/archive/deletion.
- `npx vitest run tests/opencode-results.test.ts tests/opencode-tools.test.ts tests/opencode-chat.test.ts`
  — 20/20 pass.
- **Validated against real PostgreSQL 16.15** (local Docker, 22 applied migrations) by the guarded
  integration test `tests/results-db.integration.test.ts` (`BANYAN_DB_INTEGRATION=1`): the `publication.groupBy` shape matches an independent raw-SQL
  `group by p.status, p.manual` count row for row; `trackedLink.aggregate` returns `_sum.clicks: 9` and a
  real `_max.lastClickAt`, and on an empty workspace returns `_sum.clicks: null` / `_max.lastClickAt: null`,
  which the tool turns into a printed `0` rather than a crash. The rendered output carries the correct
  provider/manual split, live URLs, unresolved vs concluded experiments, and hand-entered vs
  provider-reported metrics. The test refuses any non-loopback database, creates its own temporary
  organization and deletes it (cascade) afterwards, and skips itself when the flag is absent.
- Not run: the tool against a live model; the stand-in Prisma rows in tests still pin formatting, but the
  query shapes are now proven on generated SQL.

### Still next

Propose tools for chat turns (a chat proposal is not task-bound, so a schema decision comes first),
and a measured run of the commander with `banyan_results` on a real model.

---

## 2026-11-28 — R6 chat proposals: a proposal is a row, and only a person can accept it

The R6 note ended by naming the blocker honestly: chat proposals are not task-bound, so a schema
change comes first. This is that schema change and the tools built on it.

### The decision

Chat turns have no `AgentTask`. Reusing `ContentItem` or `GoalPlan` would put half-made suggestions
in the review queue before anyone asked for them, and every existing propose table keys on a task.
So chat gets its own `ChatProposal` row: kind (`draft` | `recommendation`), status (`open` |
`accepted` | `dismissed`), a validated payload, and a content-hash dedupe key unique per workspace.
It is inert until a person decides. The table is deliberately generic: adding plan or strategy
proposals later needs no migration, only an acceptance path with a goal or strategy decision.

### Tools

- `banyan_propose_post` — channel and format must be valid for this product; the body goes through
  the same formatter, length limit and banned-term checks as a writer task. Checks are stored with
  the proposal and land on the draft on acceptance. A replayed call (OpenCode recovery is
  at-least-once) returns the existing row.
- `banyan_propose_recommendation` — at least one citation line required, confidence low/medium/high,
  and high confidence is refused without a stated limitation. An uncited recommendation is a guess.
- Both are registered for the `commander` in the roster and the host; neither can publish, approve,
  schedule or spend, and the tool catalogue's forbidden-word check still applies.

### Acceptance

`src/lib/chat/proposals.ts` is the only writer that turns a proposal into a canonical record. It
claims the row with a conditional `updateMany` inside a serializable transaction, then creates:

- a `ContentItem` with status `ready_for_review`, `sourceRef: chat:<proposalId>` and its stored flags;
- or a `Recommendation` with status `open`, its evidence JSON and confidence.

A second click returns the first click's record; a dismissed proposal is refused. The API is
`PATCH /api/chat/proposals/:id` with `{ action: "accept" | "dismiss" }`. The command-center panel
shows open proposals under the conversation with Accept/Dismiss, and links to approvals or
opportunities after acceptance. `GET /api/chat` and every POST response now include the open list.

### Stack configuration

`docker-compose.yml` now passes `AGENT_RUNTIME`, `AGENT_MODEL_STRONG/FAST/CRITIC` into the Node 24
image. They are still unset here, so the running stack stays on `direct` and this machine's Node 22
cannot load the OpenCode runtime — by design, with a labelled fallback. The tools are therefore not
exercised by the current local server until the runtime is switched on with model tiers.

### Verification

- `npm run typecheck` clean; `tests/chat-proposals.test.ts` 10/10 (validation, dedupe, evidence,
  idempotent acceptance, dismissal, actor recorded).
- `tests/chat-proposals-db.integration.test.ts` 3/3 on real PostgreSQL 16.15: inert proposal,
  exactly one review-queue draft after acceptance, replay dedupe, dismissed creates nothing,
  recommendation lands open with evidence.
- `tests/results-db.integration.test.ts` 4/4 on the same database (the one-off script it replaces
  was deleted).
- Migration `20261128120000_chat_proposals` applied to the local database.
- Not run: a live model calling the tools, and the UI was not clicked through (build only).

## 2026-11-28 — Central-brain agent platform as a runtime

- **Runtime seam extended:** `AGENT_RUNTIME=platform` joins `direct` and `opencode`. `resolveRuntimeSelection` now takes
  `platformConfigured` (URL + project key + signing secret); when it is missing, selection degrades to `direct` with a
  labelled reason, exactly like the OpenCode Node-24 rule. Env validation requires the three values at boot.
- **`src/lib/agents/runtime/platform/client.ts`:** registers `banyan_read_context`, `banyan_results`,
  `banyan_propose_post`, `banyan_propose_recommendation`, the `banyan-commander` agent (strong tier, max 8 steps) and
  the `banyan-chat` workflow; starts one attended run per chat turn with a per-turn idempotency key; polls to terminal.
  Registration is idempotent and retried after a failure.
- **`POST /api/agent-tools`:** the platform's signed callback (HMAC-SHA256 over `${timestamp}.${rawBody}`,
  `x-cb-signature` / `x-cb-timestamp`, 5-minute window). `tenant` is the workspace id and every call is scoped to it.
  Refusals return as `{ refused }` so the model can correct itself; a bad signature is 401 and runs no tool.
- **Chat:** `chatWithAgent` branches on the selected runtime; the platform path records its tokens in `ModelCall`
  (`provider: "central-brain-platform"`, runtime `platform`) and labels the answer "Central-brain platform commander".
- **Verified live (local platform, real GLM model through the OpenAI-compatible gateway):** run
  `run_85436ba8165947a580bd323cacfcaea3` on workflow `banyan-chat` succeeded, 6,661 input + 507 output tokens,
  $0.00086, with three signed tool callbacks. It created proposal `cmx0wly4s0005ufhw9agmeq4b` (X single, 272 chars);
  accepting it produced content item `cmx0wmbzu000bufhwrrjynf3h` (`ready_for_review`, `sourceRef: chat:<proposal>`,
  actor recorded), and a second accept returned the same item. The project is `usageClass: internal`: the gateway is
  OpenCode-hosted inference, which the platform (correctly) refuses for `customer` work; production needs a direct key.
- **Task agents on the platform (later the same day):** the platform now registers `banyan-planner`, `banyan-researcher`,
  `banyan-writer` and `banyan-critic` with `banyan_channel_rules`, `banyan_record_note`, `banyan_propose_draft` and
  `banyan_flag`, each behind a one-step workflow. `runAgentTask` dispatches planning, research and drafting to it under
  `AGENT_RUNTIME=platform`; the writer and critic stay two runs of one attempt. The task context travels in the run's
  `correlationId`, so a tool call cannot name another task. Registration also now appends the shared read/propose-only
  rules to every agent's instructions.
- **Deferral returns at once:** the poller reads the run's events and, on `step.deferred` or `pool.closed`, cancels the run
  and returns the reason instead of polling until `AGENT_RUN_TIMEOUT_MS`; the mapped result is marked stopped, so the
  handler takes its free template rather than spending against the same exhausted allowance. A real quota-exhausted run
  (`run_73239dc42a35442aabd61c97f3d60038`) had previously deferred for ~26h and only surfaced after the 240s timeout.
- **Tests:** `tests/platform-deferral.test.ts` (immediate reason, cancel, no re-poll, context and idempotency key, normal
  completion), `tests/platform-task-agents.test.ts` (planner, researcher, writer+critic dispatch and labels) and
  `tests/agent-tools-route.test.ts` (signed route: correlation context supplies the task, input cannot override it,
  task-bound tools refuse without a task, bad/stale signature runs nothing, refusals are data). The research result now
  counts the task's stored notes (`countTaskNotes`) instead of the run's proposals, which were always zero on the platform. Full suite
  1075 passed, 7 skipped; `tsc --noEmit` clean. The platform task runs were not exercised against a live model: the
  gateway's weekly allowance was spent, which is exactly the path the deferral test covers.
- **Onboarding, same process with the platform runtime enabled:** signup 201, `current: workspace`, invalid time zone
  400, all required steps 200, `requiredComplete: true`.
- **Docker remains blocked on this machine:** C: was at 0 bytes when the image build ran; Docker's 45.88 GB data disk
  then failed to mount and Docker Desktop looped re-provisioning it. It was stopped before it could reformat the disk,
  so this verification ran with Node 22, the platform's embedded Postgres and `next dev` instead of the stack.
- **Full acceptance run with the platform runtime enabled** (`BASE_URL=http://localhost:3000 bash scripts/e2e-acceptance.sh`):
  **152 passed, 5 failed**. The five are the GitHub OAuth provider block: no `OAUTH_GITHUB_*` credentials are set, the dev
  sign-in page deliberately lists all providers, and `/start` returns `not_configured` instead of the provider redirect.
  Everything else passed: public surface, signup/login/session/401s, onboarding across its stages, goal creation and
  planning, profile analysis, drafts and approvals, publishing honesty, cross-workspace isolation (404s), SSRF/body/JSON
  guards, rate limits and account lifecycle.
- **Platform tool coverage:** a model-driven `banyan_propose_post` run (see above), and a recommendation proposed through
  the same signed platform callback (`banyan_propose_recommendation`, evidence: 14 clicks / 1,200 impressions). Accepting
  it created recommendation `cmx0xadsq00dlufhw41nyd1wv` (open, low confidence, uncertainty recorded) linked at
  `/app/opportunities`. A second model turn could not run: the gateway returned the OpenCode Go weekly usage limit
  (resets in ~26h), the platform deferred the step, and Banyan cancelled the run at its 240s timeout without falling back
  to another paid call.

## 2026-11-29 — Worker survives a starting database; shared rate limits hold their window

Found by reading the running Docker stack: `/api/health` reported `failed: 19` jobs, and every web boot logged
`[ratelimit] Redis unavailable`, even though Redis was healthy.

### `db-readiness` + worker boot gate

- All 19 dead letters were `maintenance.sweep` occurrences. Compose waits for the Postgres healthcheck, but
  `pg_isready` answers while Postgres is still replaying WAL, so the first sweep of each boot ran against
  `FATAL: the database system is starting up` and was discarded. `maintenanceJobOptions` already asked for
  retries; they were not enough.
- New `src/lib/runtime/db-readiness.ts`: `isTransientDbError` (Prisma P1001/P1002/P1017/P2024, libpq
  57P01/57P03/08006, Node ECONNREFUSED/ECONNRESET/ETIMEDOUT, and the recovery messages), `waitForDatabase`
  (backoff, bounded by `WORKER_DB_WAIT_MS`, non-transient errors fail at once) and `withTransientDbRetry`.
- `worker/index.ts` waits for a real `SELECT 1` before creating the BullMQ consumer or registering the sweep
  scheduler, and wraps each sweep in `withTransientDbRetry` so a restart mid-run costs seconds, not the occurrence.

### Rate limiter connection race

- `enableOfflineQueue: false` meant any request in the first moments after boot got `Stream isn't writeable`,
  and the limiter fell back to per-process buckets — precisely the shared-limit guarantee it exists to provide.
- The client is now `lazyConnect`, waits up to 1.5 s for `ready` before the first command, and a transient
  failure marks a 5 s degraded window so an outage does not add latency to every auth request. The ioredis
  `error` listener is explicit (an unhandled `error` event would crash the process).

### Docker build was broken

- `docker compose build` failed: `scripts/eval-drafts.ts` imported `../tests/evals/products`, and
  `.dockerignore` excludes `tests/`. Local `tsc` passed only because the files existed on the host, so the
  image could not be rebuilt at all (the running one is three weeks old).
- Eval fixtures moved to `scripts/evals/` (`products.ts`, `pages.ts`, `score.ts`); the two eval scripts and
  `tests/evals/score.test.ts` now import from there.
- With the build fixed, the rebuilt image then exposed a second runtime defect: `next.config.ts` imports
  `src/lib/security-headers`, but the runtime stage copies only build output, so `next start` exited with
  `MODULE_NOT_FOUND` and the web container never served a request. The single pure module is now copied into
  the runtime stage. Neither defect could have been seen while the image could not be built.

### Evidence rebase in the model

- Replaced the 15% visitor→trial assumption with the measured 5% (published range 3.5–8.5%), so the base
  cohort is 40 paid / $1,960 MRR at $49, not 120 / $5,880. Workbook revision 8 carries the sensitivity block,
  and `MARKET_OPPORTUNITY.md` / `STRATEGY_RED_TEAM.md` are rebased with sources.
- Packaging check: $49/150 credits is not differentiated (SocialBee $49 unlimited AI, Ocoya $29/300 credits,
  Predis $19/1,300 annual, Metricool $20/5 brands), and every competitor sells annual billing at 16–25% off.

**Verified:** `npx tsc --noEmit` clean; 14 tests across `db-readiness`, `ratelimit`, `queue-and-claim` and
`evals/score` pass; `docker compose build` green.
