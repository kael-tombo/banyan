# Banyan — The Autonomous Distribution System

**Vision, MVP promise, and product positioning** · v2 · 30 October 2026

**Basis:** the repository at commit `7b20387` (331 unit tests, 42/42 acceptance checks), its product docs, and external research checked October 2026.

**What this document is:** the definitive answer to the autonomous-distribution brief. It supersedes the diagnosis-first draft. The central recommendation in that draft — *make the MVP execute one complete distribution cycle, not produce a report* — is accepted. The diagnosis remains an input, not the product.

> **Status (2026-12-12).** This document remains the accepted strategy. Operational status lives in
> [docs/mvp-blockers/README.md](docs/mvp-blockers/README.md), [docs/DEVELOPMENT_PROGRESS.md](docs/DEVELOPMENT_PROGRESS.md)
> and the user-story backlog ([docs/USER_STORIES.md](docs/USER_STORIES.md), mapped to this document's journey in
> [docs/VISION_STORY_MAP.md](docs/VISION_STORY_MAP.md)). Market research and pricing here were refreshed in the
> strategy library ([docs/strategy/README.md](docs/strategy/README.md), 2026-11-28). Two facts have moved since v2
> was written, and the tables below are corrected for them: publishing runs through **SocialFlow.ai** (Postiz was
> removed), and **billing is built** on Stripe.

---

## The recommendation in one page

| Decision | Choice |
| --- | --- |
| **Category** | Product Distribution OS |
| **Narrative** | The autonomous distribution department for founders |
| **One-sentence definition** | Banyan is an AI-native distribution department that turns a product and its updates into one complete, approved distribution cycle — strategy, channel-native assets, publishing, measured outcomes, and the next move. |
| **MVP promise** | Ship one update. Get one complete distribution cycle: strategy, three channel-native assets, your approval, real publishing, measured results, and the next move. |
| **Tagline** | You build it. Banyan gets it out. |
| **Primary customer** | Technical solo founders of post-launch B2B SaaS with no marketing hire |
| **The MVP proof** | One product · one objective · one approved strategy · three formats · two live channels + one manual · actual publishing · measured outcomes · a proposed next cycle |
| **Autonomy level** | **Level 1: human-approved execution.** Level 2 is P1. Level 3 is explicitly out of scope. |
| **Founder time** | Under 30 minutes of decisions and edits per cycle; Banyan owns the coordination. |
| **North star** | Completed Distribution Cycles per active workspace per month |
| **What we refuse** | 40 integrations, autonomous publishing without approval, invented results, and "AI marketing OS" language |

**The one-line thesis:** the founder should not become a marketer. They should approve a distribution cycle and get back to building.

---

## What changed from the previous draft, and why

The previous strategy made the **URL diagnosis** the wedge and the free report the proof. That was a defensible acquisition idea, but it under-demonstrated the vision. A beautiful report is still a report. It shows that Banyan can read a product; it does not show that Banyan can **run distribution**.

The new brief's most important recommendation is correct:

> One product. One campaign objective. One approved strategy. Three content formats. Two or three selected channels. Actual publishing. Performance feedback. A proposed next campaign.

That sequence exercises the entire system — intelligence, strategy, production, approval, publishing, measurement and learning — and produces real outcome data instead of a plausible document. It is harder to copy than a report, more convincing to a founder, and it creates the only asset that compounds: **the record of what actually worked for this product.**

**What stays from v1**

- The ICP: technical solo founders of post-launch B2B SaaS, not everyone.
- The honesty posture: approvals, provenance, real rows, honest blocked states, no fabricated integrations.
- The six-surface launch discipline: one loop, not a suite.
- The market read: schedulers execute without deciding; AI writers create without distributing; agencies do not scale down.
- The pricing shape and the customer-owned publishing account.

**What changes**

- The **completed cycle**, not the diagnosis, is the product proof.
- The MVP covers **three formats across two live channels plus one manual channel**, not one channel.
- Autonomy is framed explicitly: **Level 1 in the MVP**, Level 2 designed but not shipped, Level 3 out.
- The north star becomes **Completed Distribution Cycles**, not diagnoses or drafts.
- "Autonomous distribution department" becomes the narrative; "fully autonomous" remains forbidden until Level 3 is real.

---

## 1. Definitive Banyan vision

A founder should be able to ship a product and delegate its distribution with the same confidence they delegate a deployment.

They provide the product, the update, the objective and the boundaries. Banyan understands what was built, who needs it, where those people are, what to say in each place, and what happened after it went out. The founder approves the direction and the exceptions. Banyan does the coordination.

This is not a tool that helps a founder do marketing faster. It is a system that **takes responsibility for the distribution work**: it proposes, the founder approves, it executes, it measures, and it comes back with the next move. The founder's involvement should shrink over time from managing activities to approving strategy and handling meaningful exceptions.

**Vision statement**

> A world where a founder can ship a product and delegate its distribution as confidently as they delegate deployment — with a system that understands the product, proposes the strategy, executes with approval, and proves what worked.

**The long arc**

1. **Today — approved execution.** Banyan runs one complete cycle; the founder approves the strategy and every asset.
2. **Next — supervised autonomy.** The founder sets rules, channels, cadence and boundaries; Banyan handles routine actions and escalates exceptions.
3. **Later — autonomous operations.** Banyan runs continuous distribution within explicit authorization, budget and policy, with audit, rate limits and human override.

The MVP must make the first stage real before the second stage is marketed.

---

## 2. One-sentence product definition

> **Banyan is an AI-native distribution department that turns a product and its updates into one complete, approved distribution cycle — strategy, channel-native assets, publishing, measured outcomes, and the next move.**

**Deconstructed**

- **AI-native:** the system does the research synthesis, strategy drafting, content adaptation, coordination and analysis — not a human operating a dashboard.
- **Distribution department:** it owns the function, not a single task. It decides what to distribute, why, where, how and what happened.
- **One complete cycle:** bounded, observable and repeatable — not an open-ended campaign or a content calendar.
- **Approved:** a human authorizes the strategy and the assets that go out under their name.
- **Measured outcomes:** first-party visits and signups, with limitations stated; never impressions dressed up as growth.
- **The next move:** the cycle ends with an evidence-backed proposal, not a report that sits in a folder.

**What it is not:** a scheduler, a copy generator, a video tool, a marketing automation builder, a general-purpose agent platform, or an agency.

---

