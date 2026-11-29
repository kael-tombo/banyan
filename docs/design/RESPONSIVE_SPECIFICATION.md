# Banyan — Responsive Specification

## 1. Breakpoints

Tailwind defaults, used consistently:

| Name | Min width | Primary effect |
| --- | --- | --- |
| base | 0 | Single column, drawer navigation, 16 px gutter |
| `sm` | 640 | Inline search/credits/attention, two-column stats |
| `md` | 768 | Persistent 256 px rail, desktop breadcrumb, drawer removed |
| `lg` | 1024 | 12-column dashboard, multi-column bands |
| `xl` | 1280 | Wider landing hero type, no structural change |
| 2xl | 1536 | Content capped at 1440 px; no further stretch |

Target review widths: **360, 390, 768, 1024, 1440, 1920**.

## 2. Application shell

- **Desktop (`md+`):** fixed 256 px white rail; content offset by `md:pl-[256px]`; sticky 56 px header;
  main capped at 1440 px with 16/24/32 px gutters.
- **Mobile (`<md`):** hamburger opens a drawer up to 320 px wide (88% viewport); full-height scroll;
  page scroll locked; logo and search visible in the header.
- Rail groups are collapsible on desktop; the mobile drawer currently renders every group expanded.
- Attention counts and credits collapse to icons/links at `sm`; no control is removed without an
  equivalent reachable in the drawer.

## 3. Page patterns

| Pattern | Desktop | Tablet | Mobile |
| --- | --- | --- | --- |
| Dashboard | 8/4 split for next moves + goal; 4-stat strip | single column below `lg`; stats 2×2 | one column; full-width actions |
| Portfolio table | full table with horizontal scroll | horizontal scroll | horizontal scroll, sticky first column desirable (not implemented) |
| Content editor | library / editor / assistance | two panes, assistance below | single column with tabs (target) |
| Calendar | month grid | week/list | list/day (target; current calendar is not claimed drag-and-drop) |
| Analytics | charts + tables side by side | stacked | stacked, horizontal scroll for wide tables |
| Campaigns | cards/list + detail tabs | stacked | list-first, filters in a sheet (target) |
| Onboarding | centered 5xl frame, step rail | same, narrower | single column, progress remains visible |
| Landing | split hero; multi-column bands | stacked hero | stacked, static hero composition |

## 4. Typography and touch

- No body text below 13 px; micro metadata 11–12 px only for non-essential labels.
- Minimum touch target 40×40 px for primary controls; 36 px only for dense desktop rows.
- Buttons and inputs are at least 36 px high on mobile; primary actions 44 px recommended.
- Long emails, URLs and titles truncate with `title` or wrap; no horizontal page overflow.
- Tables scroll inside a labelled container, never the page.

## 5. Content and media

- The landing hero canvas scales with its container and has a static fallback.
- Charts use the container width; no fixed pixel canvas on mobile.
- Images and cards never set fixed heights that clip text at 200% zoom.
- `prefers-reduced-motion` and 200% text zoom are required review states.

## 6. Verification status

- Source inspection: complete for shell, dashboard, landing and shared primitives.
- Automated viewport tests: **not present**.
- This pass did not exhaustively test all six widths or all 26 app routes. Do not treat the table above
  as proof; it is the intended contract for the next QA pass.

## 7. Known responsive risks

1. Mobile drawer length (20+ links).
2. Dense campaign/content editors at 768 px.
3. Calendar month grid at 390 px.
4. Portfolio table first-column context while horizontally scrolled.
5. Long attention labels in the header at 640–700 px.

## 8. Verified in this pass

- Dashboard at 390 px: launch-path steps now stack correctly (fixed in `LaunchPath.tsx`).
- Dashboard at 1440 px: rail, launch path, next moves, goal card and metrics strip render without overflow.
- Landing at 1024 px: split hero and approval card fit without clipping.
- Product switcher at 1440 px: ArrowDown focuses the option, Escape returns focus to the trigger.

Not verified: 360, 768, 1920, all other routes, 200% zoom, axe.
