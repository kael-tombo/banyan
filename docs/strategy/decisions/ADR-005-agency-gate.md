# ADR-005 — Agency tier gated behind client operations

**Status:** Proposed · 2026-11-28 · Owner: CEO/CPO

## Problem

Agencies have high pain and budget, but Banyan does not yet have client approval portals, consolidated
reporting, white-label output or usage allocation. Selling Agency now would create custom work and churn.

## Decision

Offer an agency **waitlist** and interviews, but do not sell an Agency plan until:

1. Client organizations/workspaces are isolated and tested.
2. Client approval links work without granting full account access.
3. Consolidated reporting is accurate and exportable.
4. Usage allocation per client is visible.
5. Support cost per agency account is modeled.

## Impact assessment

| Dimension | Assessment |
| --- | --- |
| Implementation cost | High: client orgs, approvals, reporting, allocation |
| Customer impact | High for agencies; no impact on solo founders |
| Revenue impact | Higher ARPA, but support-heavy |
| Architectural impact | New client-management layer |
| Operational risk | Context leakage, permission complexity, support load |

## Consequences

- Near-term revenue leaves agency money on the table; that is deliberate.
- Prevents premature complexity and custom contracts.
- Agency interviews still run in parallel to validate demand.

## Change conditions

Three agency design partners complete a paid pilot with client approvals and reporting, and support cost is
covered by the proposed $199+ price.