## 3. Definitive MVP promise

> **Ship one update. Get one complete distribution cycle: strategy, three channel-native assets, your approval, real publishing, measured results, and the next move.**

This is the strongest promise the first version can genuinely deliver because it is:

- **Bounded** — one product, one objective, one cycle.
- **Demonstrable** — the founder can see the strategy, the assets, the live posts, the numbers and the next step.
- **Hard to fake** — a published URL and a tracked signup are evidence; a report is not.
- **Aligned with the vision** — Banyan does the work, the founder approves.
- **Commercially legible** — the value is a completed cycle, not a subscription to a content tool.

**Supporting promise for the long term**

> Banyan builds your product's presence in the market — one complete, approved cycle at a time.

**What the MVP promise does not claim**

- It does not claim full autonomy. It claims approved execution.
- It does not claim virality, revenue or product-market fit.
- It does not claim every channel. It claims two live channels and one prepared manual channel.
- It does not claim market intelligence it cannot source. Research remains hypothesis-labelled until a verified provider is integrated.
- It does not claim that a publication is a result. Only measured visits and signups count.

---

## 4. Primary tagline and supporting positioning

**Primary tagline**

> **You build it. Banyan gets it out.**

**Supporting lines**

- *The autonomous distribution department for founders — starting with one complete cycle.*
- *One update in. One cycle out.*
- *You approve. Banyan does the rest.*
- *Distribution, with the receipts.*

**Positioning statement**

> For technical solo founders of post-launch B2B SaaS products who have no growth team, Banyan is a product distribution OS that takes responsibility for one complete distribution cycle — from product understanding and strategy through channel-native assets, approval, publishing, and measured outcomes. Unlike schedulers, it decides what to distribute and why. Unlike AI writers, it ships the work. Unlike agencies, it shows its evidence, runs self-serve, and never publishes without approval.

**Category note.** "Product Distribution OS" is the category we are building. "Autonomous distribution department" is the narrative that makes the ambition concrete. "Agentic" describes the operating model internally; it is not the first word a cold founder should read. Lead with the job.

---

## 5. Ideal customer profile

**Decision: the technical solo founder of a post-launch B2B SaaS product, 0–$30k MRR, with no marketing hire.**

| Criterion | Why this segment |
| --- | --- |
| **Pain** | They own product, sales and distribution. Distribution is the binding constraint, and it is the work they are least trained for. |
| **Reachability** | They self-identify in public: Indie Hackers, r/SaaS, Hacker News, LinkedIn build-in-public, X, founder communities and accelerators. |
| **Willingness to pay** | They already pay for product and growth tools; agency retainers are out of reach; a completed cycle has a visible return. |
| **Fit with the cycle** | Their product is live, so there is a real page, real proof and a real update to distribute. Pre-launch founders have nothing to execute. |
| **Recurring need** | Distribution is weekly by nature. The second cycle has a natural reason to exist. |
| **Feedback quality** | Technical founders are precise about generic output; they will tell the product when it is not product-specific. |

**Portrait**

- 25–45, engineer or product background, ships weekly, one to three products, comfortable with OAuth and APIs.
- Uses Stripe, Linear, Notion, Vercel and GitHub; reads Hacker News and founder newsletters; posts on LinkedIn or X inconsistently.
- Has tried ChatGPT, a scheduler, or a freelancer. None became a system.
- Trigger: a launch, the first ten customers, a plateau, a competitor out-marketing them, or an investor asking about traction.
- Objection: *"AI content is generic, and I don't want it posting without me."* The MVP must answer both before asking for money.
- Willingness-to-pay hypothesis: **$29–79/month** if one cycle saves four or more hours and produces at least one attributable conversation or signup.

**Who waits**

| Segment | Why not now |
| --- | --- |
| Pre-launch indie hackers | Nothing live to distribute; highest price sensitivity. |
| Agencies and consultants | Need multi-client workspaces, white-label reports and volume support. |
| Creators and newsletter writers | Monetize attention, not a product; different loop and metric. |
| Enterprise marketing teams | Procurement, SSO, CRM and governance would reshape the roadmap. |
| DTC and e-commerce | The primary loop is paid creative and ROAS, not text-led B2B distribution. |
| Small businesses generally | Too broad; the language, channels and success metric are founder-specific. |

**Expansion path, not MVP:** apps, APIs, open-source projects and digital products are part of the long-term vision. They enter only after the B2B SaaS cycle retains a hundred workspaces.

---

## 6. The founder's before-and-after experience

| | **Before Banyan** | **After Banyan** |
| --- | --- | --- |
| **Trigger** | Ships a feature or a launch. | Ships the same update and pastes the URL or writes two sentences. |
| **First hour** | Opens five tabs: the product, a doc of positioning notes, ChatGPT, LinkedIn, a scheduler. | Reviews what Banyan understood about the product and corrects one or two facts. |
| **Strategy** | Implicit, in the founder's head, changing every day. | One explicit proposal: audience, position, three channel bets with reasons, one metric. |
| **Content** | One post, rewritten for one platform, or nothing. | Three channel-native assets: a LinkedIn post, an X thread, a short-video script with hook, scenes and caption. |
| **Approval** | Re-reads once, posts late, worries. | One approval queue with diffs, edit history and a recorded decision. |
| **Execution** | Copy-pastes, forgets the link, posts at the wrong time. | Banyan publishes to two connected channels and prepares the manual handoff; every attempt is recorded. |
| **Measurement** | Checks likes, guesses, moves on. | Sees tracked visits and signups, with limitations named. |
| **Next step** | Starts over from a blank page. | Receives one evidence-backed next action and a proposed next cycle. |
| **Founder time** | 4–6 hours a week, inconsistently. | Under 30 minutes of decisions and edits per cycle; the system owns the coordination. |
| **Feeling** | "I should be marketing more." | "Distribution is handled; I can build." |

**Important honesty:** the "after" column is the target experience, not a claim that every cycle will be effortless. The first ten design partners are supervised by a human; the system earns autonomy one cycle at a time.

---

## 7. Complete user journey

The journey is one cycle. It starts with an update and ends with a proposed next cycle — not with a report.

