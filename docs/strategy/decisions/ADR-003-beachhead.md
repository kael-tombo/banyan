# ADR-003 — Beachhead: technical solo founders

**Status:** Accepted as hypothesis · 2026-11-28 · Owner: CEO

## Problem

The product could target solo founders, SaaS teams, agencies or enterprises. Targeting all four produces a
generic product and a diffuse GTM.

## Options

1. Technical solo founders / two-person teams (1–3 products, LinkedIn/X).
2. Small SaaS marketing teams.
3. Boutique agencies (3–15 clients).
4. Enterprise marketing departments.

## Decision

Primary: technical solo founders. Secondary later: boutique agencies. Defer SaaS teams and enterprise.

## Why

- Founder personally owns the pain and the card.
- Self-serve purchase; no procurement/security review.
- Existing product (URL→cycle→approval→publish→measure) fits exactly.
- Multi-product expansion path.
- Agencies have high pain but require isolation/approval/reporting that are incomplete.

## Evidence status

This is a **judgment based on product fit and segment economics**, not completed interviews. The score in
`CUSTOMER_PAIN_POINTS.md` is a hypothesis. Validation requires 20 interviews and 5 prepaying design partners.

## Impact assessment

| Dimension | Assessment |
| --- | --- |
| Implementation cost | Low: narrows scope; no agency/enterprise build |
| Customer impact | Higher: onboarding and copy fit one segment well |
| Revenue impact | Lower near-term TAM; higher conversion/retention potential |
| Architectural impact | None; workspace model already fits |
| Operational risk | Concentration risk if the segment does not pay |

## Consequences

- Do not build agency/enterprise features before validation.
- Pricing must be affordable but above commodity scheduling.
- Marketing speaks founder language, not marketing-ops language.
- Success depends on founders actually paying, not just praising.

## Change conditions

- If agencies activate/retain materially better in 10 interviews and 3 pilots, promote them.
- If solo founders will not pay but teams will, shift to small teams with collaboration.
