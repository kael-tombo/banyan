# Banyan — Customer Pain Points

Scoring: frequency, severity, financial/time cost, workaround weakness and Banyan fit, each 1–5.
**Evidence** is graded A (observed in customer research), B (public reviews/discussions), C (inference).
This document is a hypothesis register, not a claim of completed interviews.

## 1. Weighted matrix

| # | Segment | Pain | Freq | Severity | Cost | Workaround weakness | Banyan fit | Score /25 | Evidence | Priority |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| P1 | Solo founder | Turning a shipped update into channel-native posts takes hours | 5 | 4 | 5 | 4 | 5 | 23 | C | P0 |
| P2 | Solo founder | Publishing is inconsistent; weeks pass with nothing shipped | 5 | 5 | 4 | 5 | 4 | 23 | C | P0 |
| P3 | Solo founder | Cannot tell whether a post produced visits/signups | 4 | 5 | 5 | 4 | 4 | 22 | C | P0 |
| P4 | Solo founder | Too many disconnected tools and contexts | 4 | 3 | 3 | 3 | 5 | 18 | C | P1 |
| P5 | Solo founder | Does not know which channel/angle deserves focus | 3 | 4 | 4 | 4 | 4 | 19 | C | P1 |
| P6 | SaaS team | Brand/context consistency across writers and channels | 4 | 4 | 3 | 3 | 4 | 18 | C | P1 |
| P7 | SaaS team | Campaign coordination across product, content and social | 4 | 4 | 4 | 3 | 4 | 19 | C | P1 |
| P8 | SaaS team | Duplicated content work and approvals | 4 | 3 | 3 | 3 | 4 | 17 | C | P2 |
| P9 | Agency | Client approvals are a bottleneck | 5 | 4 | 5 | 4 | 4 | 22 | C | P2 (after agency build) |
| P10 | Agency | Manual client reporting | 4 | 3 | 4 | 4 | 3 | 18 | C | P2 |
| P11 | Agency | Brand context bleeds between clients | 4 | 5 | 5 | 3 | 4 | 21 | C | P2 |
| P12 | Agency | Onboarding a new client is repetitive | 3 | 3 | 4 | 3 | 4 | 17 | C | P3 |
| P13 | Enterprise | Decentralized distribution, no unified operational view | 4 | 4 | 4 | 3 | 3 | 18 | C | P3 |
| P14 | Enterprise | Brand/compliance approvals and audit | 4 | 5 | 5 | 2 | 3 | 19 | C | P3 |
| P15 | All | AI output is generic, off-brand or unsafe to publish | 5 | 4 | 4 | 4 | 4 | 21 | C | P0 |

## 2. Interpretation

**Strongest wedge:** P1 + P2 + P3 + P15. They describe one loop: *write it → actually ship it → know if it
worked*, with a trust problem in the middle. This is exactly the loop Banyan already implements.

**Attractive but premature:** P9–P12. Agencies have high pain and budget, but require client portals,
roles, approvals, usage allocation and reporting that are not complete. Selling agency before that exists
creates churn and custom work.

**Enterprise is not an initial segment:** P13/P14 require SSO, audit, data governance and procurement.
The current product has workspace isolation and roles, but not enterprise governance.

## 2b. Willingness-to-pay and workaround detail

| Pain | Time cost | Financial impact | Current workaround | Competing solution | WTP hypothesis | Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| P1 update → posts | 2–5 h/update | $100–$500 of founder time | ChatGPT + manual editing | Jasper, Copy.ai, Typefully | $20–$50/mo for 2–4 h saved | C |
| P2 inconsistent publishing | 0–3 posts/week; lost weeks | Pipeline opportunity cost, unmeasured | Reminders, scheduler | Buffer, Later, Hootsuite | $15–$40/mo | C |
| P3 outcome unclear | 1–2 h/month in spreadsheets | Wasted spend on wrong channel | UTM links + GA | Metricool, HubSpot, Sprout | $30–$80/mo for attribution clarity | C |
| P4 tool fragmentation | 1–3 h/month context switching | $20–$100 in overlapping tools | Manual copy/paste | Suites (HubSpot) | $20–$60/mo to consolidate | C |
| P5 channel focus | 1–2 h/month deciding | Budget misallocation | Intuition | Agencies/consultants | $30–$100/mo | C |
| P15 generic AI copy | 30–90 min/edit | Rework, brand risk | Heavy editing, discard | Jasper brand voice | Included in base; not a standalone purchase | C |
| P9 agency approvals | 2–6 h/client/week | Delayed posts, client churn | Email/Slack/Notion | Metricool, Later, Sprout | $20–$40/client/mo | C |
| P11 agency context bleed | Rework per client | Brand mistakes, lost trust | Separate docs/folders | Agency suites | $30–$60/client/mo | C |

These are hypotheses derived from workflow economics, not interview results. Replace them with observed time
diaries and actual current spend before finalizing price.

## 3. Pain-to-capability map

| Pain | Current capability | Gap |
| --- | --- | --- |
| P1 update → posts | Product profile, strategy, drafts, channel formats | Quality proof against founder-written posts |
| P2 consistency | Cycles, scheduling, approvals | Reminders/nudges; mobile approval speed |
| P3 outcome clarity | First-party tracked links, visits/signups, evidence lists | Verified SocialFlow metrics; attribution coverage |
| P4 fragmentation | One workspace across product/content/publish/measure | Export/import and integrations |
| P5 channel focus | Strategy proposals with KPIs | Performance-based channel recommendations |
| P15 generic/unsafe AI | Brand voice, claims guard, approval gate | Evaluation dataset and quality benchmarks |
| P9–P11 agency | Organizations, workspaces, roles | Client portal, agency billing, white-label, consolidated reporting |
| P13–P14 enterprise | Workspace isolation, audit events | SSO, SCIM, retention policy, admin governance, security attestations |

## 4. Evidence plan

Before committing the price book:

1. 20 founder interviews (primary ICP), recorded and coded by pain.
2. 10 support/review excerpts per major competitor, tagged by complaint.
3. 5 agency interviews, explicitly testing whether they would pay for isolation and approvals.
4. A pricing test with three anchored offers, not a single price.
5. A time-diary study with 5 design partners measuring hours spent on distribution before/after.

Until then, all scores are hypotheses and must be labeled as such in investor or internal materials.