| # | Stage | The founder does | Banyan does | Artifact | Gate |
| --- | --- | --- | --- | --- | --- |
| 1 | **Ship / intake** | Provides a product URL, a launch note, a feature update, or a repository link. | Fetches what is public, extracts the offer, audience, proof, pricing and update, and labels each fact by provenance. | Product snapshot | Founder corrects anything wrong |
| 2 | **Understand** | Reviews the snapshot and answers one question: what should this cycle produce? | Proposes the objective, metric, baseline and audience. | Objective + product snapshot | Founder chooses the objective |
| 3 | **Strategize** | Reviews and edits the positioning and the three channel bets. | Explains the reasoning, confidence and channel rationale; recommends the primary channel. | Strategy brief | Founder approves the strategy |
| 4 | **Plan** | Approves the cycle plan. | Drafts the cadence, three formats, two live channels, one manual channel, dependencies and the success metric. | Cycle plan | Founder approves the plan |
| 5 | **Create** | Edits drafts if needed. | Writes the LinkedIn post, the X thread, and the short-video script with hook, scenes, on-screen text, caption and CTA; preserves every revision. | Three assets | Founder edits freely |
| 6 | **Approve** | Approves each asset. | Enforces the gate server-side, records who approved what and when, and resets approval on any edit. | Approval record | Founder has the final say |
| 7 | **Execute** | Connects accounts or chooses the manual path. | Publishes to LinkedIn and X through the adapter, prepares the video handoff, stores provider responses, schedules bounded retries, attaches tracked links. | Publications + tracked links | Founder can revoke; blocked states are visible |
| 8 | **Measure** | Nothing. | Reads first-party visits and signups, adds available provider metrics, states what is unknown, and never fills gaps with zeros. | Results report | Founder can add manual metrics |
| 9 | **Learn / propose** | Accepts, edits or dismisses the next move. | Proposes the next cycle with evidence, confidence and the one variable to change. | Recommendation + next-cycle proposal | Founder decides whether to run it |

**A concrete example.** A founder ships "API usage alerts." Banyan reads the product and the update, proposes "20 qualified signups in 14 days" for technical founders already evaluating APIs, writes a LinkedIn insight post, an X thread on the cost of silent quota failures, and a 45-second video script showing the alert in the product. The founder edits one sentence, approves all three, connects LinkedIn and X, and publishes. The video script is exported for manual recording. Seven days later Banyan reports tracked visits and signups, says what it cannot attribute, and proposes either scaling the message or changing the hook.

---

## 8. Autonomous distribution operating model

### The three autonomy levels

| Level | Name | Who decides strategy | Who approves assets | Who publishes | Who handles exceptions | MVP status |
| --- | --- | --- | --- | --- | --- | --- |
| **1** | **Human-approved execution** | Banyan proposes; founder approves | Founder, per asset | Banyan, after approval | Founder | **Supported** |
| **2** | **Supervised autonomy** | Founder sets goals and rules; Banyan proposes within them | Banyan auto-approves routine assets within policy; founder sees a digest | Banyan | Banyan escalates defined exceptions | **P1 — not built** |
| **3** | **Autonomous operations** | Founder sets policy, budget and boundaries | Policy-based, with sampling and audit | Banyan continuously | Banyan, with human override and incident review | **Out of scope** |

**The MVP is Level 1.** That is not a limitation to hide; it is the trust-building stage. The system takes responsibility for the work while the founder keeps the decision. Level 1 already transfers the operational burden — research, drafting, adaptation, coordination, publishing and measurement — without pretending to transfer accountability.

### The operating loop

```
Update / product URL
        ↓
Product intelligence  →  editable snapshot, provenance
        ↓
Objective + strategy  →  audience, positioning, 3 channel bets
        ↓
Cycle plan            →  3 formats, 2 live + 1 manual, metric
        ↓
Production            →  channel-native assets + media brief
        ↓
Human approval        →  per-asset gate; edits reset approval
        ↓
Execution             →  publish, handoff, retries, audit
        ↓
Measurement           →  tracked visits/signups, limitations
        ↓
Learning              →  verdict + next-cycle proposal
        ↓
Next cycle
```

### Responsibility transfer

Banyan owns **coordination**: what needs to happen, in what order, with which tools, and what to do when something fails. The founder owns **authorization and judgment**: the objective, the position, the final copy, and the exceptions. The founder remains the publisher of record. That boundary is the product's trust model, not a legal footnote.

### What "autonomous" must never mean in the MVP

- It does not mean publishing without approval.
- It does not mean spending money.
- It does not mean sending DMs or engaging in communities on the founder's behalf.
- It does not mean inventing research, metrics or outcomes.
- It does not mean a swarm of agents with no audit trail.

---

## 9. Agent and orchestration responsibilities

The architecture is **one orchestrator with role-specific handlers**, not a company of autonomous agents. Every task has structured inputs, an assigned role, a verification rule, a retry budget and an audit record. That is what makes the system observable and safe enough to trust with distribution.

| Role | Responsibility | Inputs | Outputs | Human gate | MVP status |
| --- | --- | --- | --- | --- | --- |
| **Orchestrator** | Owns the cycle state, dependencies, retries, recovery and audit. Decides what is ready to run next. | Plan, task states, approvals, failures | Executed cycle, status, logs | None for coordination; all consequential actions gated | **Built** |
| **Product Intelligence** | Reads the product and update; extracts offer, audience, proof, pricing, differentiators; labels provenance. | URL, launch note, repo, manual context | Editable product snapshot | Founder corrects facts | **Built** — SSRF-safe intake, structured analysis, approvable profile (US-021–024) |
| **Research** | Produces sharp questions, hypothesis angles, competitor hypotheses and the sources needed to settle them. | Snapshot, objective | Research brief | None; labelled hypotheses | **Partial** — onboarding 360° reads competitors, threads and trends from public sources; no verified paid research provider |
| **Strategist** | Proposes the objective, audience, positioning, three channel bets and the rationale. | Snapshot, research, constraints | Strategy brief + cycle plan | Founder approves strategy and plan | **Built** — cited, versioned strategy grounded in the approved profile (US-042/043) |
| **Creative Director** | Turns strategy into three format-specific briefs that fit the channel and voice. | Strategy, brand voice, prior learning | Content briefs | Founder edits | **Built** — one draft per channel and format from the approved strategy (US-044) |
| **Producer** | Writes the LinkedIn post, X thread, short-video script and media instructions; preserves revisions. | Briefs, snapshot, voice | Three assets + media brief | Founder edits and approves each | **Built for text; script-only video** |
| **Publisher** | Validates connections, publishes or schedules, confirms provider responses, handles retries and blocked states. | Approved assets, connections | Publications with URLs/IDs | Approval already recorded | **Built; unverified live** — REST + MCP against SocialFlow Lite in CI; live developer apps pending |
| **Analyst** | Reads real outcomes, states limitations, evaluates the hypothesis and proposes the next move. | Publications, tracked links, events, metrics | Results report + recommendation | Founder accepts/dismisses | **Built** — cycle report with honest zeros and evidence-cited recommendations |
| **Human** | Sets objective and boundaries, approves strategy and assets, handles exceptions. | Proposals, diffs, evidence | Decisions and audit trail | — | **Built** |

