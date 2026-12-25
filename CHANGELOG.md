# Changelog

All notable changes to Banyan. Dates are 2026 (the build window). Formats
follow [Keep a Changelog](https://keepachangelog.com); commit hashes refer to
`main` on `github.com/kael-tombo/banyan`.

---

## [Unreleased]

### Added
- **`AGENT_RUNTIME=platform`: the central-brain agent platform as a runtime** (2026-11-28): `src/lib/agents/runtime/platform/client.ts`
  registers four tools, the `banyan-commander` agent and the `banyan-chat` workflow on the platform, starts one run per chat turn
  (attended, keyed per turn) and maps the result back. The platform calls Banyan's records and proposal tools through the
  signed `POST /api/agent-tools` endpoint (HMAC over `timestamp.rawBody`, 5-minute window, scoped by `tenant` = workspace id).
  Selected only when the URL, project key and signing secret are set; otherwise it degrades to `direct` with a labelled reason.
  Verified live against a local platform: a real model called `banyan_propose_post`, the proposal appeared open in the command
  center and accepting it created a `ready_for_review` draft with the founder as actor; a second accept returned the same draft.
  The local project is `usageClass: internal` on purpose: the OpenCode-hosted gateway is internal-only, so a `customer` project
  is refused (a production deployment needs a direct provider key).
- **Planning, research and drafting run on the platform too** (2026-11-28): the platform client now registers the planner,
  researcher, writer and critic with their tools and one-step workflows, and `runAgentTask` dispatches every task agent to
  it when `platform` is selected. The run's `correlationId` carries the Banyan task, so `banyan_record_note`,
  `banyan_channel_rules`, `banyan_propose_draft` and `banyan_flag` act only on that task. A run the platform defers
  (quota spent, no open route) is cancelled and returned with its reason immediately instead of waiting out the timeout,
  and is marked stopped so the handler uses its free template instead of another paid call. The research result counts the
  notes the task actually stored rather than counting an embedded run's proposals, so the platform path no longer reports
  zero recorded notes.
- **Chat proposals: the commander can now propose, and only a person can accept** (2026-11-28): chat
  turns have no `AgentTask`, so their proposals get their own `ChatProposal` row instead of reusing
  task-bound drafts. `banyan_propose_post` validates a post against the channel, format, length and
  banned-term rules and stores it inert; `banyan_propose_recommendation` requires at least one
  recorded citation and an honest confidence (high confidence without a stated limitation is
  refused). The founder sees each proposal in the command center and accepts or dismisses it.
  Accepting creates the normal record — a draft in the approval queue with its pre-review flags, or
  an open recommendation — in one serializable transaction, with the signed-in person as the actor;
  a second click returns the first click's record, and a dismissed proposal creates nothing. New
  `ChatProposal` table and migration; the agent still has no approve, publish or schedule tool.
- **The agents' `banyan_results` read tool is real** (2026-11-28): the roster already granted
  `banyan_results` to the commander, planner, strategist, critic and analyst, but no implementation
  or host registration existed, so an allowed tool was invisible to the model. The tool now reads the
  first-party funnel (tracked visits, signups, onboarding completed), confirmed publications split
  into provider-confirmed and manually recorded with their live URLs, blocked/failed/waiting counts,
  tracked-link clicks, recorded campaign metrics (hand-entered vs provider-reported) and experiment
  conclusions. It is workspace-scoped, re-checks pause/archive like every tool, and is honest by
  construction: a true zero prints as 0, an experiment completed without a recorded conclusion is
  labelled unresolved, and anything Banyan does not measure is absent rather than estimated. Six new
  tests.
- **Command center chat runs as an agent session (R6, first slice)** (2026-11-08): when the OpenCode runtime is
  selected and this process can run it, a chat turn is one `commander` agent run — one session per workspace chat
  kept across turns (the agent keeps what it already read), answering from records through its read tools, one
  quota unit and one ledger row per turn. A quota-refused, stopped or failed turn serves the records-based
  template reply with the reason in its label — never a second paid call after a stopped run. Direct deployments
  and Node < 24 keep today's single grounded call.
- **Onboarding 360°** (2026-11-07): onboarding reads the founder's site and maps the market around it, then
  starts the first cycle from that context. Full reference, including limits: [docs/ONBOARDING_360.md](docs/ONBOARDING_360.md).
  - **Whole-site read:** up to 5 pages in parallel (home, pricing, about, features, customers), structured
    data, meta tags, hero, buttons, prices, proof, audience and pain phrases, stage hints, socials and logo;
    `www.`/bare-domain fallback; JavaScript-only pages read from their meta tags. Prompt `product-analysis` v2
    adds tagline, category, stage, pain, outcome, positioning, pricing, proof, call to action, tone and
    alternatives. Live: 15 of 15 fields on cal.com and linear.app with a model; 8–10 of 15 without one.
  - **Market scan:** competitors verified by reading their own sites; Hacker News and Stack Overflow threads;
    public posts where someone wants an alternative, complains, compares or asks; 3–5 opportunities, each
    citing its evidence (uncited ones are dropped). Prompts `market-scan` v1 and `market-opportunities` v1.
  - **360 report UI:** product and market halves with a chapter nav, snapshot tiles, a source tag on every
    field, editable competitors and search terms with "Rescan with my changes", Keep and "Make this my first
    cycle" on each opportunity, and a cycle goal suggested from the site's main button.
  - **Saved for the agents:** `ProductProfile.pricing` and `proofPoints` feed strategy facts and the claims
    check; kept competitors become `competitor` facts with provenance; kept opportunities become open
    recommendations. Migrations `20261107200000_product_profile_pricing_proof` and
    `20261107210000_product_analysis_research`.
  - **What's trending (trend radar):** platform by platform. Read live where an official API allows it —
    YouTube, Reddit and Bluesky with server credentials (`YOUTUBE_API_KEY`, `REDDIT_CLIENT_*`, `BLUESKY_*`),
    Hacker News and DEV without — and one-click research where none exists: TikTok (search, hashtags,
    Creative Center), Instagram, Facebook (search, groups, Meta Ad Library per competitor), LinkedIn (posts,
    Ad Library), X, Pinterest (Trends). Interest over 12 months from Wikipedia page views and a Google Trends
    comparison; hashtags per platform; native content ideas (prompt `content-ideas` v1) that cite a post
    from the same platform or say they're a suggestion; "Make this my first cycle" on any idea.
  - **Four-step onboarding** (redesign): Your site → Confirm ("Is this you?": four essentials, everything else
    collapsed, the market filling in beside it) → Your market (four headline findings, then tabs; pick an angle)
    → First cycle (angle, goal, channels). A segmented progress bar, one sticky footer per step, and a slim
    `/onboarding` frame replace the single 10-chapter page.
  - **Cycle page leads with the next step** (the page after onboarding): a "Your next step" card from tested rules,
    a readable progress line, sections only once they have something, "Later in this cycle" for the rest, a
    first-cycle welcome, and the objective as written for a title.
  - **Known limits:** the trend radar reads none of TikTok, Instagram, Facebook, LinkedIn, X or Pinterest (no
    public API; never scraped), and YouTube, Reddit and Bluesky only with credentials (TD-26 to TD-28). The
    market scan uses two public sources only (weak for consumer and non-English products), sparse buying
    signals by design, English-only patterns, prompts not yet evaluated on the production model, the scan is
    not refreshed and its threads and signals are shown only during onboarding (TD-20 to TD-25).

### Fixed
- **One draft per agent task is now a database guarantee** (2026-11-08): a partial unique index on
  `ContentItem(workspaceId, sourceRef)` for agent-task refs (migration
  `20261108150000_content_item_task_source_unique`); the writer tool, the handler's fallback path
  and the content PATCH route adopt or refuse a duplicate instead of racing a second item into
  existence. OpenCode's at-least-once recovery could replay a tool call after a crash; the
  second call changes nothing now, whatever the timing.
- **Session pointers are back in the run logs** (2026-11-08): log redaction masked every field
  whose name matched /session/i, so fallback and incident logs showed
  `"sessionRef":"[redacted]"`; the agent logs now say `runRef`, which is not a secret and is what
  an operator needs to debug a stopped run.
- **A partial cost sum no longer poses as a run's price** (2026-11-08): an OpenCode session tree
  where some models report cost and others don't used to record the partial sum from
  `reportedCostUsd`; the ledger now takes a reported total only when every assistant step in the
  tree priced itself, and prices from the table otherwise (ADR-007 honest pricing).
- **A run family reserves all its quota units at once** (2026-11-08): the writer + critic pair
  checked only one unit before starting, so a workspace with one slot left could start the writer
  and have the critic bill one unit past the daily cap; `checkRunQuota(workspaceId, units)` now
  gates the whole family before the first member runs, refusing otherwise to the template path.
- **Pricing survives a session longer than one list page** (2026-11-08): the OpenCode runtime
  summed usage from at most the first 200 messages (ascending); it now pages the full history on
  the list API's cursor (bounded at 50 pages), with a session past the cap honest about sums that
  understate it (`costComplete` false — priced from the table, never presented as a total).
- **The YouTube key never rides in a request URL** (2026-11-08): trend-radar reads send
  `x-goog-api-key` in a header instead of `key=` in the query string, so a future error path that
  logs a request URL cannot log the key.
- **Plain-language intake errors** (2026-11-07): an address with no website behind it said "Blocked: host could
  not be resolved."; it now says the address doesn't point to a website yet and what to try.
- **Provider blips no longer become template drafts** (2026-11-06): the router retries a
  transient failure once on the spot. It used to swallow every provider error, so a single 429
  gave the founder a template. Failures are told apart from "no provider configured".
- **An outage no longer uses up the daily quota**: only calls that worked count against it.
- **Status can't claim a live model while templates serve**: `describeLiveModel` now uses the
  same rules as `getAIProvider`.
- **A late task result can't overwrite a founder's cancel, or another worker's takeover**: task
  completion checks the attempt still owns the task, and a running task renews its lease.
- **The dev OpenCode brain denies tools by wildcard**, not only by a fixed list that a new tool
  would slip past.

### Changed
- **Production refuses OpenCode's hosted inference**, whose terms limit it to internal use:
  `AGENT_MODEL_*` fails at boot, and `OPENAI_BASE_URL` on opencode.ai degrades to the labeled
  template with the reason in the label.
- **The critic must be from another model family** than both the writers and the strategist. The
  check compared exact model names, so two models from one vendor passed. It now runs at boot,
  as ADR-007 promised; before, nothing called it.

### Added
- `banyan_propose_plan`: the planner had no way to deliver the plan the design says it produces.
- `recordAgentRun` prefers a cost the provider reports over the price table.
- **Model governance for the agentic runtime (ADR-007)** (2026-11-04) — the
  three seams ADR-006 left open before roadmap R2, closed as tested modules:
  (1) *one run = one quota unit = one ledger row*: an agentic run is gated by
  the same per-workspace daily quota, checked before the session starts
  (`checkRunQuota`), and recorded as a single `ModelCall` row with the session
  tree's aggregate usage (`recordAgentRun`), so the existing live-call count
  covers runs and no second counter exists; (2) *tiers validate at the
  boundary*: `AGENT_RUNTIME` and `AGENT_MODEL_STRONG/FAST/CRITIC` join the zod
  env schema (a non-empty value must look like `provider/model`; a missing
  strong model fails startup only when the opencode runtime is selected), and
  in production a critic that names the writers' model is now a configuration
  error, not a warning; (3) *honest run pricing*: a run's cost is a true total
  or 0 — when any model in it has no known price, tokens are recorded with
  cost 0 and a structured warning names the unpriced models. Plus
  `resolveRuntimeSelection()`, which encodes ADR-006's fallback rule: until R2
  builds the embedded runtime, `AGENT_RUNTIME=opencode` resolves to `direct`
  with a labelled reason, never silently. The dev-only "OpenCode brain" script
  and provider now state they are not the ADR-006 runtime and retire at R2.
  23 focused tests across four files; no behaviour change for the direct path.

### Fixed
- **Short-form video generation no longer blocks the cycle on malformed model
  output** (2026-10-30) — the video path required JSON and threw when the
  provider returned prose (which the no-credentials template provider always
  does), exhausting retries and blocking the approval gate. The generator now
  accepts valid JSON, structures prose into a reviewable script, or builds a
  labeled, context-grounded skeleton; all three assets can complete without a
  live model. Four focused tests.
- **X and LinkedIn fallbacks are now context-grounded** (2026-10-30) — without a
  model key, both drafts were generic skeletons that still needed rewriting. The
  deterministic fallback now builds from the product profile, positioning,
  campaign key message, recorded evidence and CTA, clipped to the channel's
  limit (280 for a single X post, 3,000 for LinkedIn). Output remains labelled
  `isFallback` and editable. Three focused tests.

### Changed
- **The landing hero now sells the outcome** (2026-10-30) — the headline is
  "Your product. Viral content, everywhere." and the supporting line names X,
  LinkedIn, Facebook and short-video. The rest of the page keeps the evidence
  boundary explicit: "a repeatable cycle, not a lucky post" and "no virality
  guarantees." No API, schema or behavior change.
- **The landing page now leads with the founder's real problem** (2026-10-30) —
  cut from the tree walkthrough, five-workstream catalogue, integration
  inventory, six-card proof grid and six-card trust grid to a short scroll. The
  hero was "You built a product. Not a media company." and a "real problem"
  section names three concrete moments: a blank composer, the same update
  rewritten for three channels, and likes that never become signups. A
  three-step cycle answers each one, the outcomes section was framed as "a
  finished cycle, not a viral gamble", and the closing CTA returns to "You
  built it. Banyan gets it out." The URL form still carries a product URL
  through signup into `/app/cycles/new`, prefilled but not read until the
  founder asks. The receipt shows a real cycle shape — 3 drafts, 3 approved, 2
  provider-confirmed publications, 1 manual video handoff — and invents no
  performance numbers. No API or schema change.
- **The platform interior redesigned — "Banyan Studio"** (2026-10-30) — a new
  warm-bone/canopy theme, rebuilt UI primitives inherited by every app route, a
  264px grouped rail with a shared navigation model, a contextual top bar with a
  live waiting-on-you count, and a keyboard-driven command palette (⌘K) over all
  destinations and common actions. The dashboard now leads with a goal hero and
  four record-backed signal tiles; chat, focus, experiment, journey, publishing,
  agent and activity panels keep their data and semantics. Auth and the optional
  onboarding wizard were brought onto the same system. No API, schema or
  behavior change: 331/331 unit tests and 42/42 acceptance checks still pass.

### Added
- **The complete cycle, from a product URL** (2026-10-30) — `/app/cycles/new`
  reads one public product page through the SSRF-safe fetcher, shows exactly
  which fields were observed, and asks the founder to correct the snapshot
  before storing it with `user_provided` provenance. The same intake chooses an
  objective, metric, target, window and two or three channels; those explicit
  values win over model extraction and the strategy handler cannot drop a
  selected channel. `/app/cycles/[goalId]` is the seven-stage cockpit: plan and
  assumptions, three channel-native assets, the recorded human approval gate,
  provider-confirmed publications, short-form video as a manual handoff,
  first-party clicks/signups, blockers with retry, and the next recommendation.
  Twenty-three new unit tests (354 total). No schema change.
- **Learning memory: concluded experiments now feed the next plan**
  (2026-10-30) — the loop previously recorded experiment conclusions and then
  forgot them; a new plan read facts and profile only. `src/lib/learning-memory.ts`
  (pure, unit-tested) qualifies an experiment as memory only when it is
  complete **and** has a recorded interpretation, orders the newest first and
  renders bounded, word-safe prompt lines. `loadBusinessContext` reads the
  Experiment table at call time, so there is no duplicated learning store to
  drift: plan drafting, research, strategy, agent and manually generated
  content, and the command-center chat brief all receive a labeled *Prior
  learning* section. `/app/context` gained a visible Learning memory panel with
  interpretation, limits, next action and an honest empty state. 18 new unit
  tests (331 total). No schema change or migration.
- **Vascular hero: "One intelligence. A thousand paths to action."**
  (2026-10-29) — the hero rebuilt as a dark botanical night stage around the
  Living Vascular Tree: a banyan whose interior transport system is visible,
  with luminous information continuously moving through it. The tree stays
  recognizably botanical (bark, tissue, foliage, aerial roots); what it
  reveals is the network inside.
  - **Seeded network geometry** (`src/components/landing/vascularGeometry.ts`)
    — the banyan as a reproducible transport graph: trunk corridor, tiered
    branches, forks and twigs (endpoints), underground roots and rootlets
    (intake), aerial roots reaching new ground. Graph invariants (exact
    anchors, taper, bounds, inventory, determinism) are unit-tested in
    `tests/vascular-network.test.ts`.
  - **Canvas engine** (`src/components/landing/VascularTree.tsx`) —
    zero-dependency 2D canvas; static tree pre-rendered once per size, per
    frame only moving elements draw. Particles always travel valid connected
    pathways: outbound (solid green) from root tips up through trunk and
    branches to endpoint activations; return flows (hollow fig-gold rings —
    measured results) back to the trunk and down into the roots. Trunk
    transport bands, junction shimmers, endpoint heat. Pauses off-viewport
    and on hidden tabs; adapts density/DPR to the device; renders a stable
    static composition under `prefers-reduced-motion`.
  - **Hero composition** — left: narrative, headline with dark-stage
    shimmer, "Build your network" (→ /signup) and "Explore how it works"
    (→ #how-it-works), integrity trust row; right: the tree with a two-flow
    legend and an explicit "Illustrative visualization … not live data"
    caption. No live data is claimed; no integration counts are stated.
  - The LivingTree (five-phase loop, growth rings, approval gates) and its
    chain legend moved into "How it works", where the loop is explained; the
    Surfaces marquee became the night ground under the tree.
- **God-mode landing page redesign: "One goal. A whole business in motion."**
  (2026-10-29) — the outcome-driven landing experience, implemented against
  the product's real capability inventory:
  - **LivingTree** (`src/components/landing/LivingTree.tsx`) — the signature
    interactive banyan: a five-phase looping animation
    (Objective → Plan → Orchestration → Execution → Deliverables) driven
    entirely by a `data-phase` attribute + CSS in `globals.css` (no JS
    animation loop). The phase timer pauses off-viewport (IntersectionObserver)
    and on hidden tabs, never starts under `prefers-reduced-motion` (the
    finished tree renders statically), and yields to the manual phase rail.
    Branch exploration works from SVG labels (focusable, Enter/Space, hover)
    AND mirrored HTML chips; a detail panel states each workstream's problem,
    coordinated work, deliverables, connected tools, and what requires
    approval. Platform nodes state the truth: X + LinkedIn publish through
    your Postiz connection; short-video scripts and copy handoffs are
    rendered as dashed "never faked" chips.
  - **Shared workstream content** (`src/components/landing/branches.ts`) —
    one source of truth for branch copy, imported by both the client tree and
    the server-rendered sections so they cannot drift.
  - **Six-section result-driven structure** (`src/app/page.tsx`): hero with
    the exact promise copy and dual CTAs (signup + demo anchor); "From goal
    to execution" (illustrative campaign with actor tags — agents draft /
    you decide / you approve / system learns — plus the workflow loop);
    "One intelligence, many branches" (five workstreams + the connected-ground
    integration inventory stating Postiz / managed model / short-form video /
    Fastlane / SocialFlow.ai exactly as the capability registry reports them);
    "Work that gets done" (real record shapes with the app's actual status
    vocabulary); "Built for trusted autonomy" (six implemented controls +
    the planning-vs-execution explainer); final conversion with the exact
    milestone headline and the URL-into-onboarding accelerator.
  - SiteNav re-anchored (How it works / Branches / Outputs / Trust & control,
    CTA "Start building"); metadata retitled to the central promise; legacy
    `BanyanTree` component and its dead CSS grammar removed.

### Added
- **Vision pass: the "Distribution OS" workspace mockups applied to the live
  app** (six reference screens, 2026-10-29) — the missing surfaces, built
  strictly from recorded data (no invented scores, no simulated agent runs):
  - **Campaign pipeline & coordinator** (`/app/campaigns/[id]`) — five-stage
    Prepare → Create → Review → Publish → Learn strip derived from recorded
    content/approval/publication/metric state; a pre-publish checklist
    (tracked link, UTM tags, approval, publishing connection); a coordinator
    panel with attention items (blocked tasks, items awaiting review, open
    approval gates, checklist gaps); and an honest "Campaign outcome" card
    that stays dashed-empty until launch. Pure logic in
    `src/lib/campaign-pipeline.ts` (unit-tested).
  - **Product & Audience brief** (`/app/brief`) — the unified evidence-backed
    brief: completeness % over profile sections + audience insights, the six
    brief cards (definition / ideal customer / core problem / value prop /
    proof points / alternatives) each carrying its provenance badge
    (Verified / Founder input / Observed / Assumption), audience insights with
    confidence, and an Evidence & assumptions table with per-row next steps.
    Deliberately NO "ask agents to refresh" button — web research is an
    unshipped capability and the page says so. Logic in
    `src/lib/product-brief.ts` (unit-tested).
  - **Opportunities lifecycle** (`/app/opportunities`) — recommendations as a
    New / Saved / Dismissed queue with actions that actually transition
    status: `PATCH /api/recommendations/[id]` (open → accepted → acted_upon,
    dismiss/restore, workspace-scoped, activity-recorded), "Turn into
    experiment" pre-fills the experiment form and marks acted-upon. The
    strategy page keeps the full synthesis; this is the working queue.
  - **Experiments header** — Running / Needs decision / Concluded / Planned
    stat cards ("needs decision" = completed without a recorded conclusion,
    badged on cards too) plus the "conclusions recorded in N of M" honesty
    line.
  - **Model usage receipts** (`/app/usage`) — the `ModelCall` ledger finally
    rendered: 30-day calls/tokens/estimated-cost totals, today's live-call
    quota, per-provider breakdown, and the 15 most recent calls with
    fallback/live badges.
  - **Agent Activity control center** (`/app/activity`, second vision pass,
    2026-10-29) — the agent audit trail as a control surface: a filterable
    activity table (agent role × status × 24h/7d/30d, with per-task detail and
    goal links), the human **approval queue** (task gates + goal-plan
    approvals with approve/reject wired to the existing server-enforced
    endpoints), a per-role **agent status** sidebar derived from recorded
    tasks, and a workspace-wide **pause/resume** control.
    Logic in `src/lib/agent-activity.ts` (unit-tested).
  - **Agent pause enforcement** — `Workspace.agentsPausedAt` (migration
    `20261029090000_agent_pause`) plus `POST /api/agent-activity/pause`;
    enforced inside `advanceWorkspace`, the single funnel every caller (UI
    advance, worker tick) goes through, so a paused workspace advances
    nothing at all. Pausing records an `agent_control` activity event with
    the acting user.
  - **Learning & Results** (`/app/results`) — the synthesis page: first-party
    funnel (tracked visits → signups → activation) with honest
    period-over-period deltas (zero prior data renders "no prior-period data",
    not 0%), experiment outcome rows (signal/confidence derived from recorded
    snapshots — confidence is evidence breadth, never statistical power),
    open analyst synthesis, a per-campaign "what appears to be working"
    ranking (strength = absolute activation counts, not rates on two clicks),
    data health & attribution, and recent agent decisions with evidence.
    Logic in `src/lib/results.ts` (unit-tested).
  - **Content Studio upgrades** (`/app/content/[id]`) — estimated script
    timeline for short-video (hook ~3s / scenes ~6s / CTA ~3s, labeled as
    estimated pacing), **platform-specific versions** (per-channel adapted
    copy with real char limits, stored in `videoExtras.adaptations` via the
    extended `PATCH /api/content/[id]`), a deterministic **review checklist**
    (draft provenance, evidence linkage, claim lint, human gate — checks that
    slow publishing down, never clear copy), and an **asset provenance** strip
    (generated-with, source references, revision count, usage rights).
    Logic in `src/lib/video-script.ts` (unit-tested).
  - **Connections catalog** (`/app/connections`) — five honest integration
    cards (Publishing/Postiz connectable; first-party analytics works today;
    CRM/Payments/Ads marked "not built yet" with the manual fallback spelled
    out) — capability vs. integration stated plainly instead of roadmap
    dressing.
  - **Landing hero mockup refreshed** — the workspace preview now mirrors the
    vision layout (Product → Audience → Channels → Results spine, audience
    "strong fit" card, top recommendation with its projected lift labeled
    "illustrative", channels-to-test row), keeping the illustrative-preview
    honesty badge.
  - Nav: Results (Measure group) and Agent activity (System group);
    Opportunities, Product & Audience (Plan group) and Model usage
    (System group); recommendation activity events deep-link to the queue.

### Added
- **`GET /api/health` deployment diagnostics** — one URL that answers "why
  can't I authenticate?" without shell access to the serverless host. Reports
  which database-URL env name was found (`DATABASE_URL` /
  `PRISMA_DATABASE_URL` / `POSTGRES_URL`), whether the full environment
  validates, and whether the database is reachable, migrated and serving the
  demo account — booleans and latency only, never secret values; database
  error text is scrubbed of credentials before it leaves the process. Built
  on dynamic imports so a misconfigured environment degrades to an accurate
  report instead of the 500 it is diagnosing.
- **Database-URL alias resolution** — hosted-provider integrations (Vercel
  marketplace, Prisma Postgres) inject the connection string under
  `PRISMA_DATABASE_URL` / `POSTGRES_URL`; the app previously required the
  literal `DATABASE_URL` name and crashed at import time on deployments that
  only had the aliases. `src/lib/db-url.ts` now resolves the chain
  `DATABASE_URL > PRISMA_DATABASE_URL > POSTGRES_URL` for the runtime
  validator, the build-time migration step, and the health endpoint, with a
  deterministic precedence pinned by unit tests. The resolution reaches all
  the way down: the generated Prisma client receives the URL explicitly via
  `datasourceUrl` (its engine otherwise reads the literal
  `env("DATABASE_URL")` name at runtime), and the build-time
  `prisma migrate deploy` subprocess gets the resolved URL forwarded under
  the canonical name. Verified by starting the production server with only
  `PRISMA_DATABASE_URL` set: health 200 (demo user present) and demo login
  200 + wrong password 401.

### Fixed
- **Stale-deployment trap: build-time `prisma migrate deploy` no longer fails
  the build when the database cannot be reached** — a failed build silently
  keeps the PREVIOUS deployment live, so the site keeps serving old code with
  zero signal (this bit the 2026-10-28 Vercel rollout: the alias fix sat
  unbuilt while an older deployment kept returning HTML 500s on signup).
  Default is now warn-and-continue with a loud banner pointing at
  `GET /api/health` (`db.reachable`, `db.schemaPresent`);
  `MIGRATE_ON_BUILD=strict` restores fail-the-build; `MIGRATE_ON_BUILD=0`
  still skips entirely.
- **HTML 500 on auth failures with an unreachable database** — the login and
  signup routes now catch database errors and return a JSON 503 with an
  actionable message (previously the route crashed into Next's HTML error
  page, which every client rendered as a generic "Could not reach the
  server"). Also added `outputFileTracingIncludes` for the Prisma query
  engine in `next.config.ts` — the native binary is a known serverless
  tracing blind spot and its absence produced production-only 500s.

### Added
- **SocialFlow.ai integration boundary + manual handoff** — verified that no
  SocialFlow.ai API exists (socialflow.ai is a parked domain as of 2026-10-28;
  no developer docs, auth model, or endpoints — evidence in
  `docs/SOCIALFLOW_INTEGRATION.md`). Shipped the honest path instead:
  `src/lib/publishing/socialflow.ts` (capability contract + handoff builder,
  unit-tested), `GET /api/content/[id]/handoff` (workspace-scoped,
  copy-ready channel-formatted package), a "SocialFlow.ai handoff" action on
  every content item feeding the existing manual-publication recording, and
  an `unavailable` capability-registry entry citing the evidence. Activation
  checklist included for when a real API appears — a connector-only change.
- Documentation set completed: `docs/ARCHITECTURE.md` (system design),
  `docs/DATA_MODEL.md` (entities, relations, state machines),
  `docs/API.md` (endpoint reference), `docs/TESTING.md` (unit + E2E guide),
  `docs/SECURITY.md` (posture + gaps), this changelog, and
  `CONTRIBUTING.md`.

### Changed
- **Database provider switched: SQLite → PostgreSQL (hosted, e.g. Prisma
  Postgres)** — removes the serverless ephemerality limitation; data is now
  durable across cold starts and instances on Vercel. `prisma/schema.prisma`
  provider is `postgresql`; the two SQLite-era migrations were replaced by
  one baseline migration (`20261028120000_postgres_init`, generated via
  `prisma migrate diff`). `npm run build` now deploys pending migrations
  automatically when a real `DATABASE_URL` is configured
  (`scripts/migrate-if-configured.ts`; skip with `MIGRATE_ON_BUILD=0`;
  clean-room/placeholder builds skip safely). The SQLite runtime bootstrap
  and its generated-DDL machinery were retired with the provider (demo
  seeding now lives in `src/lib/bootstrap/seed-demo.ts`, shared by
  `prisma/seed.ts`; provision a fresh database once with
  `npx prisma migrate deploy && npm run db:seed`). `prisma` CLI moved to
  `dependencies` so the Docker entrypoint's migrate-deploy works after
  `npm prune --omit=dev`. CI (unpushed, workflow-scoped) updated to a
  postgres:16 service container. Docs updated across README, runbook,
  architecture, data model, security and launch notes.

### Fixed
- **Demo login on serverless deployments** (`founder@banyan.ai` /
  `banyan-demopass` returned "unable to authenticate") — on Vercel, neither
  migrations nor seed ever run at runtime, so the database had no tables and
  no demo account. Added a **runtime demo bootstrap**:
  `src/instrumentation.ts` provisions the SQLite schema (migration DDL
  embedded at build time by `npm run gen:schema` →
  `src/lib/bootstrap/schema.generated.ts`, drift-checked by a unit test) and
  the shared demo seed (extracted to `src/lib/bootstrap/seed-demo.ts`,
  reused by `prisma/seed.ts`) on cold start and on the first
  login/signup request; idempotent, race-tolerant, kill-switch
  `RUNTIME_DB_BOOTSTRAP=0`. Verified by a live production-server simulation
  on a fresh `/tmp` database (66/66 statements, seed created, demo login 200,
  wrong password 401) plus the full 42-check E2E acceptance on the durable
  path. Runbook §4 and README document the exact Vercel env recipe
  (`DATABASE_URL=file:/tmp/banyan.db`, `APP_SECRET`, `WORKER_SECRET`) and
  the ephemerality caveats.
- **Vercel/serverless build failure** — `next build` aborted during
  "Collecting page data" with `Invalid environment configuration —
  DATABASE_URL: Required; APP_SECRET: Required` on any machine without
  project secrets (reproduced on a clean-room clone, 2026-10-28). Fix:
  `src/lib/env.ts` now fills required values with inert placeholders during
  the build phase only (`NEXT_PHASE=phase-production-build`); production
  runtime still fails fast without real values (pinned by new tests in
  `tests/env.test.ts`). `npm run build` now runs `prisma generate` first
  (deterministic client generation on fresh installs, mirroring the
  Dockerfile). `allowScripts` entries aligned to the actual locked prisma
  chain versions (6.12.0), so prisma install scripts are no longer silently
  skipped by npm's script approval. Runbook §4 gained a "Vercel alternative"
  section with the required runtime env vars and the honest SQLite-on-
  serverless ephemerality caveat; README gained a "Deploying" section.

### Pending (needs a scoped token)
- `.github/workflows/ci.yml` is written and committed-ready but **not yet
  pushed** — pushing workflow files requires a PAT with `workflow` scope.
  It runs: migrate-deploy on a fresh DB → typecheck → unit tests →
  production build, on push/PR.

## [0.3.0] — 2026-10-28 · Launch readiness

Public-launch hardening for the October 31 release. 173 unit tests,
42-check E2E acceptance, production build green.

### Security (P0/P1 from the launch audit)
- **SSRF choke point** (`e5debfa`) — `src/lib/net/safe-fetch.ts`: http(s)-only,
  DNS-resolved private-IP/metadata rejection, re-validated redirects (≤3),
  response size cap; wired into the Postiz adapter; 41 unit tests; live
  verified.
- **Uniform 512 KB JSON body cap** (`af2d6b8`) — `readJson` across all 25
  mutating routes (413 oversize, 400 malformed).
- **Fail-fast production env** (`27d7a45`) — missing/dev-default
  `WORKER_SECRET` rejected at boot; session secret read via validated env;
  root `not-found.tsx` + `global-error.tsx`.
- **Dependency remediation** (`a5c2174`, `e6baf60`) — prisma-chain fix +
  vitest 3→5; critical advisories cleared (10 → 5, majors deferred with
  rationale).

### Operations
- **Dockerfile + .dockerignore** (`d5b420f`) — multi-stage, migrate-on-start,
  `/app/db` volume (first build pending a docker daemon).
- **E2E acceptance script** (`a9a82cb`) — `scripts/e2e-acceptance.sh`: the
  full founder journey + failure cases against a live server (42/42 PASS);
  `scripts/cleanup-e2e.ts` for teardown.

### Docs
- **Launch audit + frozen backlog** (`2a9accb`) — evidence-based P0/P1/P2/P3.
- **Release runbook + launch assets** (`aa7166a`) — env vars, migrations +
  backup, deploy steps (Node + Docker), smoke checklist, monitoring, rollback;
  announcement draft + 5-minute demo script + honest limitations.

## [0.2.0] — 2026-10-28 · Agentic execution runtime

The core upgrade: Banyan now *executes* distribution work with persisted,
auditable state. 44 → 120+ tests.

### Added
- **Goal → plan → approval → autonomous execution** (`c658444`) —
  natural-language goals (`nl-goal.ts`), planner with human plan approval,
  6 agent roles / 11 task types, pure orchestration graph (`graph.ts`) with
  dependency resolution, observer bypass, crash-recovery leases, bounded
  retries, atomic task claims, output verification (`verify.ts`), idempotent
  workflow template (unique dedupe keys), central orchestrator.
- **Model router** (`src/lib/model/`) — managed-first provider resolution,
  per-workspace daily quota, `ModelCall` usage ledger (tokens/latency/
  micro-USD cost), labelled template fallback.
- **Capability registry** (`src/lib/capabilities/`) — honest health statuses
  (`available/needs_credentials/unverified/unavailable`); Postiz, managed
  model, web-research (honest unavailable), Fastlane adapter (implemented
  against the documented API, unverified until exercised).
- **Business context with provenance** — `ProfileFact`
  (verified/user_provided/external_observation/hypothesis) +
  `/app/context` management UI; prompts render provenance labels.
- **Outcome intelligence** — measure/evaluate/recommend agents producing
  evidence-cited recommendations; evidence-less results forced to low
  confidence with disclosed uncertainty.
- **UI** — `/app/goals` + goal cockpit (plan, approvals, blockers, tasks,
  records, recommendations, live auto-advance), dashboard reworked
  execution-first, permissions layer (owner/member/viewer).
- **Publishing retries** (`d31a460`) — bounded, jittered backoff with
  terminal/transient classification.
- Fixed a latent bug: `isExportableContent` rejected the transient
  `publishing` state, so immediate publish always failed (regression-tested).

### Landing
- **Logo kit applied** (`578e675`), animation pass (`c81ca2d`), white banyan
  redesign (`e34c5c6`), modern redesign (`38acdac`) — Inter typography,
  geometric animated banyan with agent dots, glass hero cards, channel
  marquee, bento grid, philosophy spine; reduced-motion safe; desktop +
  mobile browser-verified.

## [0.1.0] — 2026-10-27 · Initial bring-up

The repo was found mid-build: 39 TypeScript errors, no tests, no README, no
seed, no worker entry — unstyled and non-compiling.

### Fixed
- Compilation (`fc87ce4`) — all 39 pre-existing type errors; root layout now
  imports `globals.css` (the app previously rendered unstyled end to end).
- Broken `parseJson` call pattern in request handling.

### Added
- Tracked links restored end-to-end (`c2cca70`) — `/t/[slug]` redirect route,
  click recording, visitor-cookie attribution; seed script; worker entry
  point.
- Missing dashboard pages (`6159861`) — approvals, calendar, publishing,
  analytics, experiments, settings, growth, content/new.
- Unit tests for the pure domain logic (`d6057e7`) — 32 tests at the time.
- Onboarding made optional instead of a gate (`e6fbccb`); grouped navigation,
  mobile menu, page states (`d7a3acc`); app redesign (`7c221a4`).
- Docs: README + implementation report (`7a83579`); vision, philosophy,
  progress, worklog (`dd6c867`).
