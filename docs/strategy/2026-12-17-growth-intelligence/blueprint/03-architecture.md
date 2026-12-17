# Architecture and data governance
![System architecture](../visuals/14-system-architecture.svg)
Banyan owns product, campaign, experiment and attribution domain. SocialFlow-lite owns provider integration, normalized observations and authorized publication. Central Brain owns generic durable orchestration. Use Go gateway, Python analysis, PostgreSQL/pgvector, Redis and object storage, Docker Compose. Introduce more services only after measured constraints.
## Contracts
Provider adapters declare capabilities, license, quota, retention, estimate cost, search, metrics, creator discovery. Publishing separate from research. All requests have tenant ID, workspace ID, idempotency key and trace ID. Reserve credits before execution; settle actual usage; release reservation on terminal failure. Record cost and provider response provenance.
## Storage
Product, Brand, Creator, SocialAccount, Content, MetricSnapshot, Hook, Format, Trend, Campaign, Experiment, Conversion, Evidence. Evidence includes source URL, retrieved_at, observation window, metric definition, provider, confidence, rights and retention. Tenant isolation and deletion propagate to derived records where required.
## Workflow
Queued -> researching -> evidence review -> draft -> awaiting approval -> authorized execution -> measurement -> evaluated; failed and canceled terminal paths; durable retry and deduplication. Approval binds plan version and budget.
## Safety and reliability
Prevent prompt injection in retrieved content; isolate tools and credentials; enforce RBAC, quotas, spend limits, audit, retries and timeouts; no implied access from an MCP listing. Validate license for display, retention, training and resale separately. Virlo standard terms reportedly restrict standalone resale and competing analytics; obtain written authorization. TikTok research access is not a commercial substitute.
![SocialFlow](../visuals/06-socialflow-architecture.svg)
![Pipeline](../visuals/13-ai-pipeline.svg)
![Lakehouse](../visuals/12-lakehouse.svg)
