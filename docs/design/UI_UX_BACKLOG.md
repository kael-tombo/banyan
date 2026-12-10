# Banyan — UI/UX Backlog (54 stories)

Every story inherits the global quality gates:

- **States:** hover, focus, active, disabled, loading, success, error, empty.
- **Responsive:** 360, 390, 768, 1024, 1440, 1920; no page-level horizontal overflow.
- **Accessibility:** keyboard reachable, visible focus, semantic control, label, text status (never colour
  alone), reduced-motion safe.
- **Testing:** typecheck + focused unit/integration where logic exists; browser check at 390 and 1440 for
  visual stories; no claim of automated visual coverage that does not exist.

Status vocabulary: **Done** (implemented and checked), **Existing** (implemented, not re-verified in this
pass), **Partial**, **Planned**, **Blocked** (external dependency).

## EPIC UI-01 — Brand and foundation

| ID | Story | Value / UI intent | Dependencies | Priority | Status |
| --- | --- | --- | --- | --- | --- |
| UI-01.1 | As a founder, I see one coherent Banyan identity across marketing and app. | Shared palette, mark, type voice; no generic template feel. | `globals.css`, `BanyanMark` | P0 | Existing |
| UI-01.2 | As a founder, I can read every surface with sufficient contrast. | Semantic colour roles, muted text at 4.5:1 on bone. | Tokens | P0 | Partial (no axe run) |
| UI-01.3 | As a motion-sensitive user, I get a static experience. | Reveals, hero and flow collapse under reduced motion. | CSS + landing JS | P0 | Existing |

## EPIC UI-02 — Shell and navigation

| ID | Story | Value / UI intent | Dependencies | Priority | Status |
| --- | --- | --- | --- | --- | --- |
| UI-02.1 | As a founder, I always know where I am. | Breadcrumb, active row, `aria-current`. | `AppShell`, `app-nav` | P0 | Existing |
| UI-02.2 | As a keyboard user, I can skip navigation. | Visible-on-focus skip link to `#main`. | Shell | P0 | Existing |
| UI-02.3 | As a founder, I can reach any page without scanning the rail. | ⌘/Ctrl-K palette with destinations and actions. | `CommandPalette` | P1 | Existing |
| UI-02.4 | As a mobile user, I can open and close navigation without losing focus. | Dialog drawer, scroll lock, Escape, focus restore. | Shell | P0 | Existing |
| UI-02.5 | As a mobile user, I can scan navigation without a 20-link wall. | Collapsible setup groups in drawer, same state model as desktop. | Shell | P1 | **Done** |

## EPIC UI-03 — Organization and product switching

| ID | Story | Value / UI intent | Dependencies | Priority | Status |
| --- | --- | --- | --- | --- | --- |
| UI-03.1 | As a founder, I can see and switch every product I can access. | Grouped, searchable switcher with active check. | `/api/session/product` | P0 | Existing |
| UI-03.2 | As a keyboard user, I can operate the product list. | Arrow/Home/End roving focus, Escape restores trigger. | `ProductSwitcher` | P0 | **Done** |
| UI-03.3 | As a founder, switching products keeps my section. | Section roots preserved; record/system pages fall back. | `productSwitchPath` | P0 | **Done** |
| UI-03.4 | As a founder, I can create a product from the switcher. | Inline name/type form, server errors shown. | `/api/products` | P1 | Existing |
| UI-03.5 | As a multi-product founder, I can compare products. | Portfolio table with attention, published, visits, signups, credits. | `loadOverview` | P1 | Existing |

## EPIC UI-04 — Landing page