**Design rules**

- One orchestrator, not a swarm. Roles are responsibilities inside one runtime.
- No task runs before the plan is approved; no asset publishes before its revision is approved.
- Every provider call records its raw response; every failure is classified as retryable or permanent.
- Every recommendation cites recorded evidence or explicitly says it has none.
- The system may propose more autonomy; it may not grant it to itself.

---

## 10. MVP features: P0, P1, P2

### P0 — required to prove one complete cycle

| Capability | Why it is P0 | Current state |
| --- | --- | --- |
| Product intake: public URL, launch note, or manual entry | The cycle starts from the product, not a blank prompt. | **Built** — SSRF-safe URL intake + manual entry (US-021) |
| Editable product snapshot with provenance | The founder must see and correct what Banyan understood. | **Built** — approvable profile with provenance (US-022/023) |
| One objective and success metric per cycle | Every campaign must have an objective. | **Built** — goals with explicit metric/target/window |
| One strategy proposal with three channel bets and rationale | The decision layer competitors lack. | **Built** — cited strategy with approve/reject (US-042/043) |
| One cycle plan: three formats, two live channels + one manual, cadence, metric | Makes the promise bounded and executable. | **Built** — campaign lifecycle and plan (US-046) |
| Three assets: LinkedIn post, X thread, short-video script | Demonstrates channel-native adaptation, not one post copied three times. | **Built for text; script-only video** |
| Approval queue with edit history and re-approval | The trust boundary. | **Built** |
| Publish to LinkedIn and X through SocialFlow.ai | Actual execution, not a draft folder. | **Built; unverified with live credentials** (tested against SocialFlow Lite in CI) |
| Manual publication with a live URL | Honest fallback for video and unconnected channels. | **Built** |
| Tracked links + first-party visits/signups | The outcome layer. | **Built** |
| Results report with explicit limitations | Proves honesty and makes the next decision possible. | **Built** — cycle report (US-078) |
| Next-cycle proposal with evidence and confidence | Closes the loop. | **Built** — cycle recommender (US-078/US-059) |
| Execution audit: states, retries, provider responses | Makes the system observable. | **Built** |
| Auth, workspace isolation, role checks | Non-negotiable trust foundation. | **Built** — incl. organizations, product roles, multi-product isolation |
| Billing and quotas, if the cycle is paid | A paid product needs a way to be paid. | **Built; unverified live** — Stripe checkout, plan credits (US-080) |

### P1 — after the first ten paying workspaces

- **Level 2 supervised autonomy:** channel/topic rules, max posts per day, blackout dates, auto-approval of routine assets within policy, exception escalation, weekly digest, one-click kill switch.
- **Direct LinkedIn OAuth** for personal-profile posting, reducing the SocialFlow.ai dependency.
- **External research provider** with citations, so competitor and market claims become sourced rather than hypotheses.
- **Image generation and media briefs** for post visuals; object storage for assets.
- **Scheduling and calendar** for founders who want a planned cadence.
- **Experiments surfaced in the cycle report**, with learning memory carried into the next plan.
- **Team seats, notifications and shareable cycle reports.**
- **A second product workspace** for founders with multiple products.

### P2 — later expansion

- Level 3 autonomous operations with policy, budget, sampling, audit and incident review.
- More channels and community workflows (within platform policy).
- Video generation and editing, or a verified media partner.
- Agency mode with multi-client workspaces and white-label reporting.
- Cross-workspace benchmarks by category and channel.
- Paid acquisition support.
- Mobile companion and programmatic SEO pages.

### OUT — explicitly outside the MVP

- Forty-plus network integrations sold as a feature.
- A social inbox or community-management suite.
- Autonomous publishing without approval.
- Auto-DMs, automated outreach or engagement bots.
- Ad buying or media spend.
- A general-purpose chatbot.
- Invented market research, benchmarks, testimonials or customer counts.
- A full CRM, email marketing suite or enterprise SSO.
- LinkedIn company-page publishing (requires Community Management API review).
- Multi-product onboarding, agency mode, team collaboration, mobile app.
- Revenue attribution beyond first-party signups.

---

## 11. Minimum viable end-to-end distribution workflow

This is the MVP's definition of done. If this workflow cannot run with real accounts and real numbers, the promise is not met.

### The scenario

**Input:** one product URL + one update ("we shipped API usage alerts") + one objective ("20 qualified signups in 14 days") + one primary audience (technical founders evaluating APIs).

### The required output

1. **Product snapshot** — offer, audience, proof, pricing, differentiators, and the update, each labelled as observed, user-provided or inferred; every field editable.
2. **Strategy** — one positioning hypothesis, one primary audience, three channel bets with reasons and confidence, one declared metric.
3. **Cycle plan** — three assets, two live channels, one manual channel, a cadence, dependencies and an approval gate.
4. **Three assets** —
   - a LinkedIn insight post in the founder's voice;
   - an X thread with a distinct hook and structure;
   - a 45–60 second short-video script with hook, scenes, on-screen text, caption and CTA.
5. **Approval record** — a recorded human decision for each asset, with the specific revision approved; any edit resets the gate.
6. **Live publications** — LinkedIn and X published through a configured connection, each with a provider-confirmed URL; the video script exported as a copy-ready handoff and, if the founder publishes it, recorded manually with the live URL.
7. **Tracked links** — one per channel, attached to the content item and the campaign.
8. **Measured outcomes** — visits and signups recorded first-party; provider metrics if available; explicit "unmeasured" where not.
9. **Cycle report** — what shipped, what it produced, what cannot be attributed, and the one variable to change next.
10. **Next-cycle proposal** — one recommendation citing the recorded evidence, with confidence and uncertainty.

### Acceptance criteria

