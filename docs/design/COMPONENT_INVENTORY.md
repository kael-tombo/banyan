# Banyan — Component Inventory

Only components that exist in the repository are listed. “State” records what is implemented, not what
would be nice to have.

## 1. Foundation

| Component | Path | State |
| --- | --- | --- |
| Design tokens | `src/app/globals.css` | Complete: colour, type, elevation, motion, scrollbars, reduced motion |
| Button / LinkButton | `src/components/ui.tsx` | Complete: primary, secondary, ghost, danger; sm/md; disabled; focus |
| Input / Textarea / Select | `src/components/ui.tsx` | Complete: focus ring, disabled, placeholder |
| Field | `src/components/ui.tsx` | Complete: label association, required, hint |
| Card | `src/components/ui.tsx` | Complete: flat and `flush` |
| Badge / StatusBadge | `src/components/ui.tsx` | Complete: text-first semantic variants |
| EmptyState | `src/components/ui.tsx` | Complete: title, body, optional action/icon |
| Loading | `src/components/ui.tsx` | Complete: labelled status, spinner |
| ErrorNote | `src/components/ui.tsx` | Complete: `role="alert"` |
| PageHeader | `src/components/ui.tsx` | Complete: eyebrow, title, description, actions |
| SectionHeader | `src/components/ui.tsx` | Complete |
| TabBar | `src/components/ui.tsx` | Complete: link-based tabs, `aria-current` |
| BanyanMark | `src/components/BanyanMark.tsx` | Complete: colour/white variants |
| Reveal | `src/components/Reveal.tsx` | Complete: scroll reveal, reduced-motion safe |

## 2. Navigation and shell

| Component | Path | State |
| --- | --- | --- |
| AppShell | `src/components/AppShell.tsx` | Complete: desktop rail, mobile drawer, skip link, focus restore, attention badges, credits, breadcrumbs |
| Navigation model | `src/components/app-nav.ts` | Complete: groups, destinations, quick actions, attention mapping |
| ProductSwitcher | `src/components/ProductSwitcher.tsx` | Complete: search, grouped list, create product, switch, notices/errors; keyboard roving focus and context preservation added |
| CommandPalette | `src/components/CommandPalette.tsx` | Complete: ⌘/Ctrl-K, arrows, active descendant, actions and pages |
| SiteNav | `src/components/SiteNav.tsx` | Complete: day/night landing tones, mobile menu |
| VerifyEmailBanner | `src/components/VerifyEmailBanner.tsx` | Complete |

## 3. Marketing

| Component | Path | State |
| --- | --- | --- |
| HeroCycle | `src/components/landing/HeroCycle.tsx` | Complete |
| VascularTree | `src/components/landing/VascularTree.tsx` | Complete: canvas hero, static fallback, reduced motion |
| CycleWalkthrough | `src/components/landing/CycleWalkthrough.tsx` | Complete: seven-stage scroll narrative |
| CycleRecord | `src/components/landing/CycleRecord.tsx` | Complete |
| BuildPlanForm | `src/components/landing/BuildPlanForm.tsx` | Complete: URL intake CTA |
| FragmentedDistribution | `src/components/landing/landscape/*` | Complete |
| DistributionLandscape | `src/components/landing/landscape/DistributionLandscape.tsx` | Complete: bounded DOM, reduced motion |

## 4. Product surfaces

| Component | Path | State |
| --- | --- | --- |
| LaunchPath | `src/components/LaunchPath.tsx` | Complete: onboarding journey steps |
| CommandChat | `src/components/CommandChat.tsx` | Complete: persisted conversation, proposals |
| PublicationState | `src/components/PublicationState.tsx` | Complete: status vocabulary |
| ProductSwitcher / OpenProduct | `src/app/app/organization/open-product.tsx` | Complete |
| Sparkline / VisitsChart | `src/components/Sparkline.tsx`, `VisitsChart.tsx` | Complete: real series, true zeros |
| ProviderLogo | `src/components/ProviderLogo.tsx` | Complete |
| AccountEmailForms | `src/components/AccountEmailForms.tsx` | Complete |
| AuthForm | `src/components/AuthForm.tsx` | Complete |

## 5. Shared patterns implemented ad hoc

These recur but are not extracted; extraction would be justified only when a third use appears:

- Metric strip cell (`dashboard`, `organization`).
- Attention/fig dot (duplicated in shell and dashboard).
- Recommendation/evidence list.
- Campaign/content status rows.
- Calendar cells.
- Date-range tabs.

## 6. Missing components (documented, not built)

| Need | Why |
| --- | --- |
| Toast system | Notices are local to components; cross-page success needs a shared live region. |
| Dialog primitive | Only the command palette and mobile drawer implement modal behaviour. |
| Data table primitive | Organization and other tables repeat header/row classes. |
| Multi-select | Channels are currently simple toggles. |
| Date picker | Native date inputs; no timezone-aware picker. |
| Chart primitive | VisitsChart is bespoke; no shared axis/tooltip contract. |
| Skeleton | Loading is textual/spinner; no layout-preserving skeleton. |
