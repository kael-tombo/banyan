# Banyan — Monetization Strategy

## 1. Options evaluated

| Model | Advantages | Disadvantages | Verdict |
| --- | --- | --- | --- |
| Flat subscription | Predictable, simple | Heavy AI users destroy margin; limits feel arbitrary | Reject as sole model |
| Pure usage | Cost-aligned | Unpredictable bills; adoption friction; hard to forecast | Reject at launch |
| Hybrid subscription + credits | Predictable base, capped AI cost, expandable | Requires clear credit UX | **Adopt** |
| Per-seat | Familiar B2B | Punishes collaboration; solo founder with many products underpays | Use only for extra seats |
| Per-workspace/product | Matches multi-product value | Can discourage a second product if priced too high | **Primary value metric** |
| Agency/client pricing | High ARPA, expansion | Requires agency features; support-heavy | Phase 3 |
| Enterprise contracts | High revenue | Sales/support/security cost; slow | Phase 4 |

## 2. Recommended structure

```
Subscription (operation) + included credits (AI capacity) + top-ups (overage)
```

The subscription buys the workspace, workflow and history. Credits buy variable work. A customer can always
see the cost of the next action before it runs.

## 3. What customers pay for

1. A complete distribution cycle, not a chat interface.
2. Product context that persists and improves.
3. Approval and publishing reliability.
4. Evidence of what worked.
5. Multi-product isolation.
6. Time saved versus writing and coordinating manually.
7. Agency leverage (later).

Do not market “AI tokens”. Market “cycles”, “products”, “credits” and “confirmed publications”.

## 4. Upgrade triggers

| Trigger | From → To | Why |
| --- | --- | --- |
| Second product | Free → Starter / Starter → Pro | Isolation and more credits |
| Third collaborator | Starter → Pro | Seats and approvals |
| Credit ceiling two months in a row | Starter → Pro | Better value than repeated top-ups |
| 6+ client brands | Pro → Agency | Client management and reporting |
| SSO/audit requirement | Agency → Enterprise | Governance |
| Need API/partner integration | Pro → Enterprise | Access and support |

## 5. Add-ons

| Add-on | Proposed price | Launch? |
| --- | --- | --- |
| 100 credits | $10 | Yes |
| Extra product workspace | $10/mo | After plan data |
| Extra seat | $12/mo | After team demand |
| White-label report pack | $49/mo | Only after agency build |
| API access | $99/mo | Phase 4 |
| Dedicated onboarding | $299 one-time | Design partners only at first |

Avoid more than two add-ons at launch. Complexity kills conversion.

## 6. Discounting policy

- Annual: 2 months free (≈17%).
- Design partners: 50% for 3 months in exchange for weekly feedback and a case study permission.
- Nonprofits/students: case-by-case, capped.
- No permanent “lifetime deals”; they poison unit economics and attract the wrong users.
- No discount without a reason recorded in the CRM.

## 7. Price presentation

- Show monthly equivalent on annual plans.
- Show credits included and what a typical cycle costs.
- Show the overage price before purchase.
- No hidden “AI fee”.
- Cancel in two clicks; retain access until period end.
- Currency: USD first; local currency later via Stripe.

## 8. Monetization risks

1. **Underpricing:** $29 may be too low if support and agent runs are heavier than modeled. Test $39.
2. **Credit confusion:** customers may fear a meter. Show estimates and cap automatic overages.
3. **Free abuse:** multiple accounts to get free credits. Require email/domain verification and device/org checks.
4. **Agency underpricing:** client work is high-touch; $199 may be too low. Price per client above 10.
5. **Enterprise mismatch:** do not sell enterprise until security and governance exist.

## 9. Decision

Adopt the hybrid model and launch with **Free, Starter $29, Pro $79, Agency $199 (waitlist), Enterprise custom**.
Revisit after 50 paid customers or 90 days, whichever is later, using actual cost and conversion data.
