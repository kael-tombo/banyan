# Banyan — Decision Register

Every material direction is classified so it cannot be mistaken for validated truth. Update on review; do not
silently change an accepted decision.

## 1. Validated decisions (evidence from repository or official sources)

| ID | Decision | Evidence | Owner | Review |
| --- | --- | --- | --- | --- |
| V1 | Keep the modular monolith + BullMQ worker | Working system; last recorded full run 1,092 passed, 7 skipped; Docker stack; 24 migrations | CTO | At 1,000 workspaces |
| V2 | Workspace-scoped multi-tenancy | Schema, server guards, cross-workspace tests | CTO | Quarterly |
| V3 | Human approval before publishing | Server-enforced state machine and tests | CPO | Never |
| V4 | SocialFlow as the only publishing integration | Adapter boundary; Postiz removed; no hidden fallback | CTO | If live verification fails |
| V5 | Credits reserve/settle/release | Ledger implementation, locking and tests | CTO | After billing launch |
| V6 | No unlimited AI plan | Unit economics; AI margin evidence | CEO/CFO | If cost falls dramatically |
| V7 | Public competitor prices used as anchors | Official pages, 2026-11-28 | CMO | Monthly |

## 2. Accepted hypotheses (decisions made under uncertainty)

| ID | Hypothesis | Why now | What would validate | Kill/reverse condition |
| --- | --- | --- | --- | --- |
| H1 | Technical solo founders are the beachhead | Product fit, self-serve buying, pain ownership | 20 interviews, 5 prepaid partners | Agencies/teams retain materially better |
| H2 | $29 Starter is acceptable | Sits between scheduler and suite anchors | Trial→paid ≥4% at $29/$49 test | <3% for two cohorts |
| H3 | 150/600/2,000 credits are the right allowances | Modeled at 15 credits/cycle | Actual usage after 60 days | >20% hit ceiling monthly |
| H4 | 65–69% gross margin at average usage | AI $0.03/credit, support assumptions | ModelCall + support actuals | GM <55% for two months |
| H5 | Approval + outcome record is a moat | Differentiation analysis | Recommendation quality improves over 3 cycles | No measurable improvement |
| H6 | Agency is the secondary segment | High pain/budget | 10 interviews, 3 paid pilots | Isolation/reporting cost exceeds price |
| H7 | Enterprise floor $24k | SSO/audit/support cost | One signed pilot with margin | Cost exceeds 40% of contract |

## 3. Experiments (time-boxed, with a decision)

| ID | Experiment | Success metric | Timebox | Decision if success | If failure |
| --- | --- | --- | --- | --- | --- |
| E1 | Pricing test $29/$49/$79 | Conversion and revenue per visitor | 4 weeks | Adopt best revenue outcome | Revert to $29 / change wedge |
| E2 | Live workshop onboarding | % completing one publication | 4 sessions | Make it the default onboarding | Revert to self-serve |
| E3 | Weekly digest email | Open + return-to-app rate | 6 weeks | Keep and expand | Remove |
| E4 | Build-in-public acquisition | Signups per post, CAC | 8 weeks | Double down | Stop |
| E5 | Agency approval link prototype | 3 agencies complete a client approval | 6 weeks | Build agency tier | Defer |
| E6 | Top-up vs upgrade at credit wall | Revenue per exposed user | 8 weeks | Tune allowance | Simplify pricing |

## 4. Open questions

| ID | Question | Impact | Owner | Needed by |
| --- | --- | --- | --- | --- |
| Q1 | Will founders pay $29+ after one cycle? | Existence of the business | CEO | 30 days |
| Q2 | Can SocialFlow publish reliably with real accounts? | Core promise | CTO | 30 days |
| Q3 | What is actual AI cost per completed cycle? | Margin/pricing | CTO | 60 days |
| Q4 | What is 30-day repeat-cycle rate? | Retention/moat | CPO | 90 days |
| Q5 | Do recommendations improve with more data? | Moat | CPO | 6 months |
| Q6 | Is agency isolation worth the build? | Expansion | CEO | 6 months |
| Q7 | Which acquisition motion produces CAC <$150? | Growth | CMO | 6 months |
| Q8 | Can enterprise be served at ≥60% GM? | Enterprise | CFO | 12 months |

## 5. Rejected ideas

| ID | Idea | Why rejected | Reconsider if |
| --- | --- | --- | --- |
| X1 | Unlimited AI plan | Negative margin; unpredictable cost | Inference cost falls >10× |
| X2 | Social inbox/community management | Different product, high support | Customers explicitly pay for it |
| X3 | CRM/email marketing | HubSpot territory; distracts from wedge | A partner integration is requested |
| X4 | Generic agent marketplace | No customer job; hard to price | A clear agent use case has WTP |
| X5 | Native mobile app now | Responsive/PWA covers supervision | Push/share-sheet needs prove otherwise |
| X6 | Full media/design editor | High complexity; integrate instead | Media publishing becomes the core channel |
| X7 | Second social provider before verification | Inconsistent states, double posting | SocialFlow cannot meet reliability |
| X8 | Lifetime deals | Poisons unit economics | Never |
| X9 | Enterprise at $12k | Sub-45% GM with required support | Scope is genuinely small |
| X10 | Microservices rewrite | No scale evidence; discards working code | A measured hot boundary appears |

## 6. Review cadence

- Weekly: experiments, open questions, publishing verification.
- Monthly: hypotheses H2/H3/H4, pricing and margin actuals.
- Quarterly: full register; promote/retire hypotheses.
- Any change to a validated decision requires a new ADR referencing the old one.