| Criterion | Threshold |
| --- | --- |
| Founder active time | Under 30 minutes across intake, edits and approvals |
| Time to first approved asset | Under 24 hours from intake |
| Live publications | At least two, provider-confirmed |
| Manual channel prepared | One video handoff with a complete script |
| Tracked outcome | At least one recorded visit or signup within 7 days |
| Next-cycle proposal | One, with at least one evidence item or an explicit no-evidence statement |
| Fabricated data | Zero |
| Unauthorized external action | Zero |
| Every state visible | Draft → approved → published/blocked/failed, with provider response and retry history |

### What this proves that a report cannot

- The strategy survives contact with a real channel.
- The content is genuinely adapted, not duplicated.
- The approval boundary works under real edits.
- Publishing works, or fails honestly.
- Measurement produces a real number or an honest unknown.
- The system can recommend a next move from its own evidence.
- The founder can delegate the coordination and keep the judgment.

---

## 12. Human approval and autonomy boundaries

### Non-negotiable boundaries

1. **No external action without a recorded authorization.** Publishing, scheduling, spending, DMs and account changes are all consequential.
2. **Approval is revision-specific.** Editing approved copy resets it to draft; a prior approval never covers new text.
3. **The founder is the publisher of record.** Banyan acts on their behalf, within their authorization.
4. **No invented outcomes.** A publication is not a result; a result requires a recorded row.
5. **No unverified integration is presented as available.** "Blocked" is honest; "success" without provider confirmation is not.
6. **No autonomy expansion by the system.** Banyan may propose a broader mandate; only the founder can grant it.

### Consequential actions and MVP permissions

| Action | MVP permission | Level 2 (P1) | Level 3 (out) |
| --- | --- | --- | --- |
| Publish an approved asset | Yes, after per-asset approval | Auto within rules and digest | Policy-based, sampled |
| Schedule an approved asset | Yes | Auto within cadence rules | Continuous |
| Publish unapproved copy | **No** | **No** | **No** — policy still requires authorization |
| Spend money / boost a post | **No** | **No** (budget out of scope) | Explicit budget only |
| Send DMs or outreach | **No** | **No** | Out of scope |
| Delete or change an account | **No** | **No** | Out of scope |
| Connect a new channel | Founder only | Founder only | Founder only |
| Expand the mandate | Founder only | Founder only | Founder only |

### Level 2 boundaries, when built (P1)

- Allowed channels, topics, formats and cadence.
- Max posts per day and per channel.
- Blackout dates and launch freeze windows.
- Brand rules: forbidden claims, required disclosures, tone constraints.
- Escalation triggers: new channel, new audience, sensitive topic, low confidence, provider failure, unusual volume.
- Weekly digest of everything auto-approved; one-click pause; full audit trail.

### Level 3, when — and only when — it is real (P2+)

Continuous cycles within explicit policy, budget and rate limits; sampling for human review; anomaly detection; incident review; human override; the ability to stop everything in one action. **Do not market Level 3 in the MVP.** The honest claim is "approved execution," not "autonomous operations."

---

## 13. Required integrations and tool categories

| Category | MVP requirement | Specific tool / status | Fallback | Notes |
| --- | --- | --- | --- | --- |
| **Product intake** | Fetch a public product page; accept a launch note or manual entry | Safe URL fetch — **not built**; manual profile — **built** | Manual entry | Public pages only; no auth, private networks or oversized responses |
| **Model** | Structured strategy, content and analysis | OpenAI-compatible provider — **built**; labelled template fallback — **built** | Deterministic template, clearly labelled | Quotas and a usage ledger exist |
| **Research** | Questions, hypotheses and sources needed | No live provider — **not built** | Hypothesis briefs, explicitly labelled | Do not sell market intelligence until a verified source is integrated |
| **Publishing** | LinkedIn and X | SocialFlow.ai adapter — **built, unverified live** (tested against SocialFlow Lite in CI) | Manual publication with live URL — **built** | Provider-neutral interface; credentials encrypted server-side |
| **Publishing (scale)** | Verified live publishing and direct platform OAuth | Direct LinkedIn personal OAuth — **P1** | SocialFlow.ai or export/manual | Company pages require Community Management API review |
| **Media** | Text posts, X thread, short-video script | Text — **built**; video script — **built** | Manual production | Image generation — P1; video generation/editing — P2/partner |
| **Analytics** | Visits and signups per content item | Tracked links + first-party events — **built** | Manual metrics | Provider engagement metrics are not collected today |
| **Billing** | Charge for the cycle | Stripe checkout for plans; one plan-credit grant per paid invoice — **built, unverified live** | `npm run credits:grant` ledger grant | Live verification needs a Stripe account |
| **Notifications** | Remind the founder to approve or review | Not built | In-app only | P1 |
| **Storage** | Store generated media | Not built | None | P1, when media generation ships |
| **CRM / email** | Out of scope | — | — | Do not build in the MVP |

**Minimum integration set:** one product intake path, one model provider, one publishing rail covering two live channels, manual recording for the third, first-party tracking, and billing if paid. That is enough to prove the cycle. Forty logos are not.

---

## 14. Product differentiation

| Alternative | What it sells | What it leaves to the founder | Banyan's difference |
| --- | --- | --- | --- |
| **Schedulers** (Postiz, Buffer, Hootsuite, Metricool) | Publishing, calendars, analytics | Deciding what to say, why, for whom, and whether it worked | Banyan decides the strategy, creates the assets, and measures the outcome |
| **AI writers** (Jasper and similar) | Content generation with brand context | Channel choice, publishing, measurement, the next move | Banyan owns the whole cycle, not just the draft |
| **AI video tools** | Asset production | Strategy, distribution, attribution | Video is one format in a coordinated cycle, not the product |
| **Marketing automation** | Workflow builders and CRM-centric campaigns | Designing the workflow, maintaining the data, interpreting the results | Banyan ships a default distribution workflow; no builder required |
| **General-purpose agents** | A platform to assemble agents | Designing the agents, tools, prompts, guardrails and evaluation | Banyan has an opinionated distribution loop with approvals and audit built in |
| **Agencies** | Done-for-you strategy and execution | Budget, opacity, and no reusable system | Self-serve, evidence-visible, and the system stays with the founder |
| **Dashboards** | Observation and reporting | Acting on the insight | Banyan acts, then reports what happened |

**The real differentiator: responsibility transfer.** Competitors sell tools that help the founder do marketing. Banyan takes responsibility for the distribution cycle and returns only the decisions that need a human. That is a different product category, not a feature comparison.

