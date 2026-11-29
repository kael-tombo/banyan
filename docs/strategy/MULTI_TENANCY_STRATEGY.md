# Banyan — Multi-Tenancy Strategy

## 1. Hierarchy

```
Platform
└── Organization (billing + members + governance)
    ├── OrganizationMember (owner/admin/member/viewer)
    └── Workspace = one product/brand
        ├── ProductProfile / audience / brand voice
        ├── Goals, strategies, campaigns, content
        ├── Channel connections and publications
        ├── Credits (current) → organization (planned)
        └── Analytics and activity
```

- A user may belong to multiple organizations.
- An organization may have multiple product workspaces.
- A workspace is the isolation boundary for operational data.
- Billing belongs to the organization; product limits are enforced per organization plan.
- Do not conflate user, organization, workspace, brand and social account.

## 2. Enforcement

- Server resolves the session → active organization/workspace membership on every request.
- Queries filter by `workspaceId`; nested resources are verified through their parent.
- A client-supplied workspace/product ID is never trusted; it is validated against membership.
- Cross-workspace access returns 404 to avoid existence leaks.
- The active product is stored in a cookie but re-validated server-side on every request.
- Background jobs carry workspace IDs from persisted rows, not user input.

## 3. Roles

| Role | Read | Write | Approve | Control (billing/members/delete) |
| --- | --- | --- | --- | --- |
| Viewer | ✓ | — | — | — |
| Member | ✓ | ✓ | — | — |
| Admin | ✓ | ✓ | ✓ | — |
| Owner | ✓ | ✓ | ✓ | ✓ |

Capabilities are checked server-side. UI hiding is a convenience, not security. Agency client roles are a
future extension; do not fake them with workspace memberships.

## 4. Active product switching

- Switcher posts product ID to `/api/session/product`.
- Server verifies access and sets an httpOnly cookie.
- Navigation preserves product-scoped section roots; record URLs fall back to section root.
- All data on the next request is re-fetched for the new workspace; no stale client cache.

## 5. Credits and plans under tenancy

Current: credit account per workspace, starter grant once per organization.
Planned:

- one organization balance with per-product budgets;
- plan entitlements at organization level (products, seats, credits);
- usage attribution by workspace;
- agency allocation per client.

Migration must preserve balances and idempotency; do not reset credits on migration.

## 6. Agency extension (future)

Recommended model:

```
Agency Organization
├── Agency members
├── Client Organization A (owned/managed)
│   └── Client workspaces
└── Client Organization B
```

Options:

1. **Separate client organizations** (clean isolation, more admin overhead).
2. **Client workspaces inside the agency org** (simpler, weaker isolation).

Recommendation: separate client organizations with an explicit management relationship, because brand
context leakage is the agency’s biggest fear. Only build when 10+ agencies confirm willingness to pay.

## 7. Security and privacy

- Encrypt channel credentials at rest (AES-256-GCM, existing).
- Never log tokens or full content bodies in error traces.
- Data export and deletion per workspace/organization.
- No cross-tenant learning without explicit, documented consent.
- Audit organization-level control actions.

## 8. Tests required

- Cross-workspace read/write returns 404.
- Role capability matrix enforced on every mutating route.
- Product switch cannot access an unaffiliated workspace.
- Queue job for workspace A cannot write to workspace B.
- Credit grant cannot be claimed twice by two workspaces.
- Export contains only the requested workspace's data.
