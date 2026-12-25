# Banyan — Executive Strategy Report

**Date:** 2026-11-28
**Status:** Strategic recommendation. Market prices checked; customer willingness-to-pay and retention are **not yet validated**.
**Scope:** company, product, architecture, pricing, GTM, financial model, risks and execution.

> **Red-team correction (2026-11-28).** The 350-paid base and 800-paid aggressive cases are not supported by
> the 120-paid bottom-up model and do not reconcile with the price book. Do not present $22.75k MRR as the
> base case. The five-plan launch is not approved. Read `STRATEGY_RED_TEAM.md` before using the financials or
> price book; run `docs/validation-kit/00_START_HERE.md` before building further.

---

## 1. Executive thesis

Banyan should not launch as a broad “AI distribution and growth operating system” for everyone. That framing
is too wide to sell, too expensive to build, and easy for incumbents to imitate feature by feature.

The defensible wedge is narrower:

> **Banyan is the distribution operating system for founders who ship.** One product update becomes one
> approved, channel-native distribution cycle, with confirmed publishing and a recorded outcome that informs
> the next cycle.

The product already implements most of this loop: product URL intake, profile, strategy, campaigns, drafts,
approvals, SocialFlow/manual publishing, tracked links, visits/signups, recommendations, credits and agent
orchestration. The strategic task is not to add more surface area. It is to make this loop reliable, charge
for it, and prove that founders repeat it.

---

## 2. The five decisions that matter

| # | Decision | Recommendation | Status |
| --- | --- | --- | --- |
| 1 | Beachhead | Technical solo founders / two-person teams, 1–3 products, LinkedIn/X, no marketer | Hypothesis; validate with 20 interviews |
| 2 | Positioning | Distribution operations, not AI writer/scheduler/agent marketplace | Recommended |
| 3 | Business model | Hybrid subscription + credits + top-ups; no unlimited AI | Recommended |
| 4 | Architecture | Modular monolith + BullMQ worker + Postgres/Redis; SocialFlow boundary | Accepted |
| 5 | Expansion | Multi-product first; agency and enterprise gated | Recommended |

Everything else follows from these.

---

## 3. Why this wedge

The pain matrix (`CUSTOMER_PAIN_POINTS.md`) identifies the strongest cluster:

1. Turning a shipped update into channel-native posts takes hours.
2. Publishing is inconsistent.
3. The founder cannot tell whether a post produced visits or signups.
4. AI output is generic or unsafe to publish without editing.

These are one loop, and they are frequent, personally owned and expensive. The founder is also the buyer:
no procurement, no security review, fast feedback.

The existing product’s approval gate, claims guard, tracked links and evidence-backed recommendation are
unusually well aligned with this wedge. Most competitors stop at scheduling or generation.

**What is not yet proven:** that founders will pay $29–$79 for the loop rather than $10 for a scheduler plus
ChatGPT. This is the single most important open question. Validate with prepaid design partners before
expanding scope.

---

## 4. Market evidence

Public price anchors (2026-11-28) show the market is segmented:

- **$0–$30:** commodity scheduling/creation (Buffer $5–$12/channel, Later $18.75–$25, Publer from $5,
  Metricool from $20, Typefully $99/year).
- **$50–$200:** serious operator/small team (Later Growth $50, Metricool Advanced $53+, SocialBee Pro $99,
  Jasper $59–$69/seat, Hootsuite/Sprout $99–$399/seat).
- **$800–$4,000+:** marketing suites (HubSpot Marketing Hub Professional from $800/mo plus onboarding).

Banyan’s proposed $29/$79/$199 sits deliberately between commodity scheduling and team suites. The premium
must be justified by the complete cycle, not by feature count.

No reliable public TAM exists for “AI distribution operating systems”. The bottom-up model in
`MARKET_OPPORTUNITY.md` shows that hundreds of paying founders at $45–$65 ARPA produce a meaningful business.
Do not present an invented TAM.

Macro warning: AI-product gross margins averaged 45% in 2025, projected 53% in 2026 (ICONIQ, summarized by
Spendline, 2026-09-29), versus ~80% for software. Unlimited AI is structurally dangerous.