**The proof differentiator: the completed cycle.** Drafts are easy; publications are harder; measured outcomes are hardest. Banyan's demo is a real cycle with real URLs and real numbers, not a content folder.

**The context differentiator: product intelligence plus outcome memory.** The system starts from what the product is and gets better because it remembers what worked. Schedulers do not collect that context; generic models cannot reconstruct it.

**What is real today versus the roadmap**

- Real: product profile, strategy drafts, text content, approval gate, SocialFlow.ai adapter (REST + MCP), tracked links, first-party events, agent runtime, audit.
- Partial: URL intake, live publishing, media (script only), research (hypotheses), recommendations (heuristic).
- Roadmap: Level 2 autonomy, image/video generation, external research, direct LinkedIn OAuth, benchmarks.

**The moat.** Not the model. The moat is the product-specific context graph, the cycle history, the approval and audit trail, and the outcome data. Today it is per workspace; it becomes a benchmark only after many products run cycles. The first defensible asset is the completed-cycle record. Say that honestly.

---

## 15. Landing-page messaging

**Hero**

> # You built the product. Now let Banyan build its presence.
>
> One product update becomes a complete distribution cycle — strategy, three channel-native assets, your approval, real publishing, and measured results. The next move is proposed from what happened.

**Primary CTA:** Run my first cycle
**Secondary CTA:** See a complete cycle
**Microcopy:** *One product. One objective. Two live channels. You approve everything that goes out.*

**Three proof bullets**

- **One update → three formats.** A LinkedIn post, an X thread, and a short-video script, each built for its channel — not one post copied three times.
- **You approve. Banyan executes.** Strategy, assets and publishing are gated by a recorded human decision. Editing approved copy resets the gate.
- **Published and measured, not just drafted.** Tracked links connect a live post to a real visit or signup, and the next cycle is proposed from that evidence.

**Section headlines**

1. *The cycle* — "From one update to a live, measured distribution cycle."
2. *The work* — "Research, strategy, three formats, publishing, measurement. Banyan owns the coordination."
3. *The boundary* — "You approve everything that goes out. Nothing else is negotiable."
4. *The proof* — "The only numbers we show are the ones we measured."
5. *The next move* — "Every cycle ends with an evidence-backed proposal, not a report."

**Objection handling**

| Objection | Answer |
| --- | --- |
| "Is this another scheduler?" | A scheduler starts with a calendar. Banyan starts with your product, decides the strategy, creates the assets, publishes, and measures what happened. |
| "Will it post without me?" | No. Level 1 requires a recorded approval for every asset; editing resets it. |
| "Is the content generic?" | It starts from your product page and your corrections, and it carries forward what worked. You can edit every word before it ships. |
| "Does it invent results?" | No. A publication is not a result. A result is a recorded visit or signup, with its limitations shown. |
| "Do I need ten tools?" | No. One product intake, one model, one publishing connection, two live channels, one manual handoff. That is the MVP. |
| "Is it fully autonomous?" | Not yet. It is approved execution today; supervised autonomy is the next stage, and we will not claim it before it exists. |

**What not to say**

- "Fully autonomous" or "replaces your marketing team" — not true at Level 1.
- "Forty-plus channels" — the MVP proves two live plus one manual.
- "Guaranteed growth", "10x", "viral", "revolutionary" — no evidence and no promise.
- "AI-powered" as the lead — the job is distribution, not the technology.
- Invented logos, testimonials or customer counts — there are none yet.

---

## 16. Success metrics and proof of value

**North star: Completed Distribution Cycles per active workspace per month.**

A cycle counts only when one workspace has, inside the cycle window:

- one approved strategy and one declared objective;
- at least two published assets (provider-confirmed or manually recorded with a live URL);
- at least one tracked link;
- at least one measured visit or signup, or an explicit "unmeasured" with a reason;
- a next-cycle proposal delivered to the founder.

This single number captures the promise: strategy, execution, evidence and learning. It cannot be inflated by drafts, impressions or agent activity.

**Proof metrics**

| Metric | What it proves | Target for the first cohort |
| --- | --- | --- |
| Cycle completion rate | The workflow survives real life | 8 of 10 design partners complete one |
| Time to first approved asset | The system is fast enough to use | Under 24 hours |
| Founder active time | The burden really moved | Under 30 minutes per cycle |
| Publish success rate | Execution works | Above 95% for configured connections |
| Approval rate / edit rate | Output quality and trust | Approval above 50%; edit rate trending down |
| Measured outcomes | The evidence layer works | At least 5 of 10 cycles show a tracked visit or signup |
| Next-cycle acceptance | The learning is useful | At least half accepted or edited, not dismissed |
| D30 return | The loop retains | Above 30% of activated workspaces |

**Business metrics**

- Free intake → saved workspace → first cycle → paid conversion.
- MRR, churn, expansion, annual prepay.
- CAC and payback by channel.
- Gross margin per plan, with inference and hosting measured.
- Support minutes per workspace — the real cost of the supervised stage.

**Quality guardrails**

- Zero fabricated metrics or market facts.
- Zero unauthorized external actions.
- Every blocked publication names the missing setup.
- Every recommendation shows confidence and evidence, or says it has none.
- Every publication stores the provider response and retry history.
- URL intake p95 under 90 seconds, with an honest failure state.

**Anti-metrics, never reported as success:** drafts generated, words written, agents running, tasks completed, impressions, likes, followers, "automation rate."

**The proof narrative for the launch:** *One product. One objective. Three assets. Two live channels. Real URLs. Real numbers. A next move.* That is more convincing than any dashboard.

---

## 17. Explicitly outside the MVP

Nothing in this list is a permanent no; it is a boundary that protects the proof.

**Autonomy and risk**

- Level 3 autonomous operations.
- Publishing without approval.
- Auto-DMs, outreach or community engagement.
- Ad buying, boosting or any spend.
- Account deletion or credential changes by the system.

**Integrations and surfaces**

- Forty-plus network integrations.
- A social inbox or community-management suite.
- LinkedIn company pages (API review required).
- CRM, email marketing, customer support.
- A general-purpose chatbot or agent builder.
- Enterprise SSO, procurement and governance.

**Media and production**

- Full video generation, editing and thumbnails.
- Podcast or audio production.
- Image generation in the first release (P1).
- A full media asset manager.

