# BANYAN 2035 — Autonomous Demand, Growth & Distribution Infrastructure
Date: 2026-12-27 | Status: proposed strategic blueprint, not implemented

## Executive thesis
As software and content production become cheaper, attention, trust, discovery and distribution become scarce. Banyan should connect businesses to demand wherever customers discover products. Build anything. Be discovered everywhere. Preserve the founder promise: ship a product, approve a growth strategy, let Banyan coordinate execution and learn from outcomes.

## Trigger and competitive lessons
The supplied private Facebook announcement for Nuwtonic 2.0 describes no-GSC workspaces, page/keyword SEO, AI visibility, sentiment, objections, citations, competitor comparisons and recommendations. These are announcement claims, not independently tested. Public competitor research starting points: https://nuwtonic.com/, https://www.tryprofound.com/, https://peec.ai/, https://otterly.ai/, https://scrunch.com/. Evertune, SpyTok and Farmspot are additional research candidates. Validate current capabilities, pricing, API rights and commercial terms before integration. Autonomous execution alone is not unique; prove better outcomes.
Source: https://web.facebook.com/groups/saasdealswithkabir/permalink/1544842024200845/ (private group; no private author details reproduced).

## Evolution
1. Scheduling and publishing
2. Multi-channel distribution OS
3. Autonomous growth OS
4. Demand intelligence infrastructure
5. Global business growth infrastructure and ecosystem

## Twelve pillars
Demand discovery; customer psychology (aggregate, non-sensitive); market research; competitive intelligence; SEO; GEO/AEO; creative intelligence; distribution; reputation; conversion; retention; experimentation.

## Product boundaries
Banyan owns strategy, intelligence, growth outcomes, workspace and approvals. SocialFlow owns publishing/media execution; SocialFlow Lite stays lightweight. CI-CORE provides agent orchestration, model routing, memory and tools. CI allocates portfolio resources. Each product has isolated workspace, budget, campaigns, permissions and evidence. No cross-tenant learning without authorization.

## Architecture
```mermaid
flowchart TD
 A[Product URL and founder objectives] --> B[Product knowledge and market discovery]
 B --> C[Demand and competitor intelligence]
 B --> D[SEO and AI visibility]
 B --> E[Social and creative intelligence]
 C --> F[Growth knowledge graph]
 D --> F
 E --> F
 F --> G[CI-CORE growth strategist]
 G --> H{Approval and budget policy}
 H -->|Approved| I[SocialFlow and authorized execution adapters]
 H -->|Revise| G
 I --> J[Traffic leads conversions retention]
 J --> K[Experiment evaluation and attribution]
 K --> F
```
Control plane: tenant identity, RBAC, approval, policy, budgets, audit. Data plane: authorized crawlers, official APIs, queue, raw evidence store, PostgreSQL, vector retrieval, analytics warehouse when justified. Execution plane: idempotent jobs, retry/backoff, dead letter queue, circuit breakers, adapter capability registry, scheduling. Start Docker Compose with existing stack, avoid premature microservices; inspect repository before implementation. Secrets encrypted; protect against SSRF, prompt injection, untrusted crawled instructions, data exfiltration. No automatic spend or publishing beyond approved scope. Provide kill switch and revocation.

## Discovery Intelligence module
URL onboarding -> product facts, ICP hypotheses, competitor discovery, baseline audit, growth plan. Optional GSC integration; public-only prospect workspaces cannot claim private analytics. Sample customer intent prompts across authorized AI surfaces; track model/version, interface, geography, locale, time, prompt, raw response, citations, brand mentions, sentiment, objections, uncertainty. API samples must not be labeled consumer UI results. Repeated samples, fixed prompt panels and confidence intervals; distinguish missing from zero. Mention rate = answers mentioning brand / valid answers; share of voice = brand mentions / all tracked brand mentions, with explicit denominator. Citation rate and recommendation rate separately. Avoid fabricated citations or ranking guarantees. Recommendations: factual documentation, comparison pages, useful educational content, legitimate outreach, structured data where appropriate, correction of outdated public information. No spam, fake reviews, deceptive endorsements or manipulation.

## Growth knowledge graph
Entities: tenant, product, audience, need, intent, objection, competitor, claim, source, prompt, response, citation, channel, asset, campaign, experiment, conversion. Edges: addresses, competes_with, cited_by, distributed_via, tested_in, associated_with_outcome. Evidence provenance, confidence, observation timestamp and expiry on every inferred relationship. Distinguish correlation from causal lift.
```mermaid
graph LR
 P[Product] --> A[Audience and needs]
 P --> C[Competitors]
 P --> O[Objections]
 P --> Q[Intent prompts]
 Q --> R[AI responses]
 R --> S[Citations]
 O --> T[Content and experiments]
 S --> T
 T --> D[Distribution channels]
 D --> M[Measured outcomes]
 M --> P
```