| ID | Story | Value / UI intent | Dependencies | Priority | Status |
| --- | --- | --- | --- | --- | --- |
| UI-04.1 | As a visitor, I understand the promise in seconds. | Specific headline, supporting copy, one primary CTA. | `page.tsx` | P0 | Existing |
| UI-04.2 | As a visitor, I see distribution as a living system. | Vascular hero with bounded motion and static fallback. | `VascularTree`, `HeroCycle` | P1 | Existing |
| UI-04.3 | As a visitor, I understand the real problem. | Fragmented-distribution visual + three concrete pains. | Landscape components | P1 | Existing |
| UI-04.4 | As a visitor, I understand the cycle. | Seven-stage walkthrough matching app vocabulary. | `CycleWalkthrough` | P0 | Existing |
| UI-04.5 | As a visitor, I am not sold invented proof. | No fake logos, testimonials, metrics or channel claims. | Copy | P0 | Existing |
| UI-04.6 | As a visitor, I know what is live today. | LinkedIn/X, short-video handoff, first-party results. | Copy | P0 | Existing |

## EPIC UI-05 — Authentication

| ID | Story | Value / UI intent | Dependencies | Priority | Status |
| --- | --- | --- | --- | --- | --- |
| UI-05.1 | As a new user, I can sign up and understand the next step. | Clear fields, validation, post-signup destination. | Auth APIs | P0 | Existing |
| UI-05.2 | As a returning user, I can sign in and recover access. | Login, forgot/reset, inline errors. | Auth APIs | P0 | Existing |
| UI-05.3 | As an unverified user, I am told why publishing is limited. | Verify banner with resend path. | Email flows | P1 | Existing |

## EPIC UI-06 — Onboarding

| ID | Story | Value / UI intent | Dependencies | Priority | Status |
| --- | --- | --- | --- | --- | --- |
| UI-06.1 | As a founder, I can start with my product URL. | Default intake, URL prefill, scan progress. | Onboarding APIs | P0 | Existing |
| UI-06.2 | As a founder, I can correct what Banyan understood. | Editable profile, source/uncertainty labels. | Product profile | P0 | Existing |
| UI-06.3 | As a founder, I can choose my goal and channels. | Selectable cards, no fake connected accounts. | Profile | P0 | Existing |
| UI-06.4 | As a founder, I can leave and resume setup. | Server-persisted progress and stages. | `getProgress` | P0 | Existing |
| UI-06.5 | As a founder, I see my first campaign/publication recognised. | `first_campaign` and `activation` milestones. | Onboarding progress | P1 | Partial (API only) |
| UI-06.6 | As a founder, I get a first strategy and campaign. | Plan with actionable next step. | Agents / strategy | P0 | Existing |

## EPIC UI-07 — Dashboard

| ID | Story | Value / UI intent | Dependencies | Priority | Status |
| --- | --- | --- | --- | --- | --- |
| UI-07.1 | As a founder, I know what needs me first. | “Next moves” ordered queue with fig dot and count. | Dashboard queries | P0 | Existing |
| UI-07.2 | As a founder, I see goal progress honestly. | Task completion, objective, deadline, status. | Goals | P0 | Existing |
| UI-07.3 | As a founder, I see real numbers only. | Visits/signups/approvals with true zeros and deltas. | Metric events | P0 | Existing |
| UI-07.4 | As a founder, I can act from the dashboard. | Review, retry, create content, start cycle. | Existing routes | P0 | Existing |
| UI-07.5 | As a new founder, I get a guided start instead of zeros. | Day-zero launch path and one primary action. | `LaunchPath` | P0 | Existing |

## EPIC UI-08 — Product intelligence

| ID | Story | Value / UI intent | Dependencies | Priority | Status |
| --- | --- | --- | --- | --- | --- |
| UI-08.1 | As a founder, I can review the product snapshot. | Profile fields, sources, last analysis. | `/app/product` | P0 | Existing |
| UI-08.2 | As a founder, I know what is inferred vs confirmed. | Uncertainty/source labels. | Profile review | P0 | Existing |
| UI-08.3 | As a founder, I can regenerate without losing edits. | Explicit regenerate action and preserved values. | Analysis API | P1 | Partial |