**Business model and scale**

- Multi-product onboarding in the first run.
- Agency multi-client workspaces and white-label reporting.
- Team seats and collaboration.
- Cross-workspace benchmarks.
- Mobile app.
- Revenue attribution beyond first-party signups.
- Guaranteed growth or performance promises.

**Research**

- Invented market reports, competitor facts or benchmarks.
- Live research claims without a verified source and citations.

---

## Final decisions

- **ONE vision:** a founder ships the product; Banyan takes responsibility for its distribution, with the founder approving strategy and exceptions.
- **ONE definition:** Banyan is an AI-native distribution department that turns a product and its updates into one complete, approved distribution cycle — strategy, channel-native assets, publishing, measured outcomes, and the next move.
- **ONE MVP promise:** ship one update; get one complete cycle — strategy, three channel-native assets, your approval, real publishing, measured results, and the next move.
- **ONE tagline:** You build it. Banyan gets it out.
- **ONE primary customer:** technical solo founders of post-launch B2B SaaS with no marketing hire.
- **ONE MVP cycle:** one product · one objective · one approved strategy · three formats · two live channels + one manual · actual publishing · measured outcomes · a proposed next cycle.
- **ONE autonomy claim:** Level 1, human-approved execution. Level 2 is P1; Level 3 is out.
- **FIVE non-negotiable principles:**
  1. **Responsibility, not assistance.** Banyan owns the distribution work; the founder owns the judgment.
  2. **Approval before consequence.** Nothing external happens without a recorded human decision.
  3. **Product truth before content.** Every asset starts from what the product is and who it is for.
  4. **Evidence before claims.** Show the row, the source and the limitation — or say nothing.
  5. **One complete cycle before ten features.** Depth in the loop beats breadth on the surface.

---

## Appendix A — Current-state reality check

This is the honest baseline, not roadmap credit.

| Capability | Status | Evidence |
| --- | --- | --- |
| Auth, sessions, workspace isolation | **Built** | Cookie sessions, `requireWorkspace()` on every route, 42/42 acceptance checks |
| Product profile, audience, channels, voice | **Built** | Onboarding route, workspace form, Prisma models |
| Goal → plan → task runtime | **Built** | Orchestrator, workflow template, persisted tasks, retries, recovery |
| Strategy and content generation | **Built** | Strategy agent, content drafts, revisions, labelled fallback |
| Three formats (LinkedIn, X, short-video) | **Built** | Channels and formats in `formats.ts`; video is script-only |
| Approval gate | **Built** | `isExportableContent`, recorded `approvedById`, edit resets status |
| SocialFlow.ai publishing (LinkedIn, X) | **Built, unverified live** | SocialFlow.ai adapter (REST + MCP) tested against SocialFlow Lite in CI; idempotency, blocked states, bounded retries |
| Manual publication with live URL | **Built** | Manual path in publishing |
| Tracked links and first-party attribution | **Built** | `/t/[slug]`, visitor cookie, signup attribution |
| Measurement, evaluation, recommendation | **Built, heuristic** | Measure/evaluate/recommend handlers; confidence thresholds |
| Learning memory | **Built, partial** | Concluded experiments feed the next plan; per workspace |
| Execution audit and status | **Built** | Task runs, provider responses, activity events |
| URL ingestion and product snapshot | **Built** | SSRF-safe intake, structured analysis with provenance, approvable profile (US-021–024) |
| Live market/competitor research | **Partial** | Onboarding 360° reads public competitors, threads and trends; no verified paid research provider |
| Level 2 supervised autonomy | **Built** | Autonomy policy, digest, earned trust, opt-in continuous cycles (US-081/082) |
| Billing and subscriptions | **Built, unverified live** | Stripe checkout for plans; one credit grant per paid invoice; live Stripe account pending |
| Direct LinkedIn OAuth | **Not built** | Only SocialFlow.ai exists |
| Image/video generation | **Not built** | Text and video scripts only |
| Team collaboration, notifications | **Not built** | Membership model exists; no invites or seats |
| Production deployment | **Not done** | No hosting configuration; runbook exists |

**Implications for the MVP**

- The complete-cycle thesis is **closer to the code** than the report thesis: the agent runtime, three formats, approval gate, publishing and measurement already exist.
- The blockers are concrete: one live publication (not just the adapter, verified against a real account), a production host, a live model provider, email delivery, and a live Stripe account. Tracked in [docs/mvp-blockers/README.md](docs/mvp-blockers/README.md).
- The onboarding plan currently maps the goal metric into both audience pain and outcome, so the first plan is weaker than the context already captured. Fix this with the snapshot rewrite.
- The product's honesty posture is an asset. Do not trade it for a more impressive demo.

---

## Appendix B — Market evidence

All competitor facts were checked in October 2026. Prices are listed entry tiers and can change.

| Player | What it sells | Entry price | What it leaves to the founder |
| --- | --- | --- | --- |
| Postiz | Agentic scheduler, 30+ networks, AI copilot, analytics, API | $29/mo | Strategy, positioning, outcome attribution |
| Buffer | Scheduling, inbox, analytics, UTM support | $6/channel/mo | What to say, why, and whether it worked |
| Hootsuite | "Social OS": publishing, listening, benchmarking | $99/user/mo | Product-specific strategy; advanced ROI sits above entry |
| Metricool | Publishing, analytics, ads, competitor reporting | $25/mo | Product-grounded positioning; end-to-end attribution |
| Jasper | Marketing AI with brand/product context | $59/mo annual | Publishing, distribution, measured outcomes |
| Clay | B2B GTM data and agent workflows | $185/mo | A founder's product-distribution cycle |
| HubSpot Breeze | CRM-grounded agents across marketing/sales/service | Suite pricing | Product context, founder-priced self-serve |
| AI CMO platforms (Okara, Lindy, Tempo) | Research, strategy documents, agent workflows | $30–$249/mo | The category is crowded and vague; the strongest loops are niche-specific |
| Agencies | Done-for-you strategy and execution | Retainer | Self-serve, reusable system, visible evidence |

**The gap.** Schedulers execute without deciding. AI writers create without distributing. Automation platforms require the founder to design the workflow. Agencies decide and execute but do not scale down. None of them takes responsibility for **one complete, product-aware distribution cycle with approval and measured outcomes** at a founder-friendly price. That is the space Banyan occupies.

**Publishing constraints**