---

## 5. Product strategy

Five layers, one loop:

1. **Product intelligence** — approved profile, audience, voice.
2. **Distribution intelligence** — strategy, channels, angles, KPIs.
3. **Distribution operations** — drafts, campaigns, approvals, publishing.
4. **Growth intelligence** — visits/signups, experiments, recommendations.
5. **Agentic orchestration** — task graph, tools, credits, verification.

The MVP is complete only when a founder can go from URL to confirmed publication to measured outcome and
repeat. Features that do not strengthen that loop are deferred.

### What to build next

1. Publishing prerequisite clarity and recovery on every control.
2. Verified SocialFlow live path or an explicitly narrowed claim.
3. Stripe subscription + monthly credits + top-ups.
4. Mobile approval in one screen.
5. Onboarding milestone visibility and activation.
6. Agency only after client isolation/approval/reporting are real.

### What never to build

Social inbox, CRM, generic agent marketplace, full media editor, unlimited AI, a second social provider
before the first is verified, enterprise SSO without a signed design partner, or a $12k enterprise contract that
cannot cover SSO/audit/support cost.

---

## 6. Pricing and unit economics

Recommended price book (`PRICING_STRATEGY.md`):

| Plan | Monthly | Annual | Products | Credits | Target |
| --- | ---: | ---: | ---: | ---: | --- |
| Free | $0 | — | 1 | 25 | Explore |
| Starter | $29 | $290 | 2 | 150 | Solo founder |
| Pro | $79 | $790 | 5 | 600 | Growth operator |
| Agency | $199 | $1,990 | 15 | 2,000 | Multi-client (gated) |
| Enterprise | from $24k/yr + onboarding | Custom | Custom | Custom | Governance (gated) |

At average utilization (AI $0.03/credit, infra/support/publishing included):

- Starter: ~66% gross margin, ~$19 monthly gross profit.
- Pro: ~69%, ~$54.
- Agency: ~65%, ~$130.

At 100% credit utilization, margins fall to 60%/58%/50%. At double AI cost, Agency falls near 20%. This is
why there is no unlimited tier, top-ups are priced at $10/100 credits, and per-cycle budgets exist.

CAC payback assumptions: 6.3/5.5/6.2 months for Starter/Pro/Agency at $120/$300/$800 CAC. All are
hypotheses; actual support and AI costs must replace them.

Financial scenarios (`FINANCIAL_PROJECTIONS.md`) are illustrative targets, not a base:

- Conservative: 110 paid, $5.5k MRR.
- Base target: 350 paid, $22.75k MRR.
- Aggressive target: 800 paid, $57.6k MRR.

The bottom-up market model supports ~15, ~120 and ~600 paid respectively. The 350/800 cases are not derived
from the funnel and do not reconcile with the price book; see `STRATEGY_RED_TEAM.md`. The old ~$320k cash
estimate is also understated; checkpoint integration gives ~$394k before higher churn or CAC.

---

## 7. Go-to-market

Beachhead: founder-led B2B SaaS with 10+ paying customers or ~$3k–$50k MRR, shipping at least monthly,
already spending $50+/month on distribution, using LinkedIn/X seriously. Secondary: boutique agencies, later.
“Technical solo founder” is not sufficient qualification on its own.

Launch motions:

1. **Founder-led sales:** 300 targeted outreaches → 60 conversations → 25 demos → 10 paid.
2. **Content/community:** build-in-public, workshops (“bring an update, leave with a week of posts”), SEO problem pages.
3. **Referral/partner:** only after 20 organic referrals are observed.

Activation is the first confirmed publication, not signup or generation. The onboarding should run a live
cycle, not a feature tour.

Do not run paid ads before activation ≥30% and retention is measurable. Do not launch on Product Hunt before
onboarding can survive a spike.

---

## 8. Architecture

Keep the modular monolith + worker. It already supports the loop and a large test suite (last recorded:
1,092 passed, 7 skipped). Microservices would add
operational cost before product-market fit.

Non-negotiables:

- Workspace-scoped queries and server-side authorization.
- Approval before publish; editing resets approval.
- Idempotent publication; confirmed status only.
- Credits held before work, released on failure.
- Model routing, prompt versioning, cost ledger.
- SocialFlow adapter boundary; export/manual fallback; no Postiz.
- Redis-backed rate limiting before multiple web replicas.

Scalability stages are documented in `SCALABILITY_STRATEGY.md`; do not scale infrastructure ahead of demand.

---

## 9. Moat

The model is not a moat. The two credible moats are:

1. **The per-product execution record** — profile, strategies, approvals, publications, outcomes. It makes
   each cycle faster and is expensive to rebuild elsewhere.
2. **Outcome-linked learning** — connecting a specific message to first-party visits/signups and using that
   evidence in the next recommendation.

Both require data quality and customer trust. If recommendations do not measurably improve over 3 cycles, the
moat is theoretical.

Multi-product isolation and earned autonomy are secondary advantages. Integrations and UI are not moats.

---

## 10. Top risks

1. **Publishing dependency (SocialFlow/platform APIs).** Mitigation: adapter, verified smoke test, honest
   export fallback, status reconciliation.
2. **Differentiation/willingness to pay.** Mitigation: sell the cycle and time saved, prepaid design partners,
   pricing tests; be willing to narrow the ICP.
3. **AI cost.** Mitigation: credits, routing, caching, caps, no unlimited plan.
4. **Retention.** Mitigation: weekly habit, approvals, digest, recommendations; measure repeat cycle.
5. **Scope explosion.** Mitigation: kill criteria, one loop, no agency/enterprise before gates.

Full register: `RISK_REGISTER.md`.

---

## 11. What I would do in the next 30 days

**Week 1:** interview 10 ICP founders; observe their current distribution workflow; collect current spend.
**Week 2:** run 5 live cycles with design partners; measure time and where they stall; test $29/$49/$79.
**Week 3:** verify or explicitly narrow publishing; implement Stripe + monthly credits if the paid path is
approved; fix the biggest activation drop-off.
**Week 4:** ask 10 partners to prepay; publish a build-in-public launch with real numbers; decide whether the
wedge survives contact with buyers.

Do not add features until 5 people have paid or 10 have completed a cycle and refused to pay for a specific,
articulated reason.

---

## 12. Final executive answers

Labels: **E** evidence · **J** judgment · **H** hypothesis · **U** unverified.

### Vision

1. **Five years (J):** the operating system for how small companies turn product work into market presence — if the wedge is validated.
2. **Category (J):** distribution operations for founder-led products, not “AI marketing.”
3. **Promise (J):** one update in, one approved cycle out, with a measured result.
4. **Why care (J):** consistent distribution without hiring a marketing department or becoming a full-time operator.

### Market

5. **Best initial customer (J):** founder-led B2B SaaS with 10+ paying customers or ~$3k–$50k MRR, shipping at least monthly, already spending $50+/month on distribution, using LinkedIn/X seriously. Not “technical solo founder” as a demographic.
6. **Most expensive problem (H):** turning each shipped update into consistent, credible distribution and knowing what worked.
7. **Alternatives (E):** Buffer/Typefully/Later + ChatGPT + spreadsheets + manual tracking; agencies use freelancers and client portals.
8. **Why switch (H):** one loop replaces the coordination, and the record improves the next cycle. The improvement is unproven.

### Product

9. **Five indispensable capabilities (J):** product context, strategy, channel-native drafting, approval + confirmed publishing, outcome evidence.
10. **Never build (J):** social inbox, CRM, generic agent marketplace, unlimited AI, media studio, microservices, agency white-label before paid validation.
11. **Recurring value (H):** the weekly cycle, approval queue, publishing status and performance review.
12. **Hard to replace (H):** accumulated per-product context, approval/autonomy history and outcome-linked learning. This is a switching-cost hypothesis, not a moat today.

### Architecture

