# Banyan — Interaction Specification

## 1. Global rules

- Every interactive element is a real `button` or `a`, reachable by keyboard.
- Focus is always visible; never remove the global outline without an equivalent.
- Hover never moves layout; borders and backgrounds change, cards do not jump.
- A destructive or irreversible action names its consequence and requires an explicit confirmation.
- Async actions disable their control and show a present-tense label (“Publishing…”, not “Submit”).
- Every error is `role="alert"` or an inline message tied to its field; never a silent failure.
- A success that matters beyond the current view is announced in a `role="status"`.

## 2. Component states

| Component | Hover | Focus | Active | Disabled | Loading | Error |
| --- | --- | --- | --- | --- | --- | --- |
| Primary button | forest background | 2 px outline / ring | scale 0.98 | 45% opacity, no scale | label changes + disabled | inline error below |
| Secondary button | border/bark step | ring | scale 0.98 | same | same | same |
| Ghost | bark 6% wash | ring | scale 0.98 | same | same | same |
| Input | border step | forest ring 4 px | — | 50% opacity | — | clay border + message |
| Nav row | bark 5% wash | inset outline | — | — | — | attention dot |
| Card link | border forest 30% | ring | — | — | — | — |
| Badge | — | — | — | — | — | colour + text |

## 3. Product switcher

- Trigger names the active product and its detail; `aria-haspopup="listbox"`, `aria-expanded`.
- Open focuses the search field.
- ArrowDown/ArrowUp move focus through visible options with wrap-around; Home/End jump.
- Escape closes and returns focus to the trigger.
- Clicking outside closes.
- Selecting the active product closes without a request.
- Selecting another product posts to `/api/session/product`, closes, shows a notice, preserves the
  product-scoped section, and refreshes server data.
- Failure keeps the list open and shows the server message in clay.
- While switching, options are disabled and the trigger remains focusable.

## 4. Mobile drawer

- Opens from the header; `role="dialog"`, `aria-modal="true"`.
- Focus moves to the close button after 30 ms.
- Page scroll is locked; Escape closes.
- On close, focus returns to the element that opened it.
- Navigation closes the drawer automatically.

## 5. Command palette

- `Ctrl/⌘ K` toggles from any page.
- Input owns focus; active option announced via `aria-activedescendant`.
- Arrow keys change the active option, Enter opens it, Escape closes.
- Grouped destinations and quick actions are searchable by label and keywords.
- No result shows an honest empty message.

## 6. Approvals and publishing

- Approve is a recorded decision tied to the exact content version.
- Editing approved content returns it to review; the UI must say so before saving.
- Publish controls are disabled or explain the exact missing prerequisite (connection, approval,
  verification, credits).
- Status transitions are shown as states, not optimistic success: scheduled → publishing → published
  only after confirmation; manual publication is labelled “recorded manually.”
- Retry is offered only for retryable failures; permanent failures explain the fix.

## 7. Forms

- Labels always visible; placeholders are examples, not labels.
- Required fields marked with an asterisk and `required`.
- Validate on submit; keep the user’s input on error.
- Explain why sensitive or unusual information is requested.
- Save onboarding progress server-side; back navigation preserves entered values.

## 8. Motion

- Hover/press: 150 ms.
- Palette/drawer entrance: 160–180 ms.
- Landing reveals: 700 ms, once.
- Hero/landscape motion: slow, bounded, paused offscreen where implemented.
- `prefers-reduced-motion: reduce`: no entrance animations, no pulses, static hero composition.
- Motion never blocks input and never delays navigation.

## 9. Copy rules

- Verbs over nouns: “Review strategy”, not “Strategy review”.
- Name the object: “3 posts awaiting approval”, not “3 items”.
- Say what happened: “SocialFlow.ai rejected the post: …”, not “Something went wrong”.
- Never imply success before confirmation.
- Do not use “autonomous” for behaviour that still requires a human gate.
