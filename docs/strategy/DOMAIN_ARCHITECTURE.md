# Banyan — Domain Architecture

## 1. Bounded contexts

| Context | Core aggregates | Owns | Does not own |
| --- | --- | --- | --- |
| Identity | User, Session, OAuthAccount | Authentication, email verification | Authorization policy |
| Tenancy | Organization, OrganizationMember, Workspace, Membership | Org/product hierarchy, roles, active product | Content |
| Product intelligence | ProductProfile, AudienceInsight, ProfileFact | Product context, sources | Strategy |
| Planning | Goal, GoalPlan, Strategy, Recommendation | Objectives, plans, proposals | Execution |
| Campaigns | Campaign | Campaign lifecycle, grouping | Publication transport |
| Content | ContentItem, ContentRevision | Drafts, versions, approval state | Publishing |
| Distribution | ChannelConnection, Publication | Connection state, publish attempt, external ID | Content text |
| Credits | CreditAccount, CreditEntry | Balance, holds, settlement | Pricing/plans |
| Agents | AgentTask, TaskRun | Workflow graph, execution record | Provider SDKs |
| Analytics | TrackedLink, MetricEvent, CampaignMetric | First-party measurement | Provider metrics |
| Operations | ActivityEvent, ModelCall, queue jobs | Audit, cost, job state | Business rules |

## 2. Key invariants

1. **Tenant isolation:** every aggregate access resolves a workspace; no client-supplied workspace ID is
   trusted without membership.
2. **Approval before publish:** `isExportableContent` requires approved/scheduled/publishing status and an
   approver; editing resets approval.
3. **One publication attempt per idempotency key:** a unique constraint prevents duplicate external posts.
4. **Confirmed status only:** `published` requires provider confirmation or a founder-recorded live URL.
5. **Credit conservation:** balance is the fold of ledger entries; a reservation cannot exceed available;
   settlement + release cannot exceed the hold.
6. **Workflow idempotency:** `dedupeKey` makes task creation repeatable; status-guarded claims prevent double runs.
7. **Campaign lifecycle derives from content outcomes**, not a separate manual flag only.
8. **Autonomy cannot widen itself:** only a founder can change policy; publishing switch is founder-only.

## 3. State machines

- Goal: draft → planning → awaiting_approval → active → achieved/missed/cancelled.
- Plan: planned → approved/rejected/superseded.
- Campaign: draft → planned → in_progress → completed/archived; paused/cancelled guards.
- Content: draft → ready_for_review → approved → scheduled → publishing → published/failed; rejected returns.
- Publication: scheduled → publishing → published/failed; blocked is a terminal attempt with a reason.

Transitions are explicit in `src/lib/state-machines.ts` and tested. Do not add implicit status writes in UI code.

## 4. Cross-context rules

- Content approval may trigger campaign lifecycle sync, but campaign cannot approve content.
- Publishing reads content and connection state; it never edits copy.
- Credits reserve before agent/model work and settle after verified output.
- Analytics consumes tracked-link events; it cannot invent provider metrics.
- Agents call domain services, not providers directly.

## 5. Anti-corruption boundaries

- **SocialFlow adapter:** maps Banyan's publication contract to provider specifics; provider errors are
  normalized into retryable/permanent classes.
- **Model router:** maps task → model, records tokens/cost, never leaks provider-specific payloads into domain rows.
- **Billing (future):** Stripe events map to credit grants/plan entitlements through an idempotent service;
  no Stripe types in core domain objects.

## 6. Data lifecycle

- Workspace deletion cascades owned rows.
- User deletion anonymizes or removes membership; audit records may be retained per policy.
- Content export must include profile, content, publications, links and outcomes.
- ModelCall and ActivityEvent retention is policy-driven; do not retain private content in logs.

## 7. Planned changes

- Move credit balance from workspace to organization while preserving per-product budgets.
- Add plan/entitlement context to tenancy without coupling it to content.
- Add agency client relationships only as an explicit layer, not by overloading `Organization`.
