# Banyan — Financial Projections

**These are scenario models, not forecasts.** Every input is an assumption. They exist to test whether the
business can be viable, not to predict the future.

> **Model warning (2026-11-28).** Do not use the 350/800 cases as an operating plan. The base mix implies
> ~423 paid at list prices, not 350; list-weighted ARPA is ~$82.63, not $65; weighted GM is ~65.1%, not 70%.
> The base is ~2.9× the bottom-up market model (120 paid). See `STRATEGY_RED_TEAM.md`. Rebuild before hiring,
> fundraising or quoting a cash need.

## 1. Shared assumptions

- Launch price book: Starter $29, Pro $79, Agency $199; annual at 10× monthly.
- Blended paid ARPA grows as mix shifts to Pro/Agency.
- Gross margin from `UNIT_ECONOMICS.md` at average utilization.
- Founder-led acquisition; no paid ads before month 9.
- Lean team: founder + 1 contractor initially; hires gated by MRR.
- No enterprise revenue before month 18.
- Churn: 4%/month solo, 2.5% agency; blended 3.7%.
- Active free accounts per paid account: 20 at month 12, 12 at month 24, 8 at month 36.
- Free-tier cost ~$2.45/active account/month, carried in opex, not COGS.
- AI cost ≈10% of MRR; infrastructure ≈5% of MRR; both included in COGS.

Formulas:

```
Total accounts   = paid × (1 + free:paid ratio)
MRR              = paid × ARPA
ARR run-rate     = MRR × 12
COGS             = MRR × (1 − gross margin)
Gross profit     = MRR − COGS
Net burn         = opex − gross profit
Cumulative cash  = sum of monthly net burn
```

## 2. Ending-month scenarios

### Conservative

| Month | Total accounts | Paid | ARPA | MRR | ARR run-rate | AI/mo | Infra/mo | Gross margin | Opex/mo | Net burn/mo |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 12 | 252 | 12 | $45 | $540 | $6,480 | $54 | $27 | 62% | $6,000 | $5,665 |
| 24 | 585 | 45 | $48 | $2,160 | $25,920 | $216 | $108 | 64% | $9,000 | $7,618 |
| 36 | 990 | 110 | $50 | $5,500 | $66,000 | $550 | $275 | 65% | $14,000 | $10,425 |

Cumulative cash need: **~$190k** over 36 months, assuming no funding and minimal founder salary.

### Base

| Month | Total accounts | Paid | ARPA | MRR | ARR run-rate | AI/mo | Infra/mo | Gross margin | Opex/mo | Net burn/mo |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 12 | 840 | 40 | $55 | $2,200 | $26,400 | $220 | $110 | 66% | $9,000 | $7,548 |
| 24 | 1,820 | 140 | $60 | $8,400 | $100,800 | $840 | $420 | 68% | $20,000 | $14,288 |
| 36 | 3,150 | 350 | $65 | $22,750 | $273,000 | $2,275 | $1,138 | 70% | $38,000 | $22,075 |

Cumulative cash need: **~$320k**, or break-even around month 40–44 without new hires.

### Aggressive

| Month | Total accounts | Paid | ARPA | MRR | ARR run-rate | AI/mo | Infra/mo | Gross margin | Opex/mo | Net burn/mo |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 12 | 1,680 | 80 | $58 | $4,640 | $55,680 | $464 | $232 | 67% | $12,000 | $8,891 |
| 24 | 3,900 | 300 | $65 | $19,500 | $234,000 | $1,950 | $975 | 70% | $30,000 | $16,350 |
| 36 | 7,200 | 800 | $72 | $57,600 | $691,200 | $5,760 | $2,880 | 72% | $60,000 | $18,528 |

Cumulative cash need: **~$420k**, with break-even around month 38–42 if opex is held.

## 3. Revenue mix at month 36 (base)

| Source | Share | MRR |
| --- | ---: | ---: |
| Starter | 36% | $8,190 |
| Pro | 41% | $9,328 |
| Agency | 20% | $4,550 |
| Top-ups | 3% | $682 |
| Enterprise | 0% | $0 |
| **Total** | **100%** | **$22,750** |

Enterprise is **excluded** from the base case rather than modeled as a fractional contract. One signed
$24k/year contract adds $2,000 MRR and should be modeled as a separate scenario with its own support and
implementation cost.

Revenue-mix assumption at month 36 (no enterprise):

| Scenario | Starter | Pro | Agency | Top-ups |
| --- | ---: | ---: | ---: | ---: |
| Conservative | 50% | 30% | 15% | 5% |
| Base | 36% | 41% | 20% | 3% |
| Aggressive | 25% | 40% | 30% | 5% |

## 3b. Cost structure at month 36

AI is assumed at ~10% of revenue, infrastructure at ~5%, and remaining COGS (support, publishing, payment
fees) makes up the rest. COGS = revenue × (1 − gross margin).

| Scenario | MRR | GM | COGS | AI | Infra | Other COGS | Opex | Net |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Conservative | $5,500 | 65% | $1,925 | $550 | $275 | $1,100 | $14,000 | –$10,425 |
| Base | $22,750 | 70% | $6,825 | $2,275 | $1,138 | $3,412 | $38,000 | –$22,075 |
| Aggressive | $57,600 | 72% | $16,128 | $5,760 | $2,880 | $7,488 | $60,000 | –$18,528 |

At month 12, AI/infra are proportionally smaller in absolute terms but the same ratios apply. These ratios are
planning assumptions; replace them with actuals from the credit ledger and hosting invoices.

## 4. Milestones and requirements

| Milestone | Required conditions | Estimated timing (base) |
| --- | --- | --- |
| First 10 paying | 5 design partners convert; activation ≥30% | Month 4–5 |
| First 50 paying | Repeat-cycle ≥30%; publish success ≥95%; referral loop exists | Month 12–15 |
| First 100 paying | Agency waitlist open; support playbook; GM ≥65% | Month 18–22 |
| $10k MRR | 160–190 paid at ~$55 ARPA; churn <4% | Month 26–30 |
| $25k MRR | 350+ paid or agency mix; NRR ≥100% | Month 36–40 |
| $50k MRR | 600+ paid; agency/enterprise mix; team of 6–8 | Month 44–52 |

Growth is not assumed linear. The model flattens acquisition in months with product work and has no viral
coefficient.

## 5. Cash and funding

- Bootstrapped path: keep opex under $9k/month until $5k MRR; use contractors, not full-time hires.
- If raising: raise 18–24 months of runway at the base burn, not the aggressive plan.
- Do not raise on a TAM slide; raise on activation, retention and verified publishing evidence.
- Enterprise sales should be funded by enterprise revenue, not by the core product.

## 6. Sensitivities

| Variable | Change | Effect on month-36 MRR (base) |
| --- | --- | --- |
| Churn | 4% → 6% monthly | –25% to –35% |
| ARPA | $65 → $50 | –23% |
| Conversion | 4% → 2.5% | –37% |
| Agency mix | 20% → 35% | +15% to +25% |
| Price | Starter $29 → $39 | +12% to +18%, some conversion loss |

## 7. What would invalidate the model

- Paid conversion below 2% after two cohorts.
- Monthly churn above 6%.
- Gross margin below 50% at average usage.
- Publishing reliability below 95%, causing refunds and churn.
- A competitor bundling equivalent workflow into a $10 plan.

If two of these occur, stop scaling and fix the wedge before spending on acquisition.
