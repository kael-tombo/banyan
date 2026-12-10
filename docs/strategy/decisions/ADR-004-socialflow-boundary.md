# ADR-004 — SocialFlow.ai publishing boundary

**Status:** Accepted · 2026-11-28 · Owner: CTO

## Problem

Banyan needs reliable LinkedIn/X publishing without building and maintaining every platform integration.

## Options

1. Build native platform integrations.
2. Use SocialFlow.ai as the publishing layer.
3. Keep Postiz or add multiple providers as fallbacks.
4. Export/manual only.

## Decision

Use SocialFlow.ai as the single primary publishing integration behind a `PublishingAdapter` boundary. Keep
manual/export as the honest fallback. Remove Postiz. Do not add a hidden second provider.

## Why

- Native integrations multiply API, OAuth, media and compliance work.
- A single boundary keeps Banyan's domain independent of provider specifics.
- Multiple providers create inconsistent status semantics and double-posting risk.
- Export/manual preserves the promise when the provider is unavailable.

## Impact assessment

| Dimension | Assessment |
| --- | --- |
| Implementation cost | Low–medium: one adapter, status sync, smoke tests |
| Customer impact | High: reliable publishing or an honest block |
| Revenue impact | Enables the core promise; dependency risk |
| Architectural impact | Clean provider boundary; no Postiz |
| Operational risk | High: external outage/API change can block publishing |

## Consequences

- Publishing reliability is externally dependent; this is a top risk.
- `SOCIALFLOW_VERIFIED=false` until a live smoke test passes.
- Features not supported by SocialFlow (media, other networks) are marked unsupported, not simulated.
- Provider errors must be normalized and reconciled; timeouts require status checks before retry.

## Evidence

Adapter, status sync, MCP boundary and smoke script exist; live credentials/accounts are missing. No live
publishing is claimed.

## Change conditions

- If SocialFlow cannot meet reliability/status requirements, evaluate a verified alternative through the same
  adapter contract.
- If customers demand a channel SocialFlow cannot support, add it only with verified APIs and media handling.