## EPIC UI-09 — Campaigns

| ID | Story | Value / UI intent | Dependencies | Priority | Status |
| --- | --- | --- | --- | --- | --- |
| UI-09.1 | As a founder, I can create a campaign with objective and channels. | Guided creation, validation. | `/api/campaigns` | P1 | Existing |
| UI-09.2 | As a founder, I can see campaign progress and relationships. | Status, content counts, next scheduled action. | Campaign queries | P1 | Existing |
| UI-09.3 | As a founder, I can cancel or duplicate safely. | Confirmation and lifecycle guards. | Campaign APIs | P1 | Existing |

## EPIC UI-10 — Content Studio

| ID | Story | Value / UI intent | Dependencies | Priority | Status |
| --- | --- | --- | --- | --- | --- |
| UI-10.1 | As a founder, I can write and edit channel-native content. | Editor with channel context and save state. | Content APIs | P0 | Existing |
| UI-10.2 | As a founder, I can generate variants without losing my edit. | Explicit generation, progress, preserved draft. | Agent runtime | P1 | Partial |
| UI-10.3 | As a founder, I can compare platform previews. | Verified platform constraints only. | Provider specs | P1 | Planned |
| UI-10.4 | As a founder, I can submit for approval and see the gate. | Status transition, edit resets approval. | State machine | P0 | Existing |
| UI-10.5 | As a mobile founder, I can review and approve content. | Single-column editor, sticky action. | Responsive work | P1 | Planned |

## EPIC UI-11 — Calendar

| ID | Story | Value / UI intent | Dependencies | Priority | Status |
| --- | --- | --- | --- | --- | --- |
| UI-11.1 | As a founder, I can see scheduled and published items by date. | Month/week/list views with status distinctions. | Publications | P1 | Existing |
| UI-11.2 | As a founder, I cannot confuse draft with scheduled. | Distinct labels and colours + text. | Status vocabulary | P0 | Existing |
| UI-11.3 | As a founder, I can reschedule reliably. | Drag-and-drop only if atomic server update. | Publication API | P2 | Planned |
| UI-11.4 | As a founder, I see times in my workspace timezone. | Timezone selector/annotation. | Workspace TZ | P1 | Partial |

## EPIC UI-12 — Approval center

| ID | Story | Value / UI intent | Dependencies | Priority | Status |
| --- | --- | --- | --- | --- | --- |
| UI-12.1 | As a founder, I see every decision waiting on me in one queue. | Content, strategy and gates grouped. | `/app/approvals` | P0 | Existing |
| UI-12.2 | As a founder, I can approve or reject with a reason. | Recorded decision, exact version. | Approval APIs | P0 | Existing |
| UI-12.3 | As a founder, editing approved copy re-opens the gate. | Explicit warning and reset. | State machine | P0 | Existing |

## EPIC UI-13 — Distribution center

| ID | Story | Value / UI intent | Dependencies | Priority | Status |
| --- | --- | --- | --- | --- | --- |
| UI-13.1 | As a founder, I know which accounts are connected. | Connection state, provider, last sync. | SocialFlow | P0 | Partial (unverified) |
| UI-13.2 | As a founder, I see publication failures and fixes. | Failed queue, reason, retry when safe. | Publishing APIs | P0 | Existing |
| UI-13.3 | As a founder, I can export/manual-publish honestly. | Export copy + recorded live URL. | Manual publish | P0 | Existing |
| UI-13.4 | As a founder, I am never shown a fake connection. | Disabled provider state everywhere. | `SOCIALFLOW_VERIFIED` | P0 | Existing |

## EPIC UI-14 — Agent experience

