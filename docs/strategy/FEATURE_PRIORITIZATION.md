# Banyan — Feature Prioritization

Scoring: customer value, frequency, differentiation, retention impact, implementation cost (inverse),
AI/operational cost (inverse), integration dependency (inverse). 1–5 each; 35 max.
**Status:** Built, Partial, Blocked, Planned.

## P0 — Required for the paid MVP

| Feature | Value | Freq | Diff | Retain | Cost↓ | AI cost↓ | Integr.↓ | Score | Status |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Product URL → reviewed profile | 5 | 3 | 4 | 4 | 3 | 3 | 5 | 27 | Built |
| Strategy with channels/KPIs | 5 | 3 | 4 | 4 | 3 | 3 | 5 | 27 | Built |
| Channel-native drafts | 5 | 5 | 3 | 4 | 3 | 3 | 5 | 28 | Built |
| Approval gate + edit reset | 5 | 5 | 3 | 5 | 5 | 5 | 5 | 33 | Built |
| Confirmed publishing / honest block | 5 | 5 | 4 | 5 | 3 | 5 | 2 | 29 | Partial (provider unverified) |
| First-party visits/signups | 5 | 4 | 4 | 5 | 4 | 5 | 4 | 31 | Built |
| Evidence-backed recommendation | 4 | 3 | 5 | 4 | 3 | 3 | 5 | 27 | Built |
| Credits with hold/settle/release | 4 | 5 | 3 | 4 | 4 | 5 | 5 | 30 | Built |
| Subscription + top-ups | 5 | 5 | 2 | 5 | 2 | 5 | 3 | 27 | Blocked (no billing) |

## P1 — Strengthen the wedge

| Feature | Score | Status | Note |
| --- | ---: | --- | --- |
| Mobile approval card stack | 26 | Partial | Existing approvals page; needs thumb-sized flow |
| Publishing prerequisite clarity | 29 | Partial | Must be explicit on every publish control |
| Onboarding milestone visibility | 24 | Partial | API complete; dashboard celebration missing |
| Multi-product switcher/context | 25 | Built | Keyboard + section preservation added |
| Brand voice / claims guard | 27 | Built | Must be evaluated against sample posts |
| Campaign calendar and rescheduling | 23 | Partial | Drag-and-drop not claimed |
| Export/manual publication | 26 | Built | Honest fallback |
| Weekly digest / failure alerts | 22 | Partial | Email code exists; provider unverified |

## P2 — Expansion, only after retention

| Feature | Score | Status | Condition |
| --- | ---: | --- | --- |
| Agency client portal & approvals | 24 | Planned | 10+ agency interviews, isolation verified |
| White-label reporting | 20 | Planned | Agency tier demand |
| Experiments and comparison | 22 | Partial | Needs sufficient data volume |
| Additional channels (Instagram/TikTok) | 19 | Blocked | Media upload + verified APIs |
| Advanced analytics / provider metrics | 21 | Blocked | SocialFlow metrics contract |
| Team roles and collaboration depth | 20 | Partial | Pull from team customers |
| API / MCP for customers | 18 | Partial | Security and rate limits first |

## P3 — Defer or reject

| Feature | Decision |
| --- | --- |
| Social inbox / community management | Reject: different product, high support cost |
| CRM / email marketing | Reject: HubSpot territory |
| Generic agent marketplace | Reject: no customer job |
| Native mobile app | Defer: PWA + responsive web first |
| Full media/design studio | Defer: integrate, do not build |
| Unlimited AI plan | Reject: structurally negative margin |
| Custom enterprise SSO before demand | Defer: wait for signed enterprise design partner |
| Blockchain/token anything | Reject |

## Prioritization rules

1. A P0 feature that is Partial is more important than a new P1 feature.
2. Reliability beats capability: a verified publish path is worth more than a new channel.
3. If a feature only helps acquisition but not activation/retention, defer it until retention is proven.
4. If a feature requires an unverified provider capability, it is Blocked, not Planned.
5. Any feature that increases AI cost without increasing price or retention is rejected.
