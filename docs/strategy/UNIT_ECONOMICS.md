# Banyan — Unit Economics

All figures are **planning assumptions**, not measured production costs. Replace AI cost and support cost with
actuals from the ledger after 60 days.

## 1. Assumptions

| Assumption | Value | Basis |
| --- | ---: | --- |
| Blended AI cost per credit | $0.030 | Range $0.015–$0.08 by model mix; current price table has gpt-4o-mini and gpt-4o |
| Average credit utilization | Starter 60%, Pro 50%, Agency 50% | Hypothesis |
| Payment fee | 2.9% + $0.30 | Stripe-like card pricing |
| Infrastructure per paid workspace | $2–$8/mo | Pooled Postgres/Redis/app; no per-tenant container |
| Support cost | $2.50–$15/mo | Founder-led support; agency higher |
| Publishing pass-through | $1–$10/mo | Depends on SocialFlow/account count; unverified |
| Monthly churn | 4% solo, 2.5% agency | Hypothesis; SMB SaaS benchmark ~3.5% monthly |

## 2. Cost to serve at average utilization

| Plan | Revenue | AI | Infra | Support | Publishing | Payment | Total COGS | Gross profit | GM |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Free | $0 | $0.75 | $1.50 | $0.20 | $0 | $0 | $2.45 | –$2.45 | — |
| Starter | $29.00 | $2.70 | $2.00 | $2.50 | $1.50 | $1.14 | $9.84 | $19.16 | **66.1%** |
| Pro | $79.00 | $9.00 | $4.00 | $5.00 | $4.00 | $2.59 | $24.59 | $54.41 | **68.9%** |
| Agency | $199.00 | $30.00 | $8.00 | $15.00 | $10.00 | $6.07 | $69.07 | $129.93 | **65.3%** |

## 3. Usage deciles (monthly gross margin)

| Plan | Light usage | Average usage | Heavy usage (100% of included credits) |
| --- | ---: | ---: | ---: |
| Starter (150 credits) | 30 credits · $8.04 COGS · **72.3% GM** | 90 · $9.84 · **66.1%** | 150 · $11.64 · **59.9%** |
| Pro (600 credits) | 150 · $20.09 · **74.6%** | 300 · $24.59 · **68.9%** | 600 · $33.59 · **57.5%** |
| Agency (2,000 credits) | 500 · $54.07 · **72.8%** | 1,000 · $69.07 · **65.3%** | 2,000 · $99.07 · **50.2%** |

Beyond the included allowance, top-ups are priced at $10/100 credits. AI cost is $3 and the card fee is ~$0.59,
so **overage carries ~64% gross margin after payment fees** (~70% before fees) and protects the plan from a
heavy user.

### Enterprise economics

Enterprise is **not** a marked-up Pro plan. At $24,000/year ($2,000/month), assume 5,000 credits ($150 AI),
$100 infrastructure, 10 support hours at $25/hour ($250), $50 publishing and $58 payment fees: total COGS
≈$608, or **~70% GM**. At $12,000/year with the same service level, GM is ~39% and the deal should be refused.
That is why the floor is $24k plus onboarding, and why enterprise is gated. These inputs are assumptions, not
measured enterprise costs.

## 4. Stress case: 100% credit utilization

| Plan | AI | Other COGS | Total | Gross profit | GM |
| --- | ---: | ---: | ---: | ---: | ---: |
| Starter | $4.50 | $7.14 | $11.64 | $17.36 | 59.9% |
| Pro | $18.00 | $15.59 | $33.59 | $45.41 | 57.5% |
| Agency | $60.00 | $39.07 | $99.07 | $99.93 | 50.2% |

If AI cost per credit doubles to $0.06, Agency at full utilization falls to **20.1%** gross margin. This is why:

- there is no unlimited plan;
- top-ups are priced at $0.10/credit (3.3× the base cost assumption);
- per-cycle budgets and model routing are required;
- Agency pricing must be revisited after real usage.

## 5. CAC and payback

| Plan | Blended CAC | Monthly gross profit | CAC payback |
| --- | ---: | ---: | ---: |
| Starter | $120 | $19.16 | **6.3 months** |
| Pro | $300 | $54.41 | **5.5 months** |
| Agency | $800 | $129.93 | **6.2 months** |

CAC assumptions are founder-led content/outbound plus design-partner time. Paid acquisition is excluded
until activation and retention are proven.

Free-plan cost: ~$2.45/month per active free user. At 5% conversion and $120 CAC, each paid customer carries
~$49 of free-user cost — CAC including free loading ≈ $169, payback ≈ 8.8 months. Keep the free tier capped.

## 6. LTV (contribution-based)

```
LTV = monthly gross profit ÷ monthly churn
```

| Plan | Gross profit | Churn | Implied lifetime | LTV | LTV/CAC |
| --- | ---: | ---: | ---: | ---: | ---: |
| Starter | $19.16 | 4.0% | 25 mo | $479 | 4.0× |
| Pro | $54.41 | 4.0% | 25 mo | $1,360 | 4.5× |
| Agency | $129.93 | 2.5% | 40 mo | $5,197 | 6.5× |

These are hypotheses. Actual churn and expansion must replace them. LTV is not a reason to increase CAC;
it is a constraint on it.

## 7. What must be measured

- AI cost per credit and per completed cycle from `ModelCall.estCostMicros`.
- Credits consumed by plan and by usage decile.
- Publishing pass-through cost per workspace.
- Support minutes per account.
- Free-to-paid conversion and CAC by channel.
- Gross margin by plan, monthly.

## 8. Economic guardrails

1. No plan below 50% GM at 100% credit utilization.
2. Blended GM ≥70% at average utilization.
3. CAC payback <9 months including free-tier loading.
4. Top-up price ≥3× marginal AI cost.
5. Any enterprise contract must include onboarding/support cost in the price.
6. If AI cost per cycle rises above $1.50, re-price or reduce scope before scaling.
