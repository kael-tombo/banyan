# Banyan — Credit and Usage Model

## 1. Principle

A credit is a **unit of billable AI work**, not a token. The customer sees an estimate before the action, the
system holds credits before starting, settles only for work produced, and releases the hold on failure.

This is already implemented in `src/lib/credits`: `reserve`, `settle`, `release`, `refund`, `grant`,
`adjust`, with idempotency keys and transactional locking. Since 2026-12-14
every grant is a batch with its own expiry (`src/lib/credits/batches.ts`).

**Current state vs proposal:** the code grants **50 credits once per organization** (`STARTER_GRANT`), then
**25 a month** from the following month unless a paid plan is active (`FREE_MONTHLY_CREDITS`). A paid invoice
grants the plan's credits. Plan limits are not enforced. The allowances in §4 are proposed
pricing targets, not current entitlements.

## 2. Current consumption

| Operation | Credits | Status |
| --- | ---: | --- |
| Draft run base | 1 | Implemented |
| Each draft | 1 | Implemented |
| Each extra channel | 1 | Implemented |
| Workflow draft (single) | current constant | Implemented |
| Strategy generation | Not charged | Gap |
| Rewrite/expand | Not charged | Gap |
| Research/analysis | Not charged | Gap |

A typical two-channel, three-draft run costs **5 credits**. The plan must define a full-cycle allowance once
strategy and analysis are metered.

## 3. Proposed customer-facing schedule

| Operation | Credits | Notes |
| --- | ---: | --- |
| Strategy for one product | 5 | Includes channel/angle/KPI proposal |
| Draft run: base | 2 | One channel set |
| Each draft | 2 | Channel-native asset |
| Each extra channel in the run | 2 | Cross-channel adaptation |
| Rewrite / shorten / change tone | 1 | Per asset |
| Deep performance analysis | 3 | Only when data exists |
| Full cycle (strategy + 3 drafts, 2 channels) | 15 | 5 strategy + 2 base + 6 drafts + 2 extra channel |
| Failed run | 0 | Hold released |
| Template/fallback output | 0 | Not model work |

If the current implementation remains at 5 credits/cycle, plans can include more cycles; but the price book
should be modeled on **15–20 credits per full cycle** to avoid undercharging when strategy/research are metered.
The proposed schedule above totals **15**, not 17; 15 is the modeling base.

## 4. Plan allowances (proposed)

| Plan | Credits/mo | Full cycles at 15 | Overage |
| --- | ---: | ---: | --- |
| Free | 25 | ~1.7 | None; upgrade |
| Starter | 150 | 10 | $10/100 |
| Pro | 600 | 40 | $10/100 |
| Agency | 2,000 | ~133 | $10/100 |

These are generous relative to expected usage. They must match `PRICING_STRATEGY.md` §1; if they differ, the
price book wins. Revisit after 60 days of real consumption; the goal is that a normal founder never hits the
wall, while a heavy user pays for capacity.

Cycles are the customer-facing unit; credits stay the internal meter. `src/lib/billing/plans.ts` derives a
plan's cycle allowance from its included credits at 15 per cycle, so the two cannot drift.

## 5. Expiry and rollover

- Monthly included credits: reset at the billing period; **no rollover**.
- Top-up credits: valid for **12 months**, consumed after monthly credits (or oldest-expiry-first).
- On downgrade/cancel: unused top-ups remain until expiry; monthly credits end with the period.
- On failed payment: 7-day grace period, then read-only; content is never deleted immediately.

Implemented 2026-12-14, with a notice in the app seven days before credits lapse. An annual invoice grants twelve
months of credits at once, and they lapse at the end of that year. Top-ups are not sold yet; an operator grant can
carry an expiry (`npm run credits:grant -- <product> 100 "<reason>" --expires 2027-12-14`).

## 6. Overage and failure behavior

- Show estimate before the action; if insufficient, say “You need N, you have M” with upgrade/top-up choices.
- Never start billable work without a successful hold.
- Release unused credits when fewer drafts are produced.
- Release the whole hold when a run crashes before output.
- Refund on provider-side failure that prevents delivery.
- Never charge for template fallback.
- Cap per-cycle budgets (already supported) to prevent runaway agent loops.

## 7. Cost controls

1. Route simple tasks to cheap models; reserve premium models for strategy/complex reasoning.
2. Cache product context and prompt prefixes where supported.
3. Limit output length per format.
4. Reuse the approved product profile; do not re-analyze on every draft.
5. Batch independent drafts in one run where quality allows.
6. Hard timeout and step cap per agent run.
7. Track `ModelCall.estCostMicros` and unpriced models; no guessing.
8. Review cost per cycle weekly; alert on >2× median.

## 8. Unit economics assumptions

- Blended AI cost per credit: **$0.03** (range $0.015–$0.08 by model mix).
- Full cycle at 15 credits: **$0.45** AI cost (range $0.23–$1.20).
- Starter 150 credits at 60% utilization: $2.70 AI cost.
- Pro 600 at 50%: $9.00.
- Agency 2,000 at 50%: $30.00.

These are planning assumptions, not measured production costs. The ModelCall ledger must supply actuals
before the price book is final.

## 9. What not to do

- Do not expose raw token counts as the pricing unit.
- Do not sell “unlimited” AI.
- Do not charge for failed work or fallback output.
- Do not auto-charge overages without a customer-set cap.
- Do not make credits expire silently; show the expiry date and warn before it happens.
