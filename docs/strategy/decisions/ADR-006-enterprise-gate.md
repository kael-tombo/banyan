# ADR-006 — Enterprise motion gated behind security and governance

**Status:** Proposed · 2026-11-28 · Owner: CEO/CTO

## Problem

Enterprise contracts are attractive but require SSO, audit export, retention controls, security reviews and
support commitments that do not exist yet. Selling enterprise early consumes the roadmap and creates
contractual risk.

## Decision

Do not run an enterprise sales motion until:

- SSO/SAML and SCIM exist;
- audit events are exportable;
- retention/deletion policy is implemented and documented;
- a security review/pen test is complete;
- an SLA and support model are defined;
- at least one design partner has signed a paid pilot covering implementation cost.

## Impact assessment

| Dimension | Assessment |
| --- | --- |
| Implementation cost | High: SSO, SCIM, audit, retention, security review |
| Customer impact | Required for enterprise buyers; neutral for founders |
| Revenue impact | High per contract; long sales cycle |
| Architectural impact | Identity, audit and data-governance layers |
| Operational risk | Contractual SLAs, security incidents, support cost |

## Consequences

- Enterprise revenue starts later.
- The product remains focused on self-serve founders.
- Enterprise requirements are documented but not built speculatively.

## Change conditions

A signed enterprise design partner with a paid pilot and a completed security review.
