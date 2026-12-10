# Monid Free Social API — assessment (Phase 7 gate)

Date: 2026-12-11. Status: **assessed, not integrated.** Sources read on that date: monid.ai landing page for the free
social API (freeapi.so redirects there), monid.ai, monid.ai/SKILL.md, monid.ai/docs, monid.ai/legal/terms (updated
2026-11-23), github.com/monid-ai/monid. **Not yet read:** the API reference, `openapi.json`, the status page, and the
Reddit, TikTok and YouTube terms Monid defers to.

## What is verified

| Question | Answer from Monid's pages |
| --- | --- |
| What it is | Monid, Inc.: a "tool layer for AI agents" — REST API (`https://api.monid.ai`, Bearer key), remote MCP (`https://mcp.monid.ai/v1`), CLI (`@monid-ai/cli`), an agent skill, x402 pay-per-call |
| Account | Required; API keys created in the Monid app; new accounts get $1 credit, no card |
| Free endpoints | Reddit: search, subreddit-posts, post, comments, user · TikTok: search, profile, videos, video, comments, transcript · YouTube: search, video, transcript, comments, channel, channel-videos (paths under `/free/...`) |
| Parameters, pagination, response shapes | **Not documented on the pages read** — must come from the API reference / OpenAPI before any code |
| Limits | 50 calls/hour and 200/day across the three platforms (300/day across all free tools); reset 00:00 UTC; empty results not counted. How limits are signalled (status, headers): not stated |
| Paid | Pay-as-you-go per call (e.g. Reddit search $0.0003); prices may change at any time (§5.1) |
| Data source | **Not stated.** The open-source repo is a connector framework whose catalog includes Apify actors; whether Reddit/TikTok/YouTube results come from official APIs or scrapers is not said |
| SDK | None; no Go SDK. The repo (MIT, Deno/TS) is a provider framework, not a client |
| Terms | §3.1 licence to use Results in your products "including by making Results available to End Users"; §3.3 no reselling as an API or building a substitute; **§4.2/§7.2 rights and storage only as the underlying Provider Terms allow**; services "AS IS", may be suspended (§10) |

## The conflict this creates

Banyan's own rule (trend radar, `src/lib/research/trends/types.ts`; TD-26) is: *official access only, never
scraping.* TikTok has no public search API (Banyan lists it as `no_api`); Reddit's commercial use needs Reddit's
approval (TD-27). A free third-party endpoint that returns TikTok search and Reddit comments without platform keys
is, unless Monid says otherwise, very likely sourced outside those platforms' official programmes — and Monid's
terms pass the platforms' terms through to us (§4.2, §7.2). Using it would contradict Banyan's honesty principle
("real integrations", "evidence") at the data-provenance level.

YouTube is the exception that needs no Monid: Banyan already reads YouTube through the official Data API when
`YOUTUBE_API_KEY` is set.

## Recommendation

1. **Do not integrate Monid for customer workspaces now.** Ask Monid in writing where Reddit, TikTok and YouTube
   free results come from, and whether storing them for a customer's research view is permitted under those
   sources' terms.
2. **If the answer is official sources or licensed data:** add Monid as one more trend-radar provider (ADR-12), in
   TypeScript (no Go SDK exists; the consumer is Banyan), behind `MONID_API_KEY` and a feature flag, `licence:
   provider_terms`, shown on the radar with its source named.
3. **If the answer is scraping:** keep TikTok as `no_api`; use Reddit's official API after approval; use YouTube's
   official API. Monid may still be used manually by the founder for their own research (internal use), not inside
   the product.

## Design, if the gate passes (proposed, not built)

- **Where:** `src/lib/research/trends/providers/monid.ts`, implementing the radar provider interface. No new service,
  no new MCP server; Banyan's existing read-only MCP and agent tools expose radar results as they do today.
- **Configuration:** `MONID_API_KEY`, `MONID_ENABLED`, `MONID_MAX_PER_HOUR` (default 50), `MONID_MAX_PER_DAY`
  (default 200), all overridable; the limits are read from responses when Monid documents headers.
- **Quota:** one shared counter per deployment in Redis (fixed windows aligned to 00:00 UTC), checked before each
  call; per-process fallback refuses rather than overspends. Response cache keyed by (platform, operation, query),
  TTL 6 h, with `retrieved_at` shown.
- **Normalization:** into the radar's existing `TrendItem` (id, platform, title, url, author, published_at,
  retrieved_at, engagement with missing ≠ 0, provider = `monid`).
- **Safety:** every text field passes through `src/lib/ai/untrusted.ts` before reaching a prompt; results are data,
  never tool instructions; the key never leaves the server.
- **Usage ledger:** a row per call (workspace, provider, platform, operation, cache hit, status, latency, error
  class) — reuse `ActivityEvent` or a small `ProviderCall` table, decided at implementation.
- **Tests:** fixture-based contract tests from real recorded responses (recorded once with a key, with personal data
  removed), quota and cache unit tests, an injection test, and a live smoke script that runs only with a key.
- **Rollout:** dev → founder's own workspace → flag per workspace.

## Effort, if the gate passes

About 3–4 days including tests, once the API reference has been read and one real response per operation recorded.
