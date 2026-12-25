# Banyan / SocialFlow-lite — Growth Intelligence Strategy
Version 1.0 | 2026-12-17 | Proposed, not validated

This documentation is a consolidated reconstruction of the three December 17 strategic discussions, not a verbatim transcript. Interactive diagrams and calculators are represented as portable Mermaid and formulas. No application changes are implied.

## Vision
Founder submits product URL, confirms objective, receives evidence-backed growth strategy, approves experiments, and tracks real acquisition outcomes. Banyan owns business growth decisions; SocialFlow-lite owns authorized social data, monitoring and publishing; Central Brain owns agent orchestration. Do not reintroduce Postiz or parallel legacy distribution OS development. Preserve product-specific workspaces, budgets, approvals and memory.

## Competitive research
SpyTok (https://spytok.com/) advertises 500K+ posts, 2K+ app accounts, URL-based analysis and creative briefs. Study its product-first onboarding, hooks, format discovery and adaptation. Farmspot (https://www.farmspot.ai/home) exposes brand/creator networks, rankings, semantic search, alerts, libraries, niches, outliers and MCP. Prior public snapshot advertised MCP from $199/month after three-day trial; recheck before procurement. Views are not customers. Farmspot snapshots varied over the session: Higgsfield ~341M views / ~505 accounts, EQUALS ~224M / 26, EcoGPT ~259M /115, Hypic ~186M /86, Bump ~186M /102, Cantina ~160M /351, WingAI ~120M /103, Plug AI ~110M /248, PSL ~101M /63, Blow Up ~91M /101. EQUALS ~8.63M views/account vs Higgsfield ~676K, not a profitability comparison. Highlighted Higgsfield creator ~253M views, arithmetic ratio ~74%, not independently validated attribution. Study concentration, diversification and creator costs.
Format snapshot counts (not success rates): product demo 12369; text over footage 12051; talking head 11567; slideshow 9067; animation 4986; skit 4543; clip edit 4246; chat screenshot 3616; reaction overlay 2943; voiceover B-roll 1857.

### Competitive landscape
Direct: SpyTok, Farmspot, Virlo, Shortimize, Viral.app, Statly, Appleak, AppKittie, Peekly, AppGazers, Handler, Sandcastles, UGCLive Analytics, HiveMind, Mysocial, Spectans, Buzzlytics.
Short-form/YouTube: Exolyt, Pentos, TrendTok, Viewstats, 1of10, vidIQ, TubeBuddy, TubeLab, OutlierKit, Socialinsider.
Creative ads: Foreplay, Motion, MagicBrief, BigSpy, Minea, PiPiADS, AdSpy, PowerAdSpy, Meta Ad Library, TikTok Creative Center, Google Ads Transparency Center, Kalodata, FastMoss.
Creator operations: Modash, HypeAuditor, CreatorIQ, Upfluence, GRIN, inBeat, Billo, Insense, JoinBrands, SideShift, Collabstr.
Listening/market: Brandwatch, Talkwalker, Brand24, Mention, SparkToro, GummySearch, Exploding Topics, Glimpse, Google Trends, BuzzSumo, Similarweb, Sensor Tower, Appfigures.
Providers: EnsembleData, ScrapeCreators, Apify, Bright Data, official YouTube/Meta/TikTok APIs.
Research shortlist, not individually tested. Appleak/AppKittie/Peekly connect app economics, organic content, ads, onboarding and paywalls; AppGazers agent-accessible app research; Handler production; Sandcastles workflow; Viral.app creator operations; Shortimize scalable monitoring.
Sources to recheck: https://dev.virlo.ai/docs ; https://dev.virlo.ai/pricing ; https://virlo.ai/ ; https://www.farmspot.ai/integrations/mcp ; https://appleak.app/ ; https://www.appkittie.com/ ; https://peekly.app/ ; https://appgazers.com/ ; https://gethandler.ai/ ; https://sandcastles.ai/ ; https://www.shortimize.com/ ; https://viral.app/ ; https://github.com/Statlyio/statly .
Prior advertised figures: Virlo 40M+ videos, $49/$199/$499 plans; Handler from $39; Sandcastles $49/$99/$499; AppGazers 45 MCP tools. Verify current pricing and rights.

## Strategy
Buy intelligence before building collection infrastructure. Virlo as candidate research input for Banyan; Farmspot specialist network evaluation. Standard Virlo terms reportedly restrict standalone resale, competing analytics substitutes and replication training. Obtain written authorization for SocialFlow-lite redistribution. TikTok Research Tools are not a commercial access route. Public accessibility does not imply unrestricted use.
12 domains: market, product, competitor, audience, content, creator, trend, distribution, conversion, revenue, retention, opportunity.
Growth genome: product, market, audience, model, pricing, acquisition, content, distribution, conversion, retention, reputation, economics, opportunities, risks.
Content genome: hook mechanism/medium, format, narrative, emotion, proof, editing, audience, product placement, CTA, duration, complexity, rights, performance and conversion. Learn abstract patterns, not copy creators.
Four distribution archetypes: star creator, distributed creator network, brand-led network, hybrid organic/paid/affiliate. Measure concentration, productivity, diversification, conversion and cost.
Lifecycle: discover idea, validate demand via waitlist, build, distribute, acquire, learn. Pre-launch validation and growth operations are complementary, not separate MVPs.
25 opportunities: viral explorer, app growth intelligence, competitor scanner, social data API, hook API, creator graph API, trend API, opportunity finder, validation OS, UGC OS, creative experiments, growth digital twin, product teardown, demand radar, community intelligence, review intelligence, creator performance, network optimizer, saturation radar, content genome, social MCP, attribution, multilingual trends, white-label OS, managed growth. Keep as options, not simultaneous products.

## Architecture
```mermaid
flowchart TD
 A[Founder / product workspace] --> B[Banyan Growth OS]
 B --> C[Central Brain agent runtime]
 C --> D[SocialFlow-lite Go gateway]
 C --> E[Media intelligence]
 C --> F[Market data gateway]
 C --> G[Conversion gateway]
 D --> H[Official APIs / licensed providers]
 E --> I[Cloud and local inference]
 F --> J[Authorized market data]
 G --> K[Analytics / CRM / payments]
 H --> L[Evidence and growth graph]
 I --> L
 J --> L
 K --> L
 L --> B
```
SocialFlow-lite registry: capabilities, auth, quotas, cost accounting, scheduling, policy enforcement, provider-specific adapters, normalized evidence, rights, retention, timestamps, confidence. Separate publishing authorization from discovery. Go REST/MCP/webhooks; Python FastAPI intelligence; PostgreSQL/pgvector, Redis, object storage, Docker Compose; OpenTelemetry/Prometheus/Grafana. Add Kafka, ClickHouse or graph DB only with measured need.
APIs: POST /v1/discovery/search, /v1/research/jobs, /v1/tracking/accounts, /v1/content/analyze, /v1/content/publish; GET /v1/research/jobs/{id}, /v1/trends, /v1/outliers, /v1/creators, /v1/brands/{id}/network, /v1/usage, /v1/capabilities.
Provider interface: Name, Capabilities, SearchContent, DiscoverCreators, GetMetrics, EstimateCost. Preserve original provenance and permitted uses. Data classes: customer-owned, licensed, public, derived, first-party outcomes. Bronze raw where allowed, silver normalized, gold insights. Entities: Product, Brand, Creator, SocialAccount, Content, MetricSnapshot, Hook, Format, Trend, Campaign, Experiment, Conversion, Evidence.
Pipeline: authorized ingestion -> speech/OCR/vision/text/metrics -> embeddings/entities/taxonomy -> robust statistics -> agent reasoning -> evidence verification -> executable recommendation. Tools candidates: Whisper, FFmpeg, OpenCV, PaddleOCR, CLIP/SigLIP, multilingual embeddings, Polars, NumPy, scikit-learn. Local GPUs later for repetitive enrichment where data rights permit.
Agents: product analyst, market researcher, competitor analyst, trend hunter, viral analyst, hook analyst, creator scout, strategist, creative director, scriptwriter, media producer, distribution, experiment analyst, revenue analyst, compliance, growth director. Durable workflows, checkpoints, retries, idempotency, budget limits, audit, human approval.
Platforms to evaluate: TikTok, Instagram, YouTube, LinkedIn, Reddit, X, Facebook, Pinterest, GitHub, Product Hunt, Hacker News, App Store, Google Play, G2, Capterra, Trustpilot, search, newsletters, podcasts, forums. Expose actual capability coverage, not misleading platform counts.

## Analytics and experiments
Outlier multiplier = views / median comparable posts at same age. Robust score = (log(1+views)-median)/(1.4826*MAD+epsilon). Include sample size, velocity, paid amplification, engagement quality, freshness, audience fit, rights and cost. Opportunity heuristic = (0.20*demand+0.20*velocity+0.25*fit+0.20*conversionPotential+0.15*(100-saturation))*(0.5+0.5*confidence/100)-0.10*cost, clamp 0..100. Unvalidated weights. Earlier simpler heuristic: 25% virality, 35% relevance, 15% freshness, 25% estimated conversion. Never present as trained prediction.
Digital twin scenario: impressions=posts*reach; visits=impressions*CTR; signups=visits*signup rate; paid=signups*paid rate; new MRR=paid*price; modeled CAC=budget/paid; revenue payback=budget/new MRR (not gross-margin payback). Example 30 posts*5000 impressions, 1% CTR, 10% signup, 10% paid = 15 customers, $285 new MRR at $19, $33.33 CAC with $500 budget.
Experiment example: AI Recruitment OS, HR directors/agencies, LinkedIn and Shorts, workflow demo vs problem story vs comparison, $100 cap, 14 days, qualified leads/demo bookings; no fabricated testimonials or unapproved publication.
```mermaid
flowchart LR
 A[URL] --> B[Product DNA] --> C[Research] --> D[Hypothesis] --> E[Approval] --> F[Original creative] --> G[Publish] --> H[Conversions] --> I[Evaluate] --> C
```
Growth Director persistent interface: market signal, competitor change, recommended experiment, approval request. Dashboard: overview, intelligence, viral explorer, competitors, trends, opportunities, creators, campaigns, experiments, revenue. Numbers in previous mockups were fictional.

## Economics and profitability
All percentages below are subjective judgments, not calibrated probabilities. No traction, code or cost audit. 12 months, limited capital, basic operating profit before full founder salary.
Prior estimates: functional MVP 95%; first payer 85%; $1k MRR 70%; basic profitability 65%; $5k MRR 40%; $10k MRR 25%; $50k MRR 7%; $1M ARR 4%. Banyan alone 55–70%, SocialFlow-lite alone 30–45%, integrated 60–75%. Scheduler 15–25%, AI scheduler 20–35%, distribution OS 35–45%, intelligence 45–60%, intelligence + execution 55–70%, plus managed services 65–80%, premature full ecosystem 10–25%. Midpoint change 40% to 62.5% = 22.5 percentage points, 56.25% relative. These are illustrative scenario judgments and should not be used as investment forecasts.
Risks: scope creep, founder attention fragmentation, weak sales, platform dependency, weak differentiation, variable costs, unproven outcomes, reliability. Qualitative opportunity score ~7.4/10; not evidence of product-market fit.
Pricing hypotheses: free explorer; Founder $29 (variable cost $8); Growth $79 ($22); Agency $199 ($60). Fees 4%, fixed $250, marketing $300. Revenue=29F+79G+199A; variable=8F+22G+60A; profit=.96*revenue-variable-fixed-marketing-salary. At 30/15/5 customers: $3050 revenue, $870 variable, $122 fees, $550 fixed/marketing, $1508 operating profit before salary/taxes. Contribution per customer $19.84/$53.84/$131.04; break-even 28/11/5 respectively. $10k MRR requires 345/127/51 customers if single plan. Hybrid illustration 100 founders,40 growth,10 agencies,4 managed clients at $500 = $10,050 monthly revenue ($8050 SaaS).
Offer tests: audit $49–99; launch $199–499; managed $500–1500/month; SaaS $29–199. Services require labor; do not equate revenue with scalable profit.
Virlo prior list rates: raw $.01, search $.05, outlier $.10, creator check $.15, hooks $.25, research $.50, enriched $1.50. 100/1000/10000/100000 accounts daily at 30 checks: $450/$4500/$45000/$450000 per month; weekly four checks $60/$600/$6000/$60000. Adaptive hot/warm/normal/cold scheduling. Initial pilot hosting/data/AI budget $129–224 monthly, plus Farmspot $199 if purchased; verify plans/API billing and commercial rights.
Scenario exit MRR year1/2/3: conservative $1k/$3k/$5k; base $5k/$15k/$30k; optimistic $15k/$55k/$100k; failure $0–100. Not forecasts.
Milestones: concept 30–45%; MVP 40–55%; five unrelated payers 55–65%; ten renewals 65–80%; $3k MRR healthy margin 75–85%; repeatable acquisition/retention 80–90%. Subjective, not statistical. Profit including founder salary must be demonstrated.
Do not rely on projected revenue for essential commitments.

## Execution
First customer: app founders/indie hackers (proposed narrowing). P0: workspaces, URL profiling, growth goal, competitor and audience discovery, provider adapter, evidence registry, viral search, outliers, hooks/formats, original creative brief, growth plan, credits, experiments, approvals. P1: publishing integration, tracking links, first-party conversions, alerts, Growth Director. P2: creator marketplace, paid intelligence, advanced prediction, digital twin.
30 days: benchmark providers on same products, integrate one authorized provider, sell reports, interview 20 founders, recruit five paid pilots. 90-day targets: $500/$1500/$3000 MRR at days 30/60/90; targets not predictions. 12-week plan: weeks 1–2 provider/profile; 3–6 creative intelligence and graph; 7–8 approved execution; 9–12 attribution and commercial validation.
Pilot products: AI Recruitment OS, Fans-OS, SocialFlow-lite, Jabady, Barber SaaS, MMA AI Combat Coach, Banyan. Targets: useful report under 10 min, 80% relevance, 70% time saved, 100% evidence-backed recommendations and attribution configured, 10 experiments/product, 5–10 independent payers.
Benchmark weights: relevance 20, freshness 15, evidence 20, API/MCP 10, license 15, cost 10, actionability 10. Score each 1–5; weighted sum /5. No benchmark results yet.
North star: verified acquisition outcomes per active workspace; supporting retention, contribution margin, qualified leads and experiment completion. SocialFlow-lite internal first, shared Jabady next, developer beta only after rights and demand, independent infrastructure later.
2027–29 ambition: intelligence MVP -> campaign execution -> experiments/creator ops -> multi-product Growth OS -> outcome ecosystem. Commercial gates govern expansion.
## Limitations
No authenticated competitor testing, dataset audit, actual revenue verification, repository code audit, or commercial agreement review. Original interactive UI and all verbatim wording are not preserved here. This file deliberately avoids personal financial details because the repository is public.
