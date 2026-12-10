# Go / No-Go Criteria

**Decision date:** day 30. **Owner:** founder. **Evidence:** interview tracker, payment records, publishing log, price-test sheet.

These thresholds are **judgments**, not industry benchmarks. They are set to force a decision on a small sample. Change them before the test starts, not after seeing the data.

## 1. Gates

| Gate | Question | Pass threshold | Evidence | If fail |
| --- | --- | --- | --- | --- |
| G0 Recruitment | Did we hear from the right people? | 20 interviews; ≥16 primary ICP; ≥12 not existing contacts | Tracker | Extend recruitment, do not lower the bar |
| G1 Problem | Is the problem recent and frequent? | ≥12/20 had an episode in last 30 days; ≥10/20 weekly or per release | Coded interviews | PIVOT or NO-GO |
| G2 Cost | Is it expensive enough to matter? | ≥8/20 report ≥2 hours per episode or ≥$50/month current spend | Coded interviews + bills | Narrow to a more expensive problem |
| G3 Payment | Will they pay now? | ≥5/20 prepay 3 months at ≥$29; ≥3 of those at ≥$49 if exposed to $49+ | Cleared payments | PIVOT offer/ICP; do not build billing |
| G4 Price | Is there a viable entry price? | ≥60 qualified visitors/arm; winning arm ≥3% paid conversion; refunds ≤20%; activation ≥40% | Price-test sheet | Treat as directional or rerun |
| G5 Publishing | Can we keep the core promise? | 20 live attempts across ≥5 accounts; ≥95% confirmed | Publishing log | Narrow to export/manual; no “confirmed publishing” claim |
| G6 Activation | Does the cycle work for a real founder? | 8/10 design partners complete one cycle in 14 days; 5/10 complete a second in 30 days | Onboarding log | Fix onboarding before growth |
| G7 Economics | Can it be delivered at a sane margin? | AI ≤$0.06/credit; gross margin ≥55% at chosen price | Credit ledger + invoices | Reprice, cap credits, or stop |
| G8 Trust | Do founders approve the output? | ≥7/10 publish or export without a full rewrite | Approval log | Fix quality/context before scale |

G8 is a quality check, not a demand check. A founder rewriting everything is not a successful cycle.

## 2. Decision matrix

| Outcome | Conditions | Next 30 days |
| --- | --- | --- |
| **GO** | G0–G3 pass; G5–G8 pass; G4 directional with no red flag | Build billing, run 10 paid pilots, keep agency/enterprise closed |
| **CONDITIONAL GO** | G1–G3 pass; G5 fails or G6 is partial | Keep the wedge, narrow the publishing claim to export/manual, fix activation, re-test G5/G6 |
| **PIVOT** | G1 passes but G2 or G3 fails | Change the offer, price or ICP; run 10 new interviews before building |
| **NO-GO** | G1 fails, or G3 fails after a valid test, or G5 fails irrecoverably | Stop the current wedge; do not build billing or agency |

“Keep learning” is not an outcome. If the result is ambiguous, name the single next test, its owner and its date.

## 3. Stop rules during the 30 days

- **After 10 interviews:** if fewer than 4 show a last-30-day problem, stop recruiting that segment and re-examine the ICP. Do not interview 10 more to average it up.
- **After 14 days:** if fewer than 10 interviews are complete, cut the price test or reduce the design-partner target; protect the interview evidence.
- **After 7 days of price test:** if fewer than 20 qualified visitors per arm, do not extend indefinitely. Either buy no traffic (not allowed in this kit) or label the test underpowered and rely on prepayments.
- **Any time:** if a founder says “I would use it” but will not prepay, record it as a no. Do not count it.
- **Publishing:** if the first 5 live attempts fail, pause the test and diagnose before attempting 15 more.
- **Ethics:** if delivery slips or the refund is disputed, stop selling until it is resolved.

## 4. What counts as evidence

**Strong:**
- Cleared payment.
- A dated story about the last 30 days.
- A real bill or invoice.
- A publishing confirmation from the platform.
- A completed second cycle.

**Weak:**
- “I’d probably pay.”
- A compliment from a friend.
- A waitlist signup.
- A demo reaction.
- A hypothetical answer about next quarter.

Weak evidence can inform the narrative. It cannot pass a gate.

## 5. Decision memo template

Create `DECISION_MEMO.md` in this folder on day 28. Maximum two pages.

```
# Validation Decision — [date]

## Decision
GO / CONDITIONAL GO / PIVOT / NO-GO

## One paragraph
What we learned, in plain language.

## Evidence
- Interviews completed: __ / 20 (primary ICP: __)
- Last-30-day problem: __ / 20
- Weekly/per-release frequency: __ / 20
- Current spend ≥$20/mo: __ / 20
- Prepayments at ≥$29: __ / 20
- Prepayments at ≥$49: __ / __
- Price-test visitors per arm: __ / __ / __
- Paid conversion per arm: __% / __% / __%
- Revenue per qualified visitor: $__ / $__ / $__
- Publishing attempts / confirmed: __ / __ (__%)
- Design partners completing cycle 1 / cycle 2: __ / __
- AI cost per credit: $__
- Gross margin at chosen price: __%

## Gate scorecard
G0 __ G1 __ G2 __ G3 __ G4 __ G5 __ G6 __ G7 __ G8 __

## Three strongest quotes
1.
2.
3.

## Three strongest objections
1.
2.
3.

## Price decision
$__ provisional / validated. Why.

## What would change this decision
...

## Next 30-day scope
One sentence. No more than three workstreams.

## Owner and review date
...
```

## 6. Post-decision rules

- **If GO:** build only billing, the paid pilot and the reliability work needed to keep the promise. Do not open agency or enterprise.
- **If CONDITIONAL GO:** fix the failed gate before adding acquisition. Do not call it a GO in public.
- **If PIVOT:** keep the interview evidence; change one variable at a time (ICP, problem, offer or price).
- **If NO-GO:** stop spending on the wedge. Preserve the code and evidence; do not rebrand the same product as a scheduler without a new test.

## 7. Integrity checks

Before the meeting, verify:

- No interviewee was counted twice.
- No adjacent segment was counted as primary ICP.
- No promise of payment was counted as payment.
- No refunded payment was counted as revenue.
- No publishing attempt without a platform confirmation was counted as success.
- No price arm received different features or traffic quality.
- The sample-size limitation is stated in the memo.
- The decision was made against thresholds set before the test.

If any check fails, fix the evidence before deciding.
