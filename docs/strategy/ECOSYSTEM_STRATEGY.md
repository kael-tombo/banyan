# Banyan — Ecosystem Strategy (RocketLaunch.ai)

## 1. Boundary

| Layer | RocketLaunch.ai | Banyan |
| --- | --- | --- |
| Market discovery | ● | ○ |
| Competitor/market research | ● | Consumes approved context |
| Positioning/GTM strategy | ● | Consumes approved strategy inputs |
| Launch planning | ● | Executes distribution cycles |
| Product distribution context | Handoff | ● Owns and maintains |
| Content/campaign execution | ○ | ● |
| Publishing/approval | ○ | ● |
| Performance/learning | Shared where consented | ● Owns distribution outcomes |

**Rule:** each product must be independently valuable. Banyan cannot require RocketLaunch, and RocketLaunch
cannot require Banyan.

## 2. Integration options

| Option | Value | Cost | Risk | Recommendation |
| --- | --- | --- | --- | --- |
| Manual export/import of a product brief | Low cost, immediate | Low | Low | Start here |
| Shared identity (SSO between products) | Convenience | Medium | Coupling, security | Phase 2 if demand |
| Shared organization/workspace model | Unified account | High | Data model coupling | Only with a clear customer pull |
| Shared product profile via API | Avoids re-entry | Medium | Versioning/ownership | Phase 2 |
| Cross-product subscription | Bundled pricing | High | Masks standalone value | Avoid until both retain independently |
| Unified analytics | Holistic view | High | Privacy/attribution | Later |

## 3. Recommended sequencing

1. **Now:** a documented “handoff brief” format (Markdown/JSON) that a founder can paste into Banyan.
2. **After Banyan retention is proven:** a one-click import from RocketLaunch with explicit field mapping.
3. **Only if both products have paying overlapping customers:** shared identity and billing.
4. **Never:** make Banyan’s onboarding depend on a RocketLaunch account.

## 4. Commercial models

| Model | When | Notes |
| --- | --- | --- |
| Independent subscriptions | Default | Cleanest; each product stands alone |
| Bundle discount | Overlap >30% of customers | 10–15% bundle, not a permanent discount |
| Referral fee | Partner-led | Transparent, capped |
| Shared org billing | Only after shared identity | Complex; defer |

## 5. Data and consent

- A product brief is customer-owned; import requires explicit action.
- Do not share performance data between products without consent.
- Do not use RocketLaunch customer data to train Banyan models.
- Document retention and deletion across both products before any shared identity.

## 6. Strategic value

The ecosystem can increase lifetime value and acquisition if the handoff is frictionless. It can also distract
and create coupling that slows both products. The test is simple: does the integration increase activation or
retention for customers who already use both? If not, do not build it.
