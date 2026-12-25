# Pricing Test: $29 vs $49 vs $79

**Status:** Design only. No page has been published and no payment link has been sent.

## 1. What this test can and cannot prove

**Can prove:** whether qualified founders will complete a real payment at a given price for a defined offer, and which price produces the most revenue per qualified visitor in this sample.

**Cannot prove:** long-term willingness to pay, enterprise value, or statistical significance with a small sample. A 30-day warm-audience test is directional. Say so in the decision memo.

Do not run this as a survey. Intent is not a purchase.

## 2. Hypotheses

| Hypothesis | Prediction | If true |
| --- | --- | --- |
| H29 | Lowest friction, highest conversion, lowest revenue per visitor | Use $29 to maximize activation; test $39 later |
| H49 | Conversion close to $29, materially higher revenue per visitor | Make $49 the entry price |
| H79 | Conversion falls but revenue per visitor is highest among buyers | Keep $79 only if activation and refunds hold |

The strategy’s opening hypothesis is **$29 Starter**. This test is allowed to overturn it.

## 3. Offer held constant

Every arm gets exactly the same thing:

- **Founding Starter:** 2 product workspaces, 1 seat, 10 cycles/month (150 drafting credits), LinkedIn and X, approval workflow, basic analytics, email support.
- **Billing:** monthly, first 3 months prepaid, 14-day refund window.
- **Delivery:** manual onboarding within 5 business days.
- **Limit stated up front:** live publishing only where SocialFlow is verified; otherwise export.

Only the price changes. Do not change credits, features, support or copy between arms.

## 4. Experiment design

| Element | Design |
| --- | --- |
| Population | Primary ICP: technical solo/two-person team, 1–3 live products, LinkedIn/X, no marketing hire |
| Qualification | Product live; posts at least monthly; not an existing customer or design partner |
| Arms | $29, $49, $79 monthly, equal allocation |
| Randomization | 1:1:1 at first qualified visit; persist assignment; stratify by traffic source |
| Unit | Qualified visitor |
| Primary metric | Completed payment within 7 days of signup |
| Secondary | Checkout start, revenue per qualified visitor, refund rate, activation within 14 days, second cycle within 30 days |
| Duration | 14–21 days, or until 60 qualified visitors per arm |
| Minimum useful sample | 60/arm directional; 150/arm preferred |
| Stop rule | Do not declare a winner below 30 qualified visitors/arm |

At 60 visitors per arm and a 5% baseline conversion, the 95% interval is roughly 2–11%. That cannot resolve a one- or two-point difference. Treat the result as a direction, not proof; the prepayment count is the stronger signal.

## 5. Randomization and hygiene

- Assign at the landing-page server or edge, not by asking the user to choose a price.
- Store assignment in a first-party cookie and a server-side record.
- Keep the page identical except the price and the plan label.
- No strikethrough “was” pricing, countdown timers or fake scarcity.
- Do not show “most popular” on one arm.
- Do not change price, offer or copy mid-cohort. If you must change, end the cohort and restart.
- Exclude employees, existing customers, design partners and repeat visitors from another arm.
- Log the traffic source for every visitor.

If the product cannot randomize server-side yet, use three separate URLs (`/founding-29`, `/founding-49`, `/founding-79`) assigned by a redirect from one entry URL. Record the assigned arm in the payment metadata.

## 6. Landing-page copy

### Headline

**Ship it. Then actually tell people.**

### Subhead

Banyan turns one product update into a week of LinkedIn and X posts — planned, drafted, approved by you, and published or exported. Then it records what happened.

### What you get

- Two product workspaces during the founding period
- 10 cycles a month (150 drafting credits)
- Three channel-native drafts per update
- Human approval before anything publishes
- LinkedIn and X publishing where verified; export everywhere else
- A weekly result note: what went out, what came back

### Offer

**Founding Starter — $[29/49/79]/month**

First three months prepaid. 14-day refund. Onboarding done personally within five business days.

[Start the founding cycle]

### FAQ

**Can it post without me?** No. You approve every draft. Editing resets approval.
**What if publishing is not supported?** You get an export-ready version and a clear explanation.
**What counts as a credit?** Product analysis, strategy, drafts and rewrites. The exact schedule is shown before you spend.
**Can I cancel?** Yes. The first 14 days are refundable; the remaining prepaid months are honored.
**Is this automated?** Drafting and planning are assisted. Publishing follows your approval.

Do not add testimonials, logos, user counts or outcome claims unless they are real and permissioned.

## 7. Checkout and delivery

Because billing is not implemented, use a hosted payment link or invoice:

1. Founder completes the landing page form.
2. You send the payment link for the assigned arm.
3. Payment is recorded with the arm in the metadata.
4. You onboard manually within five business days.
5. If delivery fails, refund without argument.

Do not mark a payment as complete until the money has cleared. A promise to pay is not a conversion.

## 8. Metrics and formulas

```
Qualified visitor = unique visitor meeting the ICP screen
Paid conversion   = completed payments ÷ qualified visitors
Revenue/visitor   = (payments × price) ÷ qualified visitors
Activation        = paid users completing one approved publication/export ÷ paid users
Refund rate       = refunds ÷ payments
Second cycle      = paid users completing a second cycle within 30 days ÷ paid users
```

Track by arm and by traffic source. Report raw counts, not percentages alone.

## 9. Decision rules

Apply in order:

1. **Disqualify an arm** if refunds exceed 20% or activation is below 40% with at least 5 payments.
2. **If all arms are below 3% paid conversion** after 60 qualified visitors each, the offer or audience is the problem, not the price. Do not “fix” it by discounting. Return to interviews.
3. **If $29 has the highest revenue per visitor and conversion**, keep $29. Do not raise the price on a sample this small.
4. **If $49 conversion is within 15% relative of $29 and revenue per visitor is equal or higher**, choose $49.
5. **If $79 conversion is at least 75% of $29 and revenue per visitor is highest**, choose $79 only after checking that buyers are primary ICP and activation is not worse.
6. **If $79 collapses conversion but $49 is close to $29**, choose $49.
7. **If fewer than 30 qualified visitors per arm**, do not choose a statistical winner. Choose based on prepayments and interviews, and label the price “provisional.”

The final decision is a judgment informed by three signals: real payments, revenue per visitor and interview WTP. Record all three.

## 10. Sample-size warning

A 30-day test with a warm audience will usually be underpowered. That is acceptable if you say so. It is not acceptable to announce “$49 won” from 12 visitors and 2 purchases.

Minimum reporting standard:

- visitors per arm;
- qualified visitors per arm;
- payments per arm;
- conversion with confidence interval;
- revenue per qualified visitor;
- refunds;
- activation;
- traffic sources;
- explicit statement of whether the sample was adequate.

## 11. Data sheet columns

| Date | Visitor ID | Arm | Source | Qualified? | Signup | Checkout start | Paid | Price | Refund | Activated | Second cycle | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |

## 12. Ethics and compliance

- Charge only for a deliverable you can provide.
- Honor the refund window without friction.
- Do not use fake urgency or hidden renewal.
- Show the total price and billing period before payment.
- Keep payment data in the payment provider; do not store card details.
- Do not use one person’s price in another person’s checkout.
- If the test is framed as research, say so; if it is a real offer, deliver it.
