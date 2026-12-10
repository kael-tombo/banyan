# Banyan — Product Metrics

## 1. North Star Metric

**Weekly Active Distribution Operations (WADO):** the number of workspaces that, in a rolling 7-day window,
complete at least one *meaningful distribution operation*:

- a provider-confirmed or founder-recorded publication, **or**
- an approved publication scheduled for a future time, **or**
- a performance review of published content with recorded outcome data, **or**
- an accepted evidence-backed experiment/recommendation.

Explicitly excluded: logins, AI generations, draft creation without approval, page views, chats.

Why this metric: it measures the recurring job Banyan exists to do, not vanity activity. It can be gamed by
counting scheduled items, so pair it with confirmed-publication rate and repeat-cycle rate.

## 2. Activation

| Metric | Definition | Target (hypothesis) |
| --- | --- | --- |
| Profile completion | Workspace with approved product profile | 70% of signups |
| Strategy approval | Workspace with approved strategy | 50% |
| First asset approval | Workspace with ≥1 approved content item | 45% |
| Activation | First confirmed publication within 14 days | 30% |
| Time to activation | Median hours from signup | <72 hours |
| Onboarding completion | Detailed wizard or first cycle complete | 60% |

## 3. Engagement

- Weekly active workspaces / monthly active workspaces (stickiness).
- Cycles started per active workspace per month.
- Assets approved per cycle.
- Percentage of drafts edited before approval (quality signal).
- Connected channels per active workspace.
- Approval response time.

## 4. Retention

- Week-1 and week-4 workspace retention.
- 30-day repeat-cycle rate.
- Monthly logo churn (target <5%).
- Gross revenue retention and net revenue retention.
- Cohort retention by acquisition channel and ICP fit.

## 5. Revenue

- MRR/ARR, new, expansion, contraction, churn.
- ARPA by plan.
- Free→paid conversion.
- Trial→paid conversion.
- Credit top-up attach rate.
- Annual mix and prepaid cash.

## 6. Efficiency and trust

- AI cost per active workspace and per cycle.
- Gross margin by plan and usage decile.
- Publishing success rate (confirmed / attempted).
- Provider failure rate and recovery time.
- Approval-gate violations (must be zero).
- Cross-workspace authorization failures (must be zero).
- Support contacts per 100 workspaces.
- Queue job failure rate and age of oldest failed job.

## 7. Instrumentation rules

1. Every metric has one definition, one owner and one source table.
2. Product analytics events are separate from customer campaign metrics.
3. No metric is displayed in the product unless it is computed from recorded rows.
4. Missing data is represented as missing, not zero, when the difference matters.
5. Funnel events record workspace and plan, never content or personal data.
6. Dashboards show the date range and last refresh.
7. A metric that cannot be trusted is removed, not annotated into ambiguity.

## 8. Review cadence

- Weekly: activation funnel, publish failures, AI cost, support.
- Monthly: retention cohorts, plan margins, churn reasons.
- Quarterly: pricing, ICP fit, north-star trend, roadmap kill criteria.

## 9. Current measurement status

Implemented: first-party visits/signups, publication status, credit ledger, model cost/token log, queue jobs,
onboarding stages.

Missing: reliable plan-level gross margin, support cost attribution, trial→paid funnel, WADO dashboard,
cohort retention reporting. These must be built before using the metrics in fundraising or pricing decisions.
