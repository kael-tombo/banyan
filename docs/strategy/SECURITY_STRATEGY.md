# Banyan — Security Strategy

## 1. Assets

- Customer product/content and unpublished strategy.
- Social account credentials/tokens.
- Session cookies and API tokens.
- Billing/customer data (future).
- Model prompts and outputs.
- Audit and activity records.

## 2. Current controls (implemented)

| Area | Control |
| --- | --- |
| Passwords | bcrypt hashing |
| Sessions | httpOnly, secure in production, DB-backed, hashed tokens |
| OAuth | Provider accounts linked to user |
| Authorization | Server-side membership/role checks on routes |
| Tenancy | Workspace-scoped queries; 404 on cross-tenant IDs |
| CSRF | Same-origin enforcement on mutations |
| Input | zod validation, 512 KB body cap |
| Rate limit | Redis sliding window with in-process fallback |
| SSRF | Protocol/DNS/redirect/size-safe fetch for URL intake |
| Secrets | AES-256-GCM for channel credentials; env validation |
| Worker | Bearer secret, no public domain |
| Audit | ActivityEvent for material actions |
| Headers | Next.js defaults; verify CSP/HSTS before launch |

## 3. Required before paid launch

1. Production cookie flags (`Secure`, `SameSite=Lax/Strict`), session rotation on login.
2. Full route guard audit: every mutating API checks role and workspace.
3. Rate-limit coverage on auth, publishing, credits, AI routes.
4. Secret scanning and no secrets in logs/build artifacts.
5. Dependency audit and pinned versions.
6. Backup + restore test for Postgres.
7. Incident response runbook (data exposure, duplicate post, billing error).
8. Data export/deletion path tested.
9. CSP and security headers validated.
10. Penetration test or at least an external review before enterprise sales.

## 4. AI-specific security

- Prompt injection from scraped pages must not grant tool access.
- Tool calls signed and scoped; agents cannot publish/approve/change billing.
- No chain-of-thought or system prompts exposed to customers.
- Model provider data retention configured; no training on customer data by default.
- Redact secrets and personal data from prompts where possible.

## 5. Data protection

- Encrypt in transit (TLS) and at rest (provider-managed + app-level for credentials).
- Workspace isolation as the primary boundary.
- Retention policy per data class; document before enterprise.
- Backups encrypted; restore tested quarterly.
- Subprocessors listed publicly (hosting, DB, Redis, email, model, SocialFlow).
- DPA available before enterprise; not before.

## 6. Enterprise readiness gaps

| Requirement | Status |
| --- | --- |
| SSO/SAML | Not built |
| SCIM | Not built |
| Audit log export | Partial (events exist, no export) |
| Custom retention | Not built |
| Role granularity | Basic (viewer/member/admin/owner) |
| SOC 2 / ISO 27001 | Not started |
| Data residency | Not supported |
| Customer-managed keys | Not supported |
| Uptime SLA | Not offered |

Do not sell enterprise until the required items are real. A security questionnaire answered with “roadmap”
is a churn risk.

## 7. Incident response

1. Detect and contain (revoke sessions/tokens, pause publishing).
2. Assess scope and affected workspaces.
3. Fix root cause; verify with tests.
4. Notify affected customers within the contractual/legal window.
5. Write a post-incident record: timeline, impact, cause, prevention.
6. No silent retries after duplicate-posting incidents.

## 8. Security metrics

- Auth failures and lockouts.
- Cross-tenant access attempts (should be zero successes).
- Expired credentials and failed connections.
- Dependency vulnerabilities by severity.
- Time to patch critical issues.
- Backup restore success.