| ID | Story | Value / UI intent | Dependencies | Priority | Status |
| --- | --- | --- | --- | --- | --- |
| UI-14.1 | As a founder, I can see what agents did and why. | Task history, summaries, tool outcomes. | Agent activity | P1 | Existing |
| UI-14.2 | As a founder, I can see blocked tasks and recover. | Error, goal link, next action. | Tasks API | P0 | Existing |
| UI-14.3 | As a founder, I am not shown chain-of-thought. | Summaries and evidence only. | Runtime | P0 | Existing |
| UI-14.4 | As a founder, I know when an agent is not running. | Real status, no decorative “autonomous” badge. | Runtime | P0 | Existing |

## EPIC UI-15 — Analytics and recommendations

| ID | Story | Value / UI intent | Dependencies | Priority | Status |
| --- | --- | --- | --- | --- | --- |
| UI-15.1 | As a founder, I can see funnel outcomes. | Visits → signups → activated with definitions. | Metrics | P0 | Existing |
| UI-15.2 | As a founder, I know what is unavailable. | Dashes and “not measured”, no invented percentages. | Metrics | P0 | Existing |
| UI-15.3 | As a founder, I get evidence-backed recommendations. | What, why, evidence, next test. | Recommendations | P1 | Existing |
| UI-15.4 | As a founder, I can compare campaigns/channels. | Clear charts, date ranges, source labels. | Analytics | P2 | Partial |

## EPIC UI-16 — Notifications

| ID | Story | Value / UI intent | Dependencies | Priority | Status |
| --- | --- | --- | --- | --- | --- |
| UI-16.1 | As a founder, I see attention counts in the shell. | Approvals, failures, broken connections, spot checks. | Shell | P0 | Existing |
| UI-16.2 | As a founder, I get a durable notice after an action. | Local notices today; shared toast is missing. | Toast primitive | P2 | Partial |
| UI-16.3 | As a founder, I can control email digests. | Settings toggles, unsubscribe. | Email | P2 | Existing |

## EPIC UI-17 — Settings and permissions

| ID | Story | Value / UI intent | Dependencies | Priority | Status |
| --- | --- | --- | --- | --- | --- |
| UI-17.1 | As a founder, I can manage account and workspace settings. | Grouped settings with save feedback. | Settings APIs | P1 | Existing |
| UI-17.2 | As an owner, I can manage members and roles. | Role list, guarded actions. | Org APIs | P1 | Existing |
| UI-17.3 | As a member, I cannot see actions I lack permission for. | Server-checked capabilities in UI. | `orgCan` | P0 | Existing |

## EPIC UI-18 — Responsive and accessibility

| ID | Story | Value / UI intent | Dependencies | Priority | Status |
| --- | --- | --- | --- | --- | --- |
| UI-18.1 | As a mobile user, every core journey works at 390 px. | Single-column layouts, drawer nav. | Responsive | P0 | Partial |
| UI-18.2 | As a keyboard user, every control is reachable and visible. | Focus ring, tab order, skip link. | Primitives | P0 | Partial (no audit) |
| UI-18.3 | As a screen-reader user, controls and status are announced. | Labels, roles, live regions. | Components | P0 | Partial |
| UI-18.4 | As a low-vision user, text survives 200% zoom. | No clipping or fixed-height traps. | CSS | P0 | Partial |
| UI-18.5 | As a reduced-motion user, nothing pulses or floats. | Media query coverage. | CSS/JS | P0 | Existing |
| UI-18.6 | As a QA engineer, I can catch visual regressions. | Playwright + axe smoke suite. | Tooling | P1 | Planned |

## Dependency notes

- UI-03.3 depends on `app-nav.ts` route ownership; adding a route must update that file or the switch
  helper will fall back to `/app`.
- UI-06.5 depends on onboarding milestone writes, now implemented for `first_campaign` and `activation`.
- UI-11.3 and UI-07.4 depend on atomic server endpoints; do not ship optimistic drag-and-drop.
- UI-13.1 and UI-15.4 are blocked on verified SocialFlow.ai access.
- UI-18.6 requires adding Playwright/axe as dev dependencies; not done to avoid unrequested tooling.
