# Consistency Audit

Audit date: **2026-11-28**. Scope: all documents in `docs/strategy/` and the current repository.

This file records what was reconciled and what is still unproven. It is not a second strategy. If a number here
conflicts with `PRICING_STRATEGY.md`, the price book wins and this file is stale.

## 1. Canonical plan values

| Plan | Monthly | Annual | Products | Seats | Credits/mo | Channels | History |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Free | $0 | — | 1 | 1 | 25 proposed | 2 | 14 days |
| Starter | $29 | $290 | 2 | 1 | 150 | 4 | 90 days |
| Pro | $79 | $790 | 5 | 3 | 600 | 10 | 1 year |
| Agency | $199 | $1,990 | 15 client products | 10 | 2,000 | 30 | 2 years |
| Enterprise | from $24,000/yr + $5,000 onboarding | Custom | Custom | Custom | Custom | Custom | Custom |

Annual = ten monthly payments. Top-ups = $10 per 100 credits, 12-month expiry. No rollover on monthly credits.
Agency and Enterprise are gated.

**Implementation status:** billing, subscriptions and plan enforcement are **not built**. The current credit
system grants **50 credits once per organization**, not 25 per month. No monthly renewal or expiry is scheduled.
Plan limits are proposals, not current behavior.

## 2. Conflicts resolved

| Issue | Before | Canonical now | Files changed |
| --- | --- | --- | --- |
| Repository migrations | 13 | **24** | `SYSTEM_ARCHITECTURE.md` |
| Authenticated route pages | 26 | **34** | `SYSTEM_ARCHITECTURE.md` |
| Full-cycle credits | ~17 | **15** (5 strategy + 2 base + 6 drafts + 2 extra channel) | `CREDIT_AND_USAGE_MODEL.md`, `DECISION_REGISTER.md` |
| Full-cycle AI cost | $0.51 at 17 credits | **$0.45 at 15 credits** (range $0.23–$1.20) | `CREDIT_AND_USAGE_MODEL.md` |
| Free allowance | Implied current | **25/month proposed**; current is **50 one-time** | `PRICING_STRATEGY.md`, `CREDIT_AND_USAGE_MODEL.md`, `BUSINESS_MODEL.md`, `PRODUCT_REQUIREMENTS.md`, `EXECUTIVE_STRATEGY_REPORT.md` |
| Enterprise margin | “60–70%” without inputs | ~70% with explicit 5,000 credits, $100 infra, 10h × $25 support, $50 publishing, $58 fees | `UNIT_ECONOMICS.md` |
| Willingness to pay | “3 of 5 would pay” | **3 of 5 prepay or complete a paid pilot** | `PRODUCT_REQUIREMENTS.md` |
| Stripe fees | Implied live processing | Card-fee assumption; **no processor connected** | `BUSINESS_MODEL.md` |
| Plan entitlements | Repeated in three documents | Defined once in `PRICING_STRATEGY.md`; other docs reference it | `PRODUCT_REQUIREMENTS.md`, `BUSINESS_MODEL.md` |

## 3. Remaining claims without sufficient evidence

| Claim | Status | What would settle it | Owner |
| --- | --- | --- | --- |
| Founders will pay $29–$79 | **Unvalidated judgment** | Paid pricing test + 5 prepayments | CEO |
| 65–70% gross margin | **Model assumption** | Actual AI/support/publishing cost for 60 days | CTO/CFO |
| AI cost $0.03/credit | **Assumption** | `ModelCall.estCostMicros` actuals by model mix | CTO |
| SocialFlow live publishing works | **Unverified / blocked** | 20 live attempts, 5 accounts, ≥95% confirmed | CTO |
| 150/600/2,000 credit allowances | **Hypothesis** | Usage distribution after 60 days | CPO |
| Recommendation quality improves outcomes | **Unverified** | Compare cycle 1 vs cycle 3 outcomes | CPO |
| Free→paid 4–6% | **Hypothesis** | Two cohorts at the chosen price | CEO |
| Agency demand at $199 | **Untested** | 10 agency interviews + 3 paid pilots | CEO |
| Enterprise demand at $24k | **Untested** | One signed pilot with ≥60% GM | CEO |
| Market size / TAM | **Not estimated** | Bottom-up customer evidence; do not publish a TAM slide | CEO |
| Competitor prices | **Point-in-time evidence** | Re-check official pages before quoting | CMO |

## 4. Repository-aligned facts

- 36 Prisma models, 24 migrations, 78 API route handlers, 45 total pages (34 authenticated `/app` pages).
- Modular monolith: Next.js 15, React 19, Prisma 6, PostgreSQL 16, Redis 7, BullMQ worker.
- Credit ledger implements reserve/settle/release/refund/grant/adjust; no plan enforcement.
- SocialFlow adapter boundary exists; live verification is blocked; Postiz is not used.
- Last recorded full test run: **1,092 passed, 7 skipped**. Not rerun during this documentation pass.
- Stripe/billing is not implemented; `src/lib/growth-loop.ts` itself labels it “Stripe (not built yet)”.

## 5. Duplication removed

- Plan entitlements were repeated in `PRICING_STRATEGY.md`, `PRODUCT_REQUIREMENTS.md` and `BUSINESS_MODEL.md`.
  The price book is now canonical; the other documents keep only requirements or commercial rules.
- The Free-tier limits were repeated in the business model; they now point to the price book.
- No duplicate section headings remain within any strategy document; ADR headings repeat by design because each
  record follows the same decision template.

## 6. Source-of-truth order

1. Current repository behavior, for what exists today.
2. `PRICING_STRATEGY.md`, for proposed prices and allowances.
3. `DECISION_REGISTER.md`, for status (validated, hypothesis, experiment, rejected).
4. `EXECUTIVE_STRATEGY_REPORT.md`, for synthesis.
5. This audit, for known conflicts and open evidence gaps.

When a document contradicts the repository, label the document as proposed rather than rewriting the code to
match a hypothesis.
