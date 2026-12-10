# Banyan — Business Model

## 1. Recommendation

**Hybrid subscription + included credits + metered top-ups.**

- Subscription prices the *operation*: products, seats, history, approvals, integrations.
- Credits price *variable AI work*: strategy runs, drafts, rewrites, analysis.
- Annual plans are priced at ten months.
- No unlimited AI plan. No pure usage-only pricing at launch.

This aligns revenue with the value (an operating workspace) while protecting gross margin from agentic cost variance.

## 2. Value metric

The primary value metric is an **active product workspace**: one product with its own profile, strategy,
content, channels, approval history and analytics.

Why not seats: a solo founder with three products gets more value than a five-person team with one product.
Why not posts: it encourages low-quality volume and is already commoditized by schedulers.
Why not AI tokens: customers do not buy tokens; they buy a completed distribution cycle.

Credits are a secondary meter, not the headline unit.

## 3. Revenue streams

| Stream | Launch | Notes |
| --- | --- | --- |
| Monthly subscription | Yes | Starter, Pro, Agency |
| Annual subscription | Yes | 10× monthly; improves cash and retention |
| Credit top-ups | Yes | $10 per 100 credits; 12-month expiry |
| Additional workspaces | Later | $10/product/month above plan limit |
| Additional seats | Later | $12/seat/month on Pro/Agency |
| White-label / client portal | Later | Agency add-on only after built |
| Enterprise contract | Year 2+ | From $24k/year + onboarding; SSO, audit, SLA |
| API/partner access | Year 2+ | Priced only after usage data |

## 4. Why hybrid

- **Predictable base revenue** funds support and infrastructure.
- **Credits cap AI downside** and make cost visible to the customer.
- **Expansion is natural**: more products, more seats, more credits, agency clients.
- **No negative-margin unlimited tier.**
- Customers can understand “what is included” without token math.

Risks: credit confusion and overage anxiety. Mitigate with a visible estimate before every billable action,
a balance in the header, and top-ups that never block an urgent approval.

## 5. Cost structure

| Cost | Nature | Control |
| --- | --- | --- |
| Model inference | Variable, per run | Routing, caching, output limits, credits |
| Infrastructure | Semi-fixed per workspace | One modular monolith, pooled DB, usage caps |
| SocialFlow / publishing | Variable per account/post | Pass-through limits, plan channel caps |
| Support | Variable with complexity | Self-serve docs, design-partner onboarding, plan SLAs |
| Payment fees | ~2.9% + $0.30 | Card-fee assumption; no processor connected yet |
| Human review/QA | Fixed early, then variable | Evaluation set, spot checks, not per-draft review |

## 6. Expansion logic

1. Founder adds a second product → upgrade Starter→Pro.
2. Founder invites a collaborator → seat add-on or Pro.
3. Founder hits credit ceiling → top-up or upgrade.
4. Agency adopts → Agency plan and client workspaces.
5. Company needs governance → Enterprise.

Each expansion must be triggered by real usage, not artificial limits on the core loop. Do not paywall
approval or publishing; those are trust features and must exist on every paid plan.

## 7. Free tier

Free is a capped acquisition product, not a charity. Its exact limits live in `PRICING_STRATEGY.md` §1; do not
restate them here. The commercial rules are: no card, no rollover, no auto-renewing paid features, and an
upgrade prompt at the second product or an added channel.

Current code grants **50 credits once per organization**, not the proposed 25 per month. Billing and plan
enforcement are not built. Target free→paid conversion: 4–6% within 60 days (hypothesis; validate).

## 8. What is included on every paid plan

- Human approval gate and edit-resets-approval.
- Honest publication status.
- First-party tracked links and visits/signups.
- Export of content and data.
- Workspace isolation.
- Credit balance and usage history.

These are not upsells. Charging separately for trust would undermine the category promise.

## 9. Financial principles

- Target blended gross margin ≥70% at average usage; ≥60% at the 90th-percentile heavy user.
- CAC payback <6 months for self-serve; <12 months for agency-assisted.
- No paid acquisition until activation ≥30% and 30-day repeat cycle ≥30%.
- Annual prepay is preferred but not forced.
- Price increases are grandfathered for 12 months for existing customers.

## 10. Conditions that would change the model

- If AI cost per cycle falls below $0.10 at scale, simplify to subscription-only with generous fair use.
- If customers strongly prefer unlimited, offer a high-priced “fair use” tier with hard operational caps —
  only after cost data proves it safe.
- If agencies dominate revenue, move to per-client pricing with a platform fee.
- If SocialFlow pricing makes per-post pass-through expensive, renegotiate or move publishing to a
  bring-your-own-account model.
