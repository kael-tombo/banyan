# Banyan — UI/UX Design Audit

Date: 2026-11-29 · Scope: `src/app`, `src/components`, `src/app/globals.css`
Method: source inspection of every route, shell and shared primitive; no fabricated usage data.

## 1. Verdict

Banyan is not an unstyled MVP. It already has a deliberate identity — “Banyan Studio” — with a warm
paper canvas, forest ink, fig-gold reserved for human decisions, an editorial serif for headlines, a
white operational shell and a landing page built around a vascular-tree metaphor. The right move is
refinement and gap-closing, not a visual rewrite.

The strongest existing decisions:

- **One signature:** fig dots mark what waits on a human; clay marks degradation. This is used
  consistently in the rail, dashboard, approvals and onboarding.
- **Honest language:** zeros are said to be zero, missing data is named, publishing is never described
  as confirmed before the provider or founder confirms it.
- **Landing narrative:** problem → seven-stage cycle → evidence → boundaries → CTA, with a custom
  animated vascular hero, not a stock SaaS template.
- **Shell accessibility:** skip link, focus restoration in the mobile drawer, Escape handling, labelled
  navigation, `aria-current`, reduced-motion rules and a keyboard-driven command palette.
- **Token discipline:** colours, fonts, elevation and motion live in `globals.css`; most pages compose
  shared primitives from `src/components/ui.tsx`.

## 2. Defects found and fixed in this pass

| # | Severity | Finding | Evidence | Resolution |
| --- | --- | --- | --- | --- |
| 1 | High | Switching products always navigated to `/app`, discarding the founder’s section. | `ProductSwitcher.switchTo` called `router.push("/app")`. | Added `productSwitchPath()`; section roots are preserved, record and organization/system paths fall back to `/app`. Tested in `tests/product-switch-path.test.ts`. |
| 2 | High | The product listbox was mouse-only and used `role="option"` on an `li` that contained a button. | `ProductSwitcher.tsx` had no arrow-key handling. | Roving focus with ArrowUp/ArrowDown/Home/End, Escape returns focus to the trigger, and `role="option"` now sits on the interactive button with `aria-selected`. |
| 3 | Medium | No design documentation existed, so token and interaction decisions were tribal knowledge. | `docs/design/` absent. | Added this audit and the accompanying system, IA, interaction, responsive, inventory and roadmap documents. |
| 4 | Medium | Mobile drawer renders every destination in one long scroll; setup groups are not collapsible there. | `AppShell` mobile branch mapped all `NAV_GROUPS` items. | Fixed in the post-report pass: mobile now uses the same collapsible group headers, chevrons and attention dots as desktop. |
| 5 | Medium | No automated visual, component or accessibility regression suite. | Tests are unit/integration only; no DOM test dependency. | Documented as a gap; verification remains typecheck, build, unit tests and manual browser review. |
| 6 | Low | The landing hero copy differs from the generic master-prompt copy. | Existing: “You build it. Banyan gets it out.” | Kept deliberately. It is specific to the actual product (a distribution cycle for founders who ship) and avoids claiming channels or autonomy the product does not have. |
| 7 | Low | Dense dashboard at 1024 px; the twelve-column grid becomes one column below `lg`. | `src/app/app/page.tsx` | Usable but untested at 1024 px in this pass; queued for responsive verification. |
| 8 | High | At 390 px the launch-path step description shared a row with the number and title, squeezing copy into a narrow strip and misaligning actions. | `LaunchPath.tsx` used `flex gap-3` on mobile. | Fixed: steps stack vertically on mobile, description aligns under the title, five-column layout preserved at `md+`. Verified in the 390 px capture. |

## 3. Deliberate deviations from the master prompt

The prompt describes a generic “AI distribution and growth OS” with campaigns, ten onboarding steps,
seven agents and broad channel support. The implementation is narrower and more truthful:

- The core object is a **cycle**, not a campaign. Campaigns exist but are not the primary journey.
- Live output is **LinkedIn and X**; short video is a script plus manual handoff.
- Publishing is **SocialFlow.ai or manual/export**, and is disabled until a live smoke test passes.
- Onboarding defaults to **one cycle intake**, with the detailed setup available at
  `/onboarding?mode=detailed`. Ten mandatory steps would slow time-to-value.
- Copy about “autonomous” distribution is intentionally absent until that level is real.

A design document that contradicts the product’s actual capability would be worse than one that
narrows the vision honestly.

## 4. Screen-by-screen state

| Surface | State | Notes |
| --- | --- | --- |
| Landing (`/`) | Strong | Custom vascular hero, problem, cycle walkthrough, evidence, trust, final CTA; reduced-motion safe. |
| Auth (`/login`, `/signup`, reset) | Good | Consistent paper surfaces and error notes; not visually re-audited in this pass. |
| Onboarding (default intake) | Strong | Product URL → scan review → first cycle; progress persisted server-side. |
| Onboarding (detailed wizard) | Good | Multi-step, resumable, stage rail; ends at the plan rather than every requested step. |
| App shell | Strong | Clear active product, grouped IA, attention counts, command palette, mobile drawer. |
| Dashboard | Strong | Answers what needs attention, goal progress, real numbers, recommendations, activity; honest zeros. |
| Approvals | Good | Human gate, edit resets approval; dense but task-focused. |
| Campaigns / Content / Calendar | Good | Real APIs, status vocabulary, empty states. Calendar drag-and-drop is not claimed. |
| Publishing / Connections | Honest | Provider-disabled state is explicit; no fake connected accounts. |
| Agents / Analytics / Experiments | Partial | Real data where recorded; some capabilities depend on unverified provider/model access. |
| Organization overview | Strong | Portfolio table with per-product attention, credits, and explicit dashes for unmeasured values. |

## 5. Remaining UX risks

1. **No visual regression safety net.** Tailwind class changes can silently break layouts.
2. ~~**Mobile navigation depth.** Twenty-plus links in one drawer is a long scan; grouping could collapse.~~ Fixed: groups collapse in the drawer.
3. **Trust at the publish boundary.** The provider-disabled state is honest but needs to be unmistakable
   on every publish affordance, not only Connections.
4. **Onboarding completion semantics.** `activation` now fires on a confirmed publication; the dashboard
   does not yet celebrate it or explain the next milestone.
5. **Date/time confidence.** Calendar and scheduled times rely on workspace timezone display; verify DST
   and cross-timezone rendering before claiming calendar completeness.

## 6. Recommended next pass

Fix the mobile drawer grouping, add Playwright + axe smoke coverage for the five core journeys, then
run a 360/390/768/1024/1440/1920 visual review and attach screenshots to the final report.
