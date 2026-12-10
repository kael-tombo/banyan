# Banyan — Product Requirements (Strategy Level)

The detailed product requirements and backlog live in `docs/product/PRODUCT_REQUIREMENTS.md` and
`docs/USER_STORIES.md`. This document defines the requirements implied by the business strategy and the
constraints that must not be violated.

## 1. Required customer outcome

A founder must be able to complete one full distribution cycle from a product URL to a measured outcome:

1. Create organization and product workspace.
2. Submit product URL; review/correct an extracted profile.
3. Set an objective and receive a strategy.
4. Approve the strategy.
5. Generate channel-native LinkedIn/X drafts.
6. Edit and approve each asset.
7. Publish via verified SocialFlow or export/manual with a recorded URL.
8. See first-party visits/signups.
9. Receive an evidence-backed next recommendation.
10. Repeat without re-entering context.

If any step is missing or unreliable, the paid MVP is not complete.

## 2. Non-negotiable requirements

| ID | Requirement | Why |
| --- | --- | --- |
| SR-01 | Server-enforced approval before publishing | Trust/category promise |
| SR-02 | Editing approved content resets approval | Prevents publishing unapproved copy |
| SR-03 | Published means provider/founder confirmed | No fabricated success |
| SR-04 | Workspace isolation on every query | Multi-tenant safety |
| SR-05 | Credits held before billable work; released on failure | Margin/fairness |
| SR-06 | No unlimited AI plan | Cost sustainability |
| SR-07 | Export/manual path always available | Honest fallback when provider is down |
| SR-08 | Product context reused, not regenerated | Cost and quality |
| SR-09 | Every recommendation cites evidence and limits | Differentiation |
| SR-10 | Failed publication names the fix | Recovery/trust |
| SR-11 | No fake integrations, accounts or metrics | Brand credibility |
| SR-12 | Mobile approval usable in one screen | Weekly habit |

## 3. Plan entitlements as requirements

Exact plan limits are defined once in `PRICING_STRATEGY.md` §1 and are not repeated here. This document requires
that whatever limits are approved are enforced **server-side**, not merely hidden in the UI. Billing and plan
enforcement are not built; the current credit system grants 50 credits once per organization.

Agency and Enterprise entitlements remain gated until client isolation, approvals, reporting, SSO and audit
exist. They are requirements, not shipped capabilities.

## 4. Explicitly out of scope

Social inbox, CRM/email marketing, listening, full media editor, native mobile app, generic agent marketplace,
unlimited AI, a second social provider before the first is verified, enterprise SSO before an enterprise
design partner.

## 5. Acceptance for the paid MVP

- 5 design partners complete a full cycle.
- 3 of 5 prepay or complete a paid pilot at $29+ (stated intent does not count).
- Publishing path verified or clearly labeled export-only.
- Approval-gate tests pass; no cross-workspace access.
- Credit reservation/settlement tests pass.
- A customer can export their data.
- Support runbook exists for connection, publishing and billing failures.

## 6. Metrics required at launch

Activation, time to first publication, publish success rate, credit cost per cycle, 30-day repeat cycle,
trial→paid conversion, gross margin by plan. See `PRODUCT_METRICS.md`.
