# ADR-002 — Hybrid subscription + credits

**Status:** Accepted (hypothesis until 50 paid customers) · 2026-11-28 · Owner: CEO/CFO

## Problem

AI inference costs scale with usage, while customers want a predictable bill. Unlimited AI is structurally
negative-margin; pure usage is hard to buy.

## Options

1. Flat subscription with fair-use limits.
2. Pure usage-based pricing.
3. Hybrid subscription + included credits + top-ups.
4. Per-seat only.

## Decision

Adopt option 3. Subscription prices the workspace/operation; credits price variable AI. Annual = 10× monthly.
No unlimited AI.

## Evidence

- Public AI-product gross margins averaged 45% in 2025, projected 53% in 2026 vs ~80% for software (ICONIQ,
  summarized by Spendline, 2026-09-29).
- Competitors already meter AI (Later AI credits, Metricool credits, Copy.ai workflow credits).
- Current code implements reserve/settle/release credits with idempotency and locking.

## Impact assessment

| Dimension | Assessment |
| --- | --- |
| Implementation cost | Medium: Stripe, grants/expiry, top-ups, entitlement checks |
| Customer impact | Predictable base bill; requires clear credit UX |
| Revenue impact | Protects margin; enables expansion via credits |
| Architectural impact | Plan/entitlement context in tenancy and credit ledger |
| Operational risk | Billing/webhook errors; credit disputes; support load |

## Consequences

- Credit UX must be excellent or it becomes a conversion barrier.
- Needs monthly grants/expiry/top-ups, which are not fully built.
- Price book may be too low at $29; validate with cohorts.
- Top-ups must be priced ≥3× marginal cost.

## Change conditions

- If cost per cycle falls below $0.10 at scale, simplify to subscription with fair use.
- If <3% trial→paid at $29, revisit price or wedge.
- If >20% of Starter users hit the ceiling monthly, adjust allowance/price.
