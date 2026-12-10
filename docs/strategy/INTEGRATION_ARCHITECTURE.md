# Banyan — Integration Architecture

## 1. Boundary

Banyan owns product context, strategy, content, approval, orchestration and growth intelligence.
SocialFlow.ai owns social account connectivity and publishing execution.

```
Banyan domain
  └── PublishingAdapter contract
        ├── socialflow adapter ──► SocialFlow REST/MCP ──► LinkedIn / X
        ├── manual adapter      ──► founder records live URL
        └── export              ──► copy/posting kit
```

Postiz is removed. Do not reintroduce it as a fallback. If SocialFlow is unavailable, the honest fallback is
export/manual with a recorded URL, not a hidden alternate provider.

## 2. Contract requirements

The adapter must provide:

- connect/authorize account flow;
- list connected accounts and status;
- create/schedule a post with idempotency key;
- fetch status by external ID;
- cancel a scheduled post when safe;
- return provider error classified as retryable/permanent;
- return a live URL only when confirmed.

No endpoint may be invented. If SocialFlow Lite lacks a capability, mark it unsupported rather than simulating it.

## 3. Publication state model

| Banyan state | Meaning |
| --- | --- |
| scheduled | Accepted locally, not yet sent |
| publishing | Attempt in flight |
| published | Provider confirmed, or founder recorded a live URL (manual flag) |
| failed | Permanent or exhausted retries; reason stored |
| blocked | Missing prerequisite (connection, approval, verification, credits) |

Rules:

- Never mark published on a 2xx alone if the provider response does not confirm a post.
- Persist external ID and provider response (truncated).
- A timeout is ambiguous: check status before retry to avoid double-posting.
- Unique idempotency key per content/publication.
- Credentials encrypted at rest; never logged.

## 4. Status synchronization

- Poll pending publications on a bounded schedule.
- Adopt a provider-confirmed post after a timeout instead of posting again.
- Reconcile cancellation and failures.
- Surface last sync time and reason on connection cards.
- Metrics retrieval is separate from publishing; do not claim analytics until the contract is verified.

## 5. Configuration

- `SOCIALFLOW_API_URL`, credentials/tokens via environment/secret store.
- `SOCIALFLOW_VERIFIED` must remain false until a live smoke test passes.
- `npm run smoke:socialflow -- --publish` is the gate.
- Docker Compose can run a SocialFlow Lite profile; verify health before enabling.
- No credentials in client code or public assets.

## 6. Error taxonomy

| Class | Examples | Behavior |
| --- | --- | --- |
| Auth | 401/403, expired token | Block, ask reconnect, no retry |
| Validation | 422, unsupported media/format | Fail with fix; no retry |
| Rate limit | 429, Retry-After | Retry with backoff |
| Transient | 5xx, timeout, network | Retry, then check status before final failure |
| Unknown | unrecognized response | Fail safe; record raw response; do not assume success |

## 7. Media and future channels

- No media upload claim until implemented and verified.
- Instagram/TikTok require media handling and platform-specific APIs; defer.
- Short video remains a script + manual handoff.

## 8. Tests

- Contract tests for success, auth failure, validation, rate limit, timeout, ambiguous status.
- Idempotency: retrying the same publication creates one external post.
- No double-post after timeout.
- Cross-workspace connection cannot be used.
- Smoke test gated by `SOCIALFLOW_VERIFIED`.

## 9. Current status

Adapter, status sync, MCP boundary and smoke script exist. **Live verification is blocked** by missing
credentials/accounts. The product must not claim live SocialFlow publishing until the smoke test passes.
