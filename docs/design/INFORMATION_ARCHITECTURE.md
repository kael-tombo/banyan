# Banyan — Information Architecture

Organization → product workspace → distribution operation. Every route below exists in
`src/app`; navigation is defined once in `src/components/app-nav.ts`.

## 1. Global shell

- **Brand / home:** `/app`
- **Active product switcher:** every accessible product, grouped by organization; search; create product.
- **Breadcrumb:** group label → destination label (desktop).
- **Search / command palette:** `Ctrl/⌘ K`, all destinations plus quick actions.
- **Credits:** visible on `sm+`, links to `/app/credits`.
- **Attention:** “waiting on you” count links to `/app/approvals`.
- **Profile / logout:** rail footer.
- **Mobile:** drawer with the same destinations, focus-trapped, closes on navigation/Escape.

## 2. Navigation groups

| Group | Destinations | Logic |
| --- | --- | --- |
| Today | `/app` Dashboard · `/app/approvals` Approvals · `/app/organization` All products | What needs a human now; portfolio view. |
| Plan | `/app/cycles` · `/app/goals` · `/app/strategy` · `/app/opportunities` | Decide what to do and why. |
| Distribute | `/app/campaigns` · `/app/content` · `/app/calendar` · `/app/publishing` | Produce and send. |
| Measure | `/app/results` · `/app/analytics` · `/app/experiments` | Judge outcomes and learn. |
| Context (collapsed) | `/app/product` · `/app/brief` · `/app/audience` · `/app/workspace` · `/app/context` | Durable product knowledge. |
| System (collapsed) | `/app/connections` · `/app/activity` · `/app/autonomy` · `/app/usage` · `/app/credits` | Integration and operating settings. |
| Footer | `/app/settings`, self-distribution `/app/growth` | Account and Banyan’s own workspace. |

Groups collapse only when they do not contain the current route. A collapsed group with attention shows
a fig dot so a decision cannot be hidden.

## 3. Route map

```
/                         Landing
/login /signup /signup/complete /forgot-password /reset-password /verify-email
/onboarding               Default: first-cycle intake
/onboarding?mode=detailed Detailed setup wizard
/app                      Dashboard
/app/approvals            Human decision queue
/app/organization         Portfolio of products in the active organization
/app/cycles[/new|/:id]    Complete distribution cycles
/app/goals[/:id]          Objectives and plans
/app/strategy             Strategy proposals and approvals
/app/opportunities        Growth opportunities
/app/campaigns[/new|/:id] Coordinated pushes
/app/content[/new|/:id]   Content library, editor and approval
/app/calendar             Scheduled and published calendar
/app/publishing           Publication queue and failures
/app/results              Outcome evidence
/app/analytics            Funnel and tracked links
/app/experiments[/:id]    Tests and verdicts
/app/product              Product profile and scan
/app/brief /app/audience /app/workspace /app/context
/app/connections          SocialFlow.ai / provider state
/app/activity             Agent task history
/app/autonomy             Autonomy policy and spot checks
/app/usage /app/credits   Model and credit ledgers
/app/settings             Account and workspace settings
/app/growth               Banyan’s own self-distribution workspace
```

## 4. Product switching rules

Implemented in `src/lib/navigation/product-switch.ts`:

- Preserve a product-scoped **section root**: cycles, goals, strategy, opportunities, campaigns, content,
  calendar, publishing, results, analytics, experiments, approvals.
- Do **not** preserve record URLs (`/app/content/:id`): the record belongs to the previous workspace.
  Land on the section root instead.
- Do **not** preserve organization, settings, workspace, product profile, connections, usage, credits,
  activity, autonomy, context, brief, audience or growth. Land on `/app`.
- The server re-validates the active product on every request through the active-product cookie; the
  client only expresses a preference.

## 5. Context and navigation invariants

1. A route exists in the palette if and only if it exists in the rail (both read `app-nav.ts`).
2. The longest matching route owns the active state.
3. Every product-scoped query is filtered server-side by the active workspace.
4. Breadcrumbs reflect the owning group and destination, not the URL segments.
5. The command palette and rail never expose routes the user cannot access.

## 6. Known IA gaps

- Mobile drawer lists every group without collapsing setup groups.
- There is no dedicated distribution-center page named exactly that; `/app/publishing` and
  `/app/connections` split the job.
- Agents are represented through `/app/activity` and cycle tasks, not a separate agent gallery. This is
  deliberate: the product is task-oriented, not chatbot-oriented.
