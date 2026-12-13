# Banyan — Pricing Strategy

Status: **proposed price book**, benchmarked against public competitor prices on 2026-11-28, not yet
validated with paid customers. USD, before tax.

**Canonical reference.** This table is the single source of truth for plan names, prices and allowances. Other
documents summarize it; if they conflict, this table wins.

**Implementation status (2026-11-29).** Annual billing arithmetic and a Stripe Checkout session exist, but
subscriptions, webhooks, monthly grants and plan enforcement are **not built**. Update 2026-12-14: the credit system
grants **50 credits once per organization**, then 25 free credits a month; batches expire as described below. The cycle allowances below are proposed packaging
targets, not current entitlements; do not put them in product copy as included limits until grants exist.

## 1. Recommended price book

| Plan | Target | Monthly | Annual (10×) | Products | Seats | Cycles/mo (credits) | Channels | History |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Free | Explorer | $0 | — | 1 | 1 | 1 (25) | 2 | 14 days |
| Starter | Solo founder | **$29** | **$290** | 2 | 1 | 10 (150) | 4 | 90 days |
| Pro | Growth operator | **$79** | **$790** | 5 | 3 | 40 (600) | 10 | 1 year |
| Agency | Multi-client | **$199** | **$1,990** | 15 | 10 | 133 (2,000) | 30 | 2 years |
| Enterprise | Organization | Custom from **$24,000/yr** + onboarding | Custom | Custom | Custom | Custom | Custom | Custom |

Annual = ten monthly payments (two months free). Extra credits: **$10 per 100**, 12-month expiry.

A **cycle** is one strategy → drafts → publish or export → measured result. Plans are sold in cycles a month;
the bracketed number is the drafting credits those cycles are modeled to spend (15 per cycle, per
`CREDIT_AND_USAGE_MODEL.md`). Credits stay the meter, not the headline.

### The $49 prior in the financial model

The price book charges **$29** for Starter; the financial model plans on **$49**. That gap is deliberate, not drift:

| Starter price | Paid customers | MRR | Role |
| ---: | ---: | ---: | --- |
| $29 | 40 | $1,160 | List price — what the product charges today |
| $49 | 40 | $1,960 | Middle arm of the $29/$49/$79 landing test; the model's input |
| $79 | 40 | $3,160 | Top arm |

The model uses the middle arm because naming a price the test will decide is the point of running it. Until the test
closes, read $1,960 as "the $49 arm", not as a forecast, and re-run the model on whichever price wins. The same three
numbers live in `src/lib/billing/plans.ts` (`STARTER_TEST_ARMS_CENTS`), so the app, this table and the model cannot
disagree about what is being tested.
Agency and Enterprise are **waitlist/contract only** until the required features are verified.

## 2. What each plan includes

### Free — prove the cycle
- 1 product, 2 channels, 1 cycle/month (25 drafting credits), manual/export only.
- Full approval gate, tracked links, visits/signups, 14-day history.
- No card required. No rollover. No auto-publishing.

### Starter — run one product seriously
- 2 products, 4 channels, 10 cycles/month (150 drafting credits), 1 seat.
- SocialFlow publishing when verified; export always.
- Strategy, campaigns, content, approvals, first-party outcomes, 90-day history.
- Email support, 2-business-day response.

### Pro — multiple products and a collaborator
- 5 products, 10 channels, 40 cycles/month (600 drafting credits), 3 seats.
- Experiments, recommendations, 1-year history.
- Priority support, 1-business-day response.
- Extra credits at $10/100.

### Agency — client operations
- 15 client products, 30 channels, 133 cycles/month (2,000 drafting credits), 10 seats.
- Client approval links, consolidated reporting, usage allocation.
- **Gated:** only sell after isolation, approvals and reporting pass an end-to-end test.
- Onboarding call included.

### Enterprise
- SSO/SAML, SCIM, audit export, retention controls, custom DPA, SLA.
- Custom workspaces/credits; annual contract; from **$24k/year plus a $5k onboarding fee**.
- Do not offer until security documentation and audit logs exist.
- Why $24k and not $12k: SSO, audit, dedicated support and implementation at $12k produce sub-45% gross margin
  (see `UNIT_ECONOMICS.md`). Refuse deals that cannot cover the service cost.

## 3. Why these prices

| Anchor | Price | Banyan relationship |
| --- | --- | --- |
| Buffer Essentials | $5–$6/channel | Banyan Starter is ~5–6 channels’ worth but includes strategy/approval/outcomes |
| Later Starter/Growth | $18.75–$50 | Starter sits between; Pro competes with Growth |
| Typefully Creator | $8.25/mo annual | Writing-only anchor; Banyan must prove the extra loop |
| Metricool Starter | $20–$36 for 5–10 brands | Banyan Pro at $79 for 5 products is premium; justify with execution/learning |
| Jasper Pro | $59/seat | Generation-only; Banyan includes publishing and measurement |
| Hootsuite/Sprout | $99–$399/seat | Banyan deliberately below team-suite pricing |

The $29 Starter is intentionally above commodity scheduling and below team suites. The risk is being seen as
“Buffer plus AI”; the answer is the cycle and the record, not more features.

## 4. Packaging rules

- Never paywall approval, publication status, export or first-party outcome tracking.
- Cycles are the unit of value; drafting credits are the meter behind them, and overage is transparent.
- Product count is the primary upgrade trigger; seats are secondary.
- No “unlimited” AI.
- No feature-gating that prevents a customer from completing one full cycle on Starter.
- Agency features are sold only when built; a waitlist is honest.

## 5. Willingness-to-pay tests

Run before public launch:

1. **Van Westendorp** with 20 ICP founders: too cheap / cheap / expensive / too expensive.
2. **Three-arm landing test** at $29/$49/$79 for Starter with identical features; measure completed payments and
   revenue per qualified visitor, not stated preference. The $49 and $79 arms are **test prices for the same
   Starter envelope**, not additional plans; do not confuse the $79 arm with Pro. See
   `docs/validation-kit/03-pricing-test.md`.
3. **Design-partner prepay**: 10 partners at 50% for 3 months; if fewer than 5 prepay, the value case is weak.
4. **Agency interviews**: test $25/client/month with a $99 platform fee vs $199 flat.
5. **Top-up test**: after a credit wall, measure top-up vs upgrade vs churn.

## 6. Discount and grandfathering

- Annual: 2 months free.
- Design partners: 50% for 3 months, in exchange for weekly feedback and a reference call.
- Existing customers grandfathered for 12 months after a price increase.
- No permanent lifetime deals.

## 7. Failure conditions

Change the price book if:

- Trial→paid <3% at $29 for two consecutive cohorts.
- >20% of Starter users hit the credit ceiling monthly; the allowance is too low or the price too low.
- Gross margin <55% at average usage for two months.
- Agency demand is strong but $199 cannot cover support; move to per-client pricing.
- Customers consistently compare Banyan to a $6 scheduler and see no difference; the wedge, not the price, is wrong.
