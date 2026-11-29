# Banyan — Design System

Source of truth: `src/app/globals.css` (`@theme` block) and `src/components/ui.tsx`. The historical
token API is preserved so existing pages stay coherent.

## 1. Colour

| Token | Value | Role |
| --- | --- | --- |
| `ivory` | `#f7f4ec` | Warm bone paper; default body canvas. |
| `ivory-deep` | `#eee9dd` | Sunken paper, quiet bands. |
| `paper` | `#ffffff` | Landing canvas, cards, raised sheets. |
| `canvas` | `#f6f7f5` | App working surface. |
| `mist` | `#f2f6f1` | Tinted landing bands. |
| `forest` | `#23523f` | Primary green: links, active nav, positive accent. |
| `forest-deep` | `#0e2a21` | Canopy ink: headings, primary buttons, rail. |
| `moss` | `#47765f` | Young growth / secondary positive. |
| `bark` | `#4a544c` | Hairlines at 10–25% opacity; muted ink. |
| `charcoal` | `#16211b` | Body text. |
| `charcoal-soft` | `#59655d` | Secondary body text. |
| `sage` | `#d4e2d5` | Avatar and selection wash. |
| `fig` | `#b88a33` | **Human decision waiting.** Sparingly. |
| `fig-deep` | `#8e691e` | Fig text on light surfaces. |
| `clay` | `#96392b` | **Failure, danger, degradation only.** |
| `muted` | `#69726b` | Metadata and captions (4.5:1 on bone). |
| `rail` | `#0e2a21` | Reserved dark surface; current shell uses white with forest ink. |
| `rail-ink` / `rail-muted` | `#a9bdb0` / `#7f978a` | Text and icons on dark surfaces. |

Rules:

- Green is action and positive state, not decoration.
- Fig-gold appears only for a decision or human gate.
- Clay appears only for failure, danger or degradation.
- Status is never colour-only: every badge carries a text label.
- Borders use `bark` at 8–25% opacity; avoid pure grey borders.

## 2. Typography

| Role | Family | Size / treatment |
| --- | --- | --- |
| Display (landing) | Sans (Inter via `.landing`) | `clamp`-like 44–68 px, 640 weight, `-0.045em`, 1.04 line-height |
| H1 (app) | Serif | 28–32 px, 1.15, forest-deep |
| H2 (section) | Sans medium / serif for editorial bands | 16–20 px |
| H3 (card) | Sans medium | 14–16 px |
| Body | Sans | 14–17 px, relaxed leading |
| Small | Sans | 13 px |
| Micro | Sans / mono | 11–12 px, tabular numerals for metrics |

- App serif: Charter / Iowan Old Style / Palatino / Georgia.
- App sans: Inter with Avenir Next and Segoe UI fallbacks.
- Numbers: `.num` enables tabular figures wherever values are compared.
- Headlines use `text-wrap: balance`.

## 3. Spacing

Tailwind’s 4 px scale. Recurring decisions:

- Page gutter: `px-4` mobile, `sm:px-6`, `lg:px-8`.
- Max content width: 1440 px in the app; 1152 px (`max-w-6xl`) on the landing page.
- Card padding: 24 px (`p-6`); compact data cells 12–20 px.
- Section rhythm: 32–112 px depending on surface; landing sections 80–112 px.
- Stack gap: 4, 8, 12, 16, 24 px. Avoid arbitrary values unless optically necessary.

## 4. Radius and elevation

| Element | Radius | Elevation |
| --- | --- | --- |
| Primary button | 8 px (`rounded-lg`) | none; colour change on hover |
| Landing CTA | 12 px (`rounded-xl`) | none |
| Input | 8 px | none; 4 px focus ring |
| Card | 16 px (`rounded-2xl`) | `card-shadow`: 1 px, 5% ink |
| Modal / palette | 16 px | `card-shadow-lg` |
| Badge | 6 px | none |
| Avatar | full | none |

One intentional grammar split: landing uses the `rooted` 2 px left rule as an editorial device; the app
interior removes it inside `.app-canvas` and uses whole rounded sheets.

## 5. Component conventions

- Buttons: `primary` (forest-deep), `secondary` (white + hairline), `ghost`, `danger` (clay text/border).
  Heights 32/36 px; `active:scale-[0.98]`; disabled 45% opacity and no scale.
- Inputs: 40 px, white, 1 px hairline, forest focus ring at 10%.
- `Field` wires label, required marker, hint and control id; clickable label.
- Badges are text-first; `StatusBadge` maps every domain status to a semantic variant.
- `Card` is a white sheet; do not nest cards more than one level.
- `EmptyState` explains the situation and offers a door; it never shows fake data.
- `Loading` is a labelled `role="status"`; `ErrorNote` is `role="alert"`.

## 6. Motion

| Purpose | Duration / easing |
| --- | --- |
| Colour / border hover | 150 ms, `cubic-bezier(0.22,1,0.36,1)` |
| Button press | 150 ms, scale 0.98 |
| Palette entrance | 180 ms rise + 0.985 scale |
| Landing reveal | 700 ms opacity + 18 px rise |
| Vascular / hero motion | continuous but slow; paused offscreen where implemented |

All non-essential motion is disabled under `prefers-reduced-motion: reduce`, and scroll reveals are
visible when scripting is unavailable.

## 7. Iconography

Lucide, 16 px in nav and buttons, 18–20 px in section headers, 1.5 px stroke inside `.app-canvas`.
Icons that carry meaning get an accessible name; decorative icons get `aria-hidden="true"`.

## 8. Focus

Global `:focus-visible`: 2 px forest outline, 2 px offset, 4 px radius. Rail rows use an inset outline
so the focus ring is not clipped. The skip link is visible on focus at the top of the app.
