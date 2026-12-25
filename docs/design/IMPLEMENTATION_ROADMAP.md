# Banyan — Design Implementation Roadmap

## Phase 0 — Experience audit

**Status: complete for this pass.** Source-level audit of all routes, shell, landing, shared primitives,
navigation model and responsive rules. Defects recorded in `DESIGN_AUDIT.md`.
Remaining: browser review at six widths and axe scan (not run).

## Phase 1 — Design system

**Status: existing, documented.** Tokens, typography, spacing, radii, elevation, focus and reduced motion
already live in `globals.css`. Shared primitives exist in `ui.tsx`. This pass adds documentation and no
token changes, because a palette rewrite would churn the entire application without user value.

Next: extract a Dialog primitive and a Toast live region; add a skeleton only where layout shift is real.

## Phase 2 — Application shell

**Status: strong, two defects fixed.**
- Fixed: product switching now preserves product-scoped sections instead of always resetting to `/app`.
- Fixed: product listbox now supports ArrowUp/ArrowDown/Home/End/Escape with correct option roles.
- Existing: skip link, drawer focus management, command palette, attention counts, credits, breadcrumbs.

Next: verify the new collapsible mobile drawer at 390 px with a live database; add a visible “current product” label to record pages.

## Phase 3 — Landing page

**Status: existing and distinctive.** Vascular hero, problem landscape, seven-stage cycle, evidence and
boundaries, trust section, final CTA; reduced-motion-safe. No rewrite performed.

Next: measure hero animation cost on a mid-range phone; add a static poster for slow devices if needed.

## Phase 4 — Onboarding

**Status: existing, two paths.** Default first-cycle intake optimises time-to-value; detailed wizard is
available at `/onboarding?mode=detailed`. Progress is persisted and milestones now fire on real actions
(`first_campaign`, `activation`).

Next: surface completed milestones in the wizard/dashboard and test interrupted-session recovery.

## Phase 5 — Core operating experience

**Status: existing, refined incrementally.**
- Dashboard: command center with next moves, goal progress, honest metrics, recommendations, activity.
- Campaigns, content, calendar, approvals, publishing: real APIs and states.
- Organization: portfolio table with per-product attention and explicit unmeasured dashes.

Next: calendar at mobile widths; content editor three-pane layout at 768 px; approval bulk actions only
if the API supports an atomic, auditable decision.

## Phase 6 — Intelligence experience

**Status: partial.**
- Agent activity and cycle tasks are task-oriented and grounded in recorded runs.
- Analytics and recommendations show evidence or say “not enough data.”
- A separate seven-agent gallery is deliberately not built; it would imply capabilities the runtime
  does not expose as independent agents.

Blocked: live model verification (quota) and SocialFlow metrics.

## Phase 7 — Responsive and accessibility

**Status: partial.** Source-level rules are documented; focus, labels, skip link and reduced motion are
implemented. No automated axe/Playwright coverage; no six-width visual sign-off.

Next: add Playwright + axe smoke tests for login, onboarding, dashboard, approvals and product switching.

## Phase 8 — Final quality review

**Status: in progress.** Typecheck and unit tests run after the switcher change. Screenshots of landing
and authenticated dashboard are captured for the final report. Full route-by-route review remains.

## Priority order

1. P0 — publishing-prerequisite clarity on every publish control.
2. P1 — Playwright/axe smoke suite.
4. P1 — 360/390/768/1024/1440/1920 visual review.
5. P1 — onboarding milestone celebration.
6. P2 — shared dialog/toast/table primitives.
7. P2 — calendar mobile redesign.

## Explicit non-goals

No stack rewrite, no component library migration, no second social provider, no invented analytics, no
decorative agent gallery, no dark-mode default.