## Agent organization
Research agent, product analyst, demand analyst, competitor analyst, SEO agent, GEO agent, creative strategist, content producer, distribution planner, experiment analyst, revenue analyst, compliance reviewer, growth supervisor. CI-CORE routes tasks by cost, quality and authorized model access; agents communicate via typed task contracts and evidence IDs. No need for separate fine-tuned models initially. Evaluate baselines before training.

## End-to-end use case
AI Recruitment OS URL -> analyze product and target recruiters -> discover intent and competitors -> establish AI visibility baseline -> identify objections -> prioritize 30-day plan -> founder approves messaging/budget -> produce verified content -> publish via SocialFlow -> measure qualified traffic, signups, activation and paid conversions -> evaluate experiments -> update plan. Use own Jabady portfolio as first dogfood environment, then external paid pilots.

## Acquisition flywheel
```mermaid
flowchart LR
 A[Free URL audit] --> B[Actionable opportunities]
 B --> C[Approved paid growth plan]
 C --> D[Campaign execution]
 D --> E[Measured outcomes]
 E --> F[Retention and referrals]
 F --> A
```
Free audit must be capped, cacheable and useful without account connection. Prospect outreach only with consent/legal basis and channel compliance.

## Commercial hypotheses
Discovery free; Founder $29/month; Growth $79/month; Agency $199+/month. Not validated prices. Hybrid credits for expensive sampling, deep research, media and campaigns. Quote credit cost before approval; reserve, settle actual usage, refund failed work, immutable ledger, idempotency and budget ceilings. Example 200 founder + 100 growth + 20 agency = $17,680 MRR, $212,160 annualized revenue; 30% direct service costs implies $12,376 gross profit/month, excluding payroll, acquisition, taxes and other overhead. Not forecast. Track gross margin by workload and tenant, CAC, payback, churn, expansion, activation and contribution margin. Test willingness to pay via paid pilots. No unlimited expensive inference.

## Roadmap and gates
Days 1–15: inspect codebase, product URL onboarding, evidence store, competitor discovery, optional GSC, prompt panel. Gate: auditable useful audit for 3 internal products.
Days 16–30: two authorized model adapters, repeated samples, citations, dashboard and cost tracking. Gate: reproducible measurement and explicit interface labels.
Days 31–60: opportunity backlog, approval, campaign generator, SocialFlow adapter, credit ledger, attribution. Gate: complete approved campaign with no duplicate publishing and traceable outcomes.
Days 61–90: 5–10 external paid pilot targets, weekly interviews, price tests, retention and cost review. Gate: evidence of recurring value and sustainable contribution margin; targets not commitments.
2027: repeatable founder growth workflows and agency workspaces.
2028–2029: deeper conversion and retention integrations, multilingual markets, partner API, marketplace experiments.
2030–2035: permissioned demand graph, agent-to-agent business discovery, creator and distribution partner ecosystem, outcome-based commercial experiments. Each expansion contingent on customer evidence and compliance.

## MVP acceptance tests
1. URL onboarding creates isolated workspace and evidence-backed product profile.
2. Public competitor analysis works without GSC; private metrics unavailable are labeled.
3. Prompt run stores provenance, costs, failures and reproducible settings.
4. Visibility metric correctly handles repeated answers and missing samples.
5. Recommendations cite evidence and uncertainty.
6. Approval blocks publishing and spend until authorized.
7. Retries do not duplicate posts or credit charges.
8. Campaign outcome dashboard separates attribution from causation.
9. Tenant isolation and deletion tests pass.
10. Playwright covers onboarding to audit to approval to sandbox execution; integration tests exercise adapter errors, SSRF and prompt injection.
11. Budget ceiling and kill switch stop new work.
12. User can export evidence and revoke connections.

## Long-term ecosystem
Banyan Demand Radar discovers underserved needs from permissioned aggregate data; Growth Studio builds campaigns; Discovery Intelligence measures AI/search visibility; Distribution Network connects authorized channels and creators; Conversion Lab tests landing pages; Growth API exposes typed capabilities to external agents; Partner Marketplace offers vetted providers. Do not build marketplace until demand and supply density are proven. Do not sell personal data. Privacy-preserving aggregation only with consent and appropriate governance.

## Risks and decisions
Model variability, platform access, expensive inference, noisy attribution, competitors already executing, content quality, legal and privacy risks, scope creep. Mitigate with evidence, sampling, cost controls, approved execution, incremental rollout and revenue-focused metrics. Prioritize URL onboarding, strategy, SocialFlow integration, competitor discovery, AI visibility and objections; defer automated website remediation, marketplace and fine-tuning. These are proposed decisions, not confirmed founder commitments. No codebase inspection, competitor hands-on testing, or verified commercial forecasts performed. This public repository document contains no private group content beyond paraphrased feature summary, no personal financial details or credentials.
