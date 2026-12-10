# Strategy Red Team

Date: 2026-11-28. This is a challenge memo, not a second strategy. It records where the existing plan is
unsupported and what should change.

## Verdict

| Bet | Verdict | Reason |
| --- | --- | --- |
| Technical solo founders as beachhead | **Adjust** | Right job, wrong qualification. No revenue or shipping trigger; many low-WTP, high-churn buyers. |
| $29/$79/$199 price book | **Adjust; scrap five-plan launch** | $29 anchors against schedulers; $199 Agency is ~$13/client and cannot fund client operations. |
| Per-product record / outcome-learning moat | **Adjust thesis; scrap current moat claim** | A switching cost at best until repeat usage and outcome data exist. Learning is unproven. |
| Base and aggressive financials | **Scrap as an operating plan** | They are 3–7× the bottom-up market model and the mix, ARPA and margin do not reconcile. |
| Agentic orchestration / multi-product expansion | **Freeze** | Built ahead of demand; not part of the validated wedge. |
| Modular monolith, approval gate, credits, export fallback | **Keep** | Appropriate and already implemented. |
| Agency and enterprise | **Keep gated; scrap $199 Agency** | Features do not exist; price is too low. |

## Financial contradictions

### Paid customers

`MARKET_OPPORTUNITY.md` bottom-up, at the **measured** 5% visitor→trial rate: 20,000 reachable × 5% × 4% paid =
**40 paid**, about **$1,960 MRR** at $49. `FINANCIAL_PROJECTIONS.md` base: **350 paid**. Conservative is 5 vs
110; aggressive is 255 vs 800. There is no bridge. On its own market model, the base case is a ~$2k MRR
business, not $22.75k. (The earlier 120-paid / $5.9k figure assumed a 15% trial rate, ~3× the highest
published benchmark — see the rebase note below.)

### ARPA and mix

The base month-36 mix is 36% Starter, 41% Pro, 20% Agency. At list prices:

- Starter $8,190 ÷ $29 = 282 customers
- Pro $9,328 ÷ $79 = 118
- Agency $4,550 ÷ $199 = 23
- Total **423**, not 350

At 350 customers, that mix produces about **$28.9k MRR / $82.63 ARPA**, not $22.75k / $65. The model
either has undocumented discounting or an arithmetic error.

### Gross margin

Using plan-level GMs (66.1/68.9/65.3), the stated mixes produce:

- Conservative **63.5%**, not 65%
- Base **65.1%**, not 70%
- Aggressive **63.7%**, not 72%

The base case understates COGS by roughly $1,100/month; aggressive by roughly $4,800/month.

### Churn and CAC

4% monthly churn is 38.7% annual logo churn. At 5%, Starter LTV is ~$383; loaded CAC is ~$169; LTV/CAC ~2.3×.
At 6%, ~1.9×. The $120 CAC treats founder time as free. If acquisition takes 3 hours per paid customer at
$50/hour, CAC is ~$150 before free loading.

The base case needs roughly 27–30 new paid customers per month in year three after churn. The GTM plan of
300 outreaches → 10 paid would require ~800–900 outreaches per month. That is not a founder-led motion.

### Cash

The strategy says ~$320k base cash. Checkpoint integration gives ~$394k; higher churn or CAC makes it worse.

## Beachhead correction

Current ICP: technical solo founder, 1–3 products, LinkedIn/X, no marketer.

Problem: “technical” and “solo” are demographics, not buying triggers. Add:

- at least 10 paying customers or roughly $3k–$50k MRR;
- ships at least monthly;
- already spends $50+/month on content, scheduling or freelance help;
- LinkedIn/X is a real acquisition channel.

Start with one product, not a portfolio.

## Pricing correction

- Test $29/$49/$79; do not launch all three.
- Launch one paid plan at the winning price, with **$49 as the prior**.
- Add Pro at **$99/$990** only after usage data.
- Agency: **$299+ base plus per-client pricing**, not $199 flat.
- Enterprise: **$24k+ onboarding**, gated.

## Moat correction

There is no durable moat today. The record is a switching-cost hypothesis; outcome learning is unproven.
Fund evaluation and retention, not agents. Do not use the word “moat” externally until recommendation quality
improves over three cycles and customers repeat without prompting.

## Rebase note — 2026-11-29 (evidence, not judgment)

**Funnel.** The 15% visitor→trial input is retired. Published measurements put it at 4.5% for all free trials
and 3.5% when a card is required (ChartMogul / Growth Unhinged / ProductLed 2026, n=200); 8.5% organic for
no-card trials (First Page Sage 2025, 86 companies); 3–4% visitor→signup (OpenView 2023). The base case now
uses **5%**, giving **40 paying customers and $1,960 MRR** on 20,000 reachable accounts. The 120-paid case is
kept only as an upside reference, and 350/800 remain documented checkpoints, not plans.

**Packaging.** Checked against public list prices on 29 November 2026, $49 for 150 AI-assisted posts is not
differentiated: SocialBee's $49 Accelerate tier advertises unlimited AI generation and 10 profiles; Later's $50
Growth gives 180 scheduled posts per profile plus 50 AI credits; Ocoya is $29 for 300 credits that also cover
publishing; Predis is $19/month annual for 1,300 credits; Metricool is $20 for 5 brands with unlimited
publishing. Every one of them also sells annual billing at 16–25% off, and Banyan sells none.

**ARPA.** The model's $49 is the middle arm of the $29/$49/$79 test, while the price book lists **$29** for Starter.
At the measured cohort that is $1,960 MRR at $49 versus $1,160 at $29 — so the headline result is already the most
favourable arm of a test that has not run. Say which arm a number comes from whenever it is quoted.

**Consequence.** Two things must change before acquisition spend: (1) add annual billing at roughly two months
free, which alone cuts blended ARPU by ~5% if a third of customers take it; (2) replace "150 credits" as the
unit of value with something a competitor does not publish, or match SocialBee on AI volume. Break-even stays
at ~324 paid customers at 8:1 free and $6k opex, so the measured cohort is roughly 8× short of it.

## What to do next

1. Run `docs/validation-kit/00_START_HERE.md`.
2. Rebase the model to 40 paid at the measured 5% trial rate, 5% churn, $49 ARPA, $200 loaded CAC.
3. Launch one plan after the price test.
4. Freeze feature work except publishing reliability and billing.
5. Treat 350 paid as an upside case that requires a named acquisition channel, not the base.

The strategy does not need another document. It needs buyer evidence.