- LinkedIn personal-profile posting is available self-serve; company pages require Community Management API review.
- X is pay-per-use (about $0.015 per post, $0.20 per post containing a URL); rate limits apply.
- Postiz is AGPL-3.0 open source; hosted plans start at $29/month and include API access.
- The MVP can realistically publish to a consenting founder's personal LinkedIn and X accounts. It should not promise company pages or high-volume automation.

---

## Appendix C — Commercial model and first 30 days

**Pricing hypothesis**

| Plan | Price | Includes |
| --- | --- | --- |
| Free intake | $0 | Product snapshot, one strategy proposal, one sample asset. No publishing. |
| Starter | $29/mo or $290/yr | 1 product, 1 cycle at a time, 3 formats, 2 live channels, 30 assets/mo, approvals, tracking, next-cycle proposal |
| Pro | $79/mo or $790/yr | 3 products, more cycles, experiments, competitor watch, priority model access |
| Agency | $199/mo, later | 10 client workspaces, white-label cycle reports |

Publishing accounts are owned by the customer; Banyan does not resell platform access. The free intake is the acquisition wedge; the paid product is the cycle.

**First 30 days**

| Window | Objective | Gate |
| --- | --- | --- |
| Days 1–3 | Deploy safely; health check; seed; close launch-audit P0s | Clean-host runbook works |
| Days 4–7 | URL intake + editable snapshot; one-question objective | 20/20 test products usable without rewriting |
| Days 8–14 | Prove the cycle with real accounts; instrument each stage | One provider-confirmed publication on each live channel; one tracked signup |
| Days 15–21 | Ten design partners; supervised cycles; cycle report + next proposal | 8 of 10 complete a cycle |
| Days 22–28 | Billing; open beta to 50; publish three honest cycle teardowns | First paid workspace |
| Days 29–30 | Retro; kill one surface; double down on the channel that produced outcomes | Decision on the next cycle, not a new feature |

**Do not launch** until the cycle gate passes. A public launch before a completed cycle invites the comparison Banyan loses: "another AI content tool."

---

## Appendix D — Risks and assumptions

| Risk / assumption | Evidence today | Mitigation | Kill signal |
| --- | --- | --- | --- |
| The cycle completes under real conditions | No design-partner run yet | Supervise the first ten; instrument every stage; fix the first failure | Fewer than 6 of 10 complete a cycle |
| URL intake feels intelligent | Not built | Evaluation set of 50 pages; provenance; one-question correction | Over 30% require rewriting from scratch |
| Publishing works with live accounts | Adapter built, unverified | Prove one publication per channel before launch; manual fallback | No live publication after two weeks of trying |
| Founders will approve AI-written assets | No data | Product grounding, diffs, easy edits, voice controls | Approval rate below 25% |
| One cycle is enough to retain | No data | Next-cycle proposal, weekly review, learning memory | D30 return below 20% |
| Three formats are genuinely adapted | Text built; video script only | Distinct briefs per channel; human edit; measure edit rate | Founders say the formats feel duplicated |
| $29 is the right entry price | Hypothesis | Test $29 vs $49; pre-sell design partners | Fewer than 3 of 10 convert |
| The market is large enough | No sizing | Start narrow; expand to two-person teams after 100 workspaces | CAC payback above 12 months |
| LinkedIn/X access remains viable | Personal LinkedIn self-serve; X metered; company pages gated | Personal profiles only; manual fallback; direct OAuth P1 | Primary path blocked with no fallback |
| Trust survives model mistakes | Provenance and approvals exist | No fabricated research; evidence or unknown; audit | Any shipped fabricated metric |

**Assumptions to test in the first 60 days:** A1 the completed cycle is more persuasive than a diagnosis; A2 the founder spends under 30 minutes; A3 three formats feel distinct; A4 two live channels are enough; A5 approval rate clears 50%; A6 one measured signup justifies renewal; A7 $29 is below the trial threshold; A8 the next-cycle proposal is accepted often enough to retain.

---

## Appendix E — Sources and evidence

1. Postiz product — https://postiz.com/
2. Postiz pricing — https://postiz.com/pricing
3. Postiz API — https://docs.postiz.com/public-api/introduction
4. Postiz repository (AGPL-3.0) — https://github.com/gitroomhq/postiz-app
5. Buffer pricing — https://buffer.com/pricing
6. Hootsuite plans — https://www.hootsuite.com/plans
7. Metricool pricing — https://metricool.com/pricing/
8. Jasper pricing — https://www.jasper.ai/pricing
9. Jasper platform — https://www.jasper.ai/platform
10. Clay pricing — https://www.clay.com/pricing
11. HubSpot AI / Breeze — https://www.hubspot.com/products/artificial-intelligence
12. Okara pricing — https://okara.ai/pricing
13. Lindy pricing — https://www.lindy.ai/pricing
14. Tempo — https://www.withtempo.ai/
15. LinkedIn Share on LinkedIn — https://learn.microsoft.com/en-us/linkedin/consumer/integrations/self-serve/share-on-linkedin
16. LinkedIn Community Management API — https://developer.linkedin.com/product-catalog/marketing/community-management-api
17. LinkedIn restricted uses — https://learn.microsoft.com/en-us/linkedin/marketing/restricted-use-cases
18. X API pricing — https://docs.x.com/x-api/getting-started/pricing
19. X rate limits — https://docs.x.com/x-api/fundamentals/rate-limits
20. X developer policy — https://docs.x.com/developer-terms/policy

Internal evidence: [README.md](README.md), [vision.md](vision.md), [philosophy.md](philosophy.md), [progress.md](progress.md), [docs/LAUNCH_AUDIT.md](docs/LAUNCH_AUDIT.md), [docs/IMPLEMENTATION_REPORT.md](docs/IMPLEMENTATION_REPORT.md), [onboarding route](src/app/api/onboarding/route.ts), [planning handler](src/lib/agents/handlers/planning.ts), [distribution handler](src/lib/agents/handlers/distribution.ts), [publishing boundary](src/lib/publishing/types.ts), [growth-loop catalogue](src/lib/growth-loop.ts).

**Caveats.** Competitor prices are public snapshots, not audited contracts. No customer interviews or market-sizing study have been run; the ICP and willingness to pay are hypotheses. Publishing has not been exercised with live SocialFlow.ai credentials in this environment. The "autonomous" language describes the long-term operating model; the MVP claim is approved execution.
