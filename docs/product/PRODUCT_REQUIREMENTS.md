# Banyan — Product Requirements

Status: living document, 2026-11-29. The detailed backlog is
[`docs/USER_STORIES.md`](../USER_STORIES.md) (86 stories after the 2026-12-12 unification and onboarding review), anchored to the
STRATEGY.md §7 founder journey in [`docs/VISION_STORY_MAP.md`](../VISION_STORY_MAP.md), with dependencies in
[`docs/USER_STORY_DEPENDENCIES.md`](../USER_STORY_DEPENDENCIES.md).

## 1. Product

Banyan is an AI distribution and growth operating system. It turns an approved product profile and a
growth objective into a distribution strategy, campaign content, human approval, publishing through
SocialFlow.ai (or an honest manual/export path), measured results and an evidence-based next move.

**Promise:** a founder should not have to choose between building and being visible.

## 2. Boundaries

Banyan owns product intelligence, brand knowledge, strategy, campaigns, content, approvals, agent
orchestration, analytics and recommendations.

SocialFlow.ai owns social account connectivity, platform publishing, scheduling execution, publishing
status and available social analytics. Banyan talks to it through one provider interface and never
claims a live connection it has not verified.

Banyan is not a market-research or launch-planning product (RocketLaunch.ai owns that). It consumes
approved intelligence; it does not recreate it. Postiz is removed and must not return.

## 3. MVP scope

| Area | In scope | Out of scope for MVP |
| --- | --- | --- |
| Identity | Email auth, OAuth, sessions, password reset, roles | SSO/SCIM, enterprise directories |
| Tenancy | Organization → workspace → membership; isolation | Cross-org sharing, granular custom roles |
| Onboarding | Product URL, analysis, profile approval, goal, voice, channels, plan, first action | Guided tours, in-app video |
| Intelligence | SSRF-safe extraction, editable profile, assumptions labelled | Full competitor/market research |
| Strategy | Cited channel strategy, review, approve/reject, versions | Autonomous spend allocation |
| Content | Generation, editing, versions, regeneration, approval gate, calendar | Rich media studio, design tooling |
| Distribution | Export/manual and SocialFlow provider boundary; idempotent publish | Additional social providers |
| Analytics | First-party tracked links, provider metrics where available | Estimated or modelled metrics |
| AI | Provider-neutral router, agent runtime, signed tools, cost/token ledger | Autonomous external actions |
| Billing | Credit ledger, reservations, expiry, usage records | Full subscription/payment engine |
| Operations | Docker Compose, migrations, worker, health, logs, backups | Multi-region HA, Kubernetes |

## 4. Epics

1. Authentication and identity
2. Organizations and memberships
3. Product onboarding
4. Multi-product workspaces
5. Product intelligence
6. Brand knowledge
7. Distribution strategy
8. Campaign management
9. Content generation
10. Content editing and assets
11. Approval workflows
12. SocialFlow.ai integration
13. Scheduling and publishing
14. Analytics and synchronization
15. AI agents and orchestration
16. Recommendations and experiments
17. Notifications
18. Security and permissions
19. Billing and usage foundations
20. Docker, operations and observability

Every epic is represented in the existing 86-story backlog; stories use `US-###` identifiers and the
format defined in `docs/USER_STORIES.md`. New work should extend that file rather than fork a second
backlog.

## 5. Core journey

Register → organization/workspace → submit product URL → review and approve product profile → choose
objective → approve strategy → generate/edit/approve content → connect SocialFlow.ai or export →
publish/schedule → confirm status → read available metrics → accept a recommendation.

## 6. Product rules

- Nothing publishes without a recorded human approval for the exact text.
- Missing data is shown as missing; zeros are true zeros; no invented metrics.
- AI may read and propose; it may not publish, schedule, approve or spend.
- Every product resource is workspace-scoped and authorized server-side.
- A degraded model, queue, database or provider must produce a labelled fallback and a recovery path.
- Onboarding resumes after logout and reflects actions actually completed.

## 7. Activation and metrics

Primary activation: a workspace completes its first confirmed distribution action (provider-confirmed
publication or founder-recorded manual publication). Supporting metrics: onboarding completion, time
to first publication, strategy approval, content approval rate, publishing success rate, integration
failure rate, weekly active workspaces and repeat distribution.

Product-usage events are separate from customer campaign metrics and must never be mixed in reports.

## 8. Definition of MVP success

A real user can complete the core journey above, all core data persists, workspace boundaries hold,
normal failures are recoverable, the stack starts from documented Docker commands, and the core journey
has automated coverage. Live SocialFlow publishing is required before the product may claim automated
distribution; until then the export/manual path must be labelled as such.

## 9. Non-goals

Microservices, a second social provider, an elaborate subscription engine, decorative autonomous
agents, fabricated analytics, or a rewrite of the working TypeScript monolith.