13. **Initial architecture (E/J):** Next.js modular monolith, Postgres, Redis/BullMQ worker, SocialFlow adapter, model router.
14. **Modular components (E):** publishing, AI routing, credits, analytics, auth/tenancy.
15. **Async (E):** publishing attempts, agent workflows, maintenance, long AI runs, reports.
16. **Multi-tenancy (E):** organization → workspace; server-enforced membership; every query scoped by organization/workspace.
17. **AI cost control (E):** credits, task routing, caching, context reuse, step/time caps, cost ledger.
18. **Technical risks (E):** publishing reliability, duplicate posts, prompt injection, tenant leakage, cost variance.

### Monetization

19. **Strongest model (J):** hybrid subscription + included credits + top-ups. Not pure usage; not unlimited.
20. **Best pricing unit (J):** active product workspace, with credits for variable AI.
21. **Acquisition plan (J):** one paid launch plan at the winning test price, with $49 as the prior; a capped free trial. Do not launch five plans.
22. **Revenue plan (J):** Pro at $99 after usage data, then Agency at $299+ base plus per-client; Enterprise gated.
23. **Upgrade triggers (J):** second product, seats, credit ceiling, client count, governance.
24. **Margins (J/model):** ~63–68% at average mix; 50–60% at full utilization. 70% is not supported by the plan-level costs.

### Growth

25. **Beachhead (J):** founder-led B2B SaaS with revenue and a shipping cadence; agencies are secondary, not initial.
26. **First 100 (J):** founder-led sales (55), content/community (30), referrals/partners (15). This is a plan, not a proven funnel.
27. **PLG loop (H):** URL → first cycle → published link → shareable result → referral.
28. **Retention (H):** the weekly operating habit and the approval/outcome record.

### Financials

29. **Cost to serve (J/model):** roughly $10/$25/$69 per month for Starter/Pro/Agency at average usage; support at agency scale is not fully loaded.
30. **Achievable GM (J/model):** 63–68% at average mix; 50–60% at full utilization.
31. **Scenarios (J/model):** bottom-up cases are ~15/$0.7k, 120/$6.6k and 600/$39k paid/MRR at month 36. The old 350/$22.75k and 800/$57.6k cases are targets, not a base; they are 2.9× and 1.3× the bottom-up model. See `STRATEGY_RED_TEAM.md`.
32. **Scale milestones (J):** 10 paying, 50, 100, $10k MRR, $25k MRR; each requires a retention and margin gate, not just a customer count.

### Strategy

33. **Biggest risks (E/J):** publishing dependency, willingness to pay/differentiation, AI cost.
34. **Strongest potential advantages (H):** per-product execution record, outcome-linked learning, multi-product operating model. None is a proven moat.
35. **Founder priority now (J):** run `docs/validation-kit/00_START_HERE.md`; 20 interviews, 5 prepayments, 20 publishing attempts. Do not add scope.

---

## 13. Evidence vs judgment

| Claim | Type | Confidence |
| --- | --- | --- |
| Competitor prices and plan structures | Evidence (official pages, 2026-11-28) | High |
| AI gross margin pressure | Evidence (ICONIQ/industry summaries) | Medium |
| Founder-led SaaS with revenue is the best beachhead | Judgment from product fit | Low-medium until interviews |
| $29/$49/$79 price points | Judgment from anchors | Low until paid tests |
| 63–68% gross margin at average mix | Model with assumed AI/support costs | Low until ledger data |
| 350/800 paid base case | Unsupported by the 120-paid bottom-up model | Not evidence |
| Specific financial scenarios | Illustrative targets, not forecasts | Not evidence |
| SocialFlow live publishing works | Unverified | Blocked |
| Recommendation quality improves outcomes | Unverified | Must be measured |
| Billing, subscriptions and plan enforcement | Not built | Planned; do not sell plans yet |
| Free allowance is 25 credits/month | Proposal | Code currently grants 50 once per organization |
| Repository size | Evidence: 36 models, 24 migrations, 78 route handlers | High |
| Automated test suite | Last recorded 1,092 passed, 7 skipped | Medium; not rerun in this pass |

The strategy is directionally sound, but the business is not yet validated. The fastest path to truth is
20 interviews, 5 prepaid design partners, and a verified publishing path — not another feature.
