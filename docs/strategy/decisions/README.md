# Strategic Decision Records

Format: problem → options → trade-offs → recommendation → evidence → change conditions.
Statuses: Proposed, Accepted, Rejected, Superseded.

| ID | Decision | Status | Date |
| --- | --- | --- | --- |
| ADR-001 | Modular monolith + worker instead of microservices | Accepted | 2026-11-28 |
| ADR-002 | Hybrid subscription + credits instead of unlimited/flat AI | Accepted | 2026-11-28 |
| ADR-003 | Beachhead: technical solo founders, not agencies/enterprise | Accepted | 2026-11-28 |
| ADR-004 | SocialFlow.ai as the only publishing integration; export fallback | Accepted | 2026-11-28 |
| ADR-005 | No agency tier until client isolation and approvals are verified | Proposed | 2026-11-28 |
| ADR-006 | No enterprise motion before SSO/audit/security evidence | Proposed | 2026-11-28 |

Rules:

- Do not change an Accepted decision silently. Add a new ADR that supersedes it.
- Distinguish validated decisions from temporary assumptions and experiments.
- Every ADR names the condition that would reverse it.
