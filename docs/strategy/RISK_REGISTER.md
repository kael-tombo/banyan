# Banyan — Risk Register

Probability and impact: H/M/L. Owner roles are functional, not named individuals.

| # | Risk | P | I | Early warning | Mitigation | Contingency | Owner |
| --- | --- | --- | --- | --- | --- | --- | --- |
| R1 | SocialFlow.ai cannot provide reliable publishing | H | H | Smoke test fails; token expiry; status mismatch | Adapter boundary; honest export fallback; live smoke before enabling | Narrow claim to planning/export; find verified provider | CTO |
| R2 | Social platform API changes | M | H | Provider deprecations; posting failures | Provider abstraction; retries; status reconciliation | Pause affected channel; communicate | CTO |
| R3 | LLM provider dependency/price shock | M | H | Cost per cycle rises >2×; model deprecation | Router, provider adapters, price table, credits | Switch models; cap usage; reprice | CTO |
| R4 | AI inference costs erase margin | H | H | GM <50% at average usage | Credits, routing, caching, per-cycle budgets | Raise prices; reduce included credits | CFO/CTO |
| R5 | Weak differentiation vs scheduler + ChatGPT | H | H | “Buffer plus AI” objection; low conversion | Sell the cycle/record; proof of time saved and outcomes | Reposition or narrow to a specific niche | CEO |
| R6 | Low willingness to pay | M | H | Trial→paid <3% at $29 | ICP interviews; design-partner prepay; pricing tests | Lower entry price or change wedge | CEO |
| R7 | Feature scope explosion | H | M | Roadmap grows faster than activation | Kill criteria; P0 discipline; one loop | Cut non-loop features | CPO |
| R8 | Poor onboarding/activation | M | H | <40% complete first cycle | Guided cycle; milestone visibility; 1:1 onboarding | Redesign onboarding before acquisition | CPO |
| R9 | Low retention | M | H | 30-day repeat <30%; churn >5% | Weekly habit, digests, recommendations | Interview churned; narrow ICP | CEO |
| R10 | Multi-tenant data leakage | L | H | Cross-workspace 404 failures; audit anomaly | Server-side scoping, tests, least privilege | Incident response; notify; audit | CTO |
| R11 | AI hallucination/unsafe claims | H | M | Claims guard flags; customer complaints | Approval gate, claims guard, evaluations | Disable offending prompt/model; review | CPO |
| R12 | Agent execution failure/duplicate post | M | H | Failed jobs; duplicate external IDs | Idempotency, leases, status reconciliation | Pause publishing; manual audit | CTO |
| R13 | Privacy/compliance breach | L | H | DPA requests; data subject requests | Data map, retention, encryption, access control | Legal review; delete/export | CTO |
| R14 | Overcomplicated pricing | M | M | Support questions; checkout drop-off | Simple 3 paid plans; credit calculator | Simplify to subscription-only | CEO |
| R15 | Enterprise requirements before readiness | M | H | SSO/security questionnaires | Defer enterprise; document gaps | Partner or decline | CEO |
| R16 | Excessive infrastructure cost | M | M | Cost per workspace >$8 | Modular monolith, pooled resources | Optimize; reprice | CTO |
| R17 | Founder execution capacity | H | H | Roadmap slips; support backlog | Narrow scope; contractors; kill criteria | Raise or slow growth | CEO |
| R18 | Key-person dependency | M | H | Decisions bottleneck | Document decisions; cross-train | Hire #2 | CEO |
| R19 | Payment/billing failure | M | M | Webhook errors; failed invoices | Stripe, idempotent webhooks, dunning | Grace period; manual reconciliation | CFO |
| R20 | Reputational damage from fake claims | L | H | Marketing claim without evidence | Claim-to-evidence checklist | Retract publicly; fix | CMO |

## Top three

1. **R1/R2 publishing dependency** — without reliable publishing, the category promise collapses.
2. **R5/R6 differentiation and willingness to pay** — the product can be good and still not a business.
3. **R4 AI cost** — a generous plan can silently destroy margin.

## Review cadence

- Weekly: R1, R8, R12, R16.
- Monthly: R5, R6, R9, R4.
- Quarterly: full register; update probability/impact with evidence.

## Escalation

Any risk that becomes an incident (data exposure, duplicate publishing, billing error) gets a written incident
record within 48 hours: timeline, impact, root cause, fix, prevention. No silent retries.
