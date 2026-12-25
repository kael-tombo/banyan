// Renders the Banyan MVP backlog from scripts/backlog/stories-*.mjs into:
//   docs/user-stories.json, docs/USER_STORIES.md, docs/USER_STORY_DEPENDENCIES.md,
//   docs/ACCEPTANCE_CRITERIA.md, docs/IMPLEMENTATION_ROADMAP.md, docs/SPRINT_PLAN.md,
//   docs/VISION_STORY_MAP.md
// Usage: node scripts/backlog/render.mjs [--check]
// --check validates only (non-zero exit on problems) and writes nothing.

import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { storiesA } from "./stories-a.mjs";
import { storiesB } from "./stories-b.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const docs = (f) => join(root, "docs", f);
const checkOnly = process.argv.includes("--check");

const stories = [...storiesA, ...storiesB].sort((a, b) => a.id.localeCompare(b.id));
const byId = new Map(stories.map((s) => [s.id, s]));

// ───────────── Journey-stage traceability (STRATEGY.md §7) ─────────────
// Every story anchors to one stage of the founder journey in STRATEGY.md §7,
// to "foundation" (platform work every stage stands on), or to "end-to-end"
// (suites that span the whole journey). The map is checked: every story must
// be anchored and every journey stage must have at least one story.
const FOUNDATION = "foundation";
const END_TO_END = "end-to-end";
const journeyStages = [
  { n: 1, name: "Ship / intake", what: "The founder provides a product URL or update; Banyan fetches what is public and labels each fact by provenance." },
  { n: 2, name: "Understand", what: "The founder reviews the snapshot and answers one question: what should this cycle produce? Objective, metric and audience follow." },
  { n: 3, name: "Strategize", what: "Positioning and three channel bets with reasoning and confidence; the founder approves the strategy." },
  { n: 4, name: "Plan", what: "One cycle plan: three formats, two live channels + one manual, cadence, dependencies and one success metric." },
  { n: 5, name: "Create", what: "A LinkedIn post, an X thread and a short-video script in the founder's voice; every revision preserved." },
  { n: 6, name: "Approve", what: "The per-asset human gate: server-side, recorded, reset by any edit." },
  { n: 7, name: "Execute", what: "Publish through a real integration, or record the manual path with a live URL; blocked states visible and retryable." },
  { n: 8, name: "Measure", what: "First-party visits and signups, with limitations named; nothing invented, nothing estimated into the gaps." },
  { n: 9, name: "Learn / propose", what: "One evidence-backed next move and a proposed next cycle — the loop closes." },
];
const STAGES = {
  // Foundation — platform work every journey stage stands on
  "US-001": FOUNDATION, "US-002": FOUNDATION, "US-003": FOUNDATION, "US-004": FOUNDATION, "US-005": FOUNDATION,
  "US-006": FOUNDATION, "US-007": FOUNDATION, "US-008": FOUNDATION, "US-009": FOUNDATION, "US-010": FOUNDATION,
  "US-011": FOUNDATION, "US-012": FOUNDATION, "US-013": FOUNDATION, "US-014": FOUNDATION, "US-015": FOUNDATION,
  "US-016": FOUNDATION, "US-017": FOUNDATION, "US-045": FOUNDATION, "US-055": FOUNDATION, "US-056": FOUNDATION,
  "US-061": FOUNDATION, "US-062": FOUNDATION, "US-063": FOUNDATION, "US-064": FOUNDATION, "US-065": FOUNDATION,
  "US-066": FOUNDATION, "US-067": FOUNDATION, "US-068": FOUNDATION, "US-070": FOUNDATION, "US-071": FOUNDATION,
  "US-072": FOUNDATION, "US-073": FOUNDATION, "US-076": FOUNDATION, "US-077": FOUNDATION, "US-080": FOUNDATION,
  "US-081": FOUNDATION, "US-083": FOUNDATION,
  // 1 — Ship / intake
  "US-018": 1, "US-019": 1, "US-021": 1, "US-084": 1,
  // 2 — Understand
  "US-020": 2, "US-022": 2, "US-023": 2, "US-024": 2, "US-025": 2, "US-026": 2, "US-085": 2, "US-086": 2,
  // 3 — Strategize
  "US-040": 3, "US-042": 3, "US-043": 3,
  // 4 — Plan
  "US-039": 4, "US-046": 4,
  // 5 — Create
  "US-044": 5, "US-050": 5, "US-054": 5,
  // 6 — Approve
  "US-051": 6, "US-052": 6,
  // 7 — Execute
  "US-027": 7, "US-028": 7, "US-029": 7, "US-030": 7, "US-031": 7, "US-032": 7, "US-033": 7, "US-034": 7,
  "US-035": 7, "US-036": 7, "US-037": 7, "US-038": 7, "US-041": 7, "US-047": 7, "US-048": 7, "US-049": 7,
  "US-053": 7, "US-069": 7,
  // 8 — Measure
  "US-057": 8, "US-058": 8, "US-060": 8,
  // 9 — Learn / propose
  "US-059": 9, "US-078": 9, "US-079": 9, "US-082": 9,
  // End-to-end suites
  "US-074": END_TO_END, "US-075": END_TO_END,
};
const stageOf = (id) => STAGES[id];
const stageName = (id) => {
  const st = STAGES[id];
  if (st === FOUNDATION) return "Foundation";
  if (st === END_TO_END) return "End-to-end (spans the journey)";
  return `Stage ${st} — ${journeyStages[st - 1].name}`;
};

// ───────────── Validation ─────────────
const problems = [];
const seen = new Set();
for (const s of stories) {
  if (seen.has(s.id)) problems.push(`${s.id}: duplicate id`);
  seen.add(s.id);
  for (const k of ["title", "epic", "code", "priority", "status", "as", "want", "so", "context", "fr", "nfr", "ac", "deps", "impl", "tests"]) {
    if (s[k] === undefined || (Array.isArray(s[k]) && s[k].length === 0)) problems.push(`${s.id}: missing ${k}`);
  }
  if (!["P0", "P1", "P2"].includes(s.priority)) problems.push(`${s.id}: bad priority ${s.priority}`);
  if (!["Backlog", "Ready", "In Progress", "Review", "Done", "Blocked"].includes(s.status)) problems.push(`${s.id}: bad status ${s.status}`);
  if (s.status === "Done" && !s.evidence) problems.push(`${s.id}: Done without evidence`);
  if (s.status === "Blocked" && !s.blocker) problems.push(`${s.id}: Blocked without blocker`);
  for (const d of [...s.deps.stories, ...s.deps.optional]) if (!byId.has(d)) problems.push(`${s.id}: unknown dependency ${d}`);
  if (!s.ac.every((a) => /^Given .+, When .+, Then .+/.test(a))) problems.push(`${s.id}: acceptance criteria must be Given/When/Then`);
  if (!(s.id in STAGES)) problems.push(`${s.id}: missing journey-stage anchor (add it to STAGES in render.mjs)`);
}

// Journey coverage: every stage of STRATEGY.md §7 must have at least one story.
for (const st of journeyStages) {
  if (!stories.some((s) => STAGES[s.id] === st.n)) problems.push(`journey stage ${st.n} (${st.name}) has no story`);
}

// Cycle check + topological depth (wave) over mandatory dependencies.
const depth = new Map();
const visiting = new Set();
function depthOf(id, path = []) {
  if (depth.has(id)) return depth.get(id);
  if (visiting.has(id)) { problems.push(`cycle: ${[...path, id].join(" → ")}`); return 0; }
  visiting.add(id);
  const s = byId.get(id);
  const d = s.status === "Done" ? 0 : 1 + Math.max(0, ...s.deps.stories.map((x) => depthOf(x, [...path, id])));
  visiting.delete(id);
  depth.set(id, d);
  return d;
}
stories.forEach((s) => depthOf(s.id));

// Sprint order: a story may not be planned before a mandatory dependency.
for (const s of stories) {
  for (const d of s.deps.stories) {
    const dep = byId.get(d);
    if (dep && dep.status !== "Done" && dep.sprint > s.sprint) problems.push(`${s.id} (sprint ${s.sprint}) depends on ${d} (sprint ${dep.sprint})`);
  }
}

if (problems.length) {
  console.error(`Backlog has ${problems.length} problem(s):\n  ${problems.join("\n  ")}`);
  process.exit(1);
}

// Critical path: the longest chain of not-done mandatory dependencies ending in a P0 story.
const longest = new Map();
function chain(id) {
  if (longest.has(id)) return longest.get(id);
  const s = byId.get(id);
  if (s.status === "Done") { longest.set(id, []); return []; }
  let best = [];
  for (const d of s.deps.stories) { const c = chain(d); if (c.length > best.length) best = c; }
  const out = [...best, id];
  longest.set(id, out);
  return out;
}
const criticalPath = stories.filter((s) => s.priority === "P0").map((s) => chain(s.id)).sort((a, b) => b.length - a.length)[0];

if (checkOnly) {
  console.log(`Backlog OK: ${stories.length} stories, critical path ${criticalPath.length} stories.`);
  process.exit(0);
}

// ───────────── Shared helpers ─────────────
const count = (pred) => stories.filter(pred).length;
const byStatus = (st) => count((s) => s.status === st);
const epics = [...new Set(stories.map((s) => s.epic))];
const header = (title, intro) =>
  `# ${title}\n\n> Generated by \`node scripts/backlog/render.mjs\` from \`scripts/backlog/stories-*.mjs\`. Do not edit by hand.\n\n${intro}\n\n`;
const list = (xs) => (xs.length ? xs.map((x) => `- ${x}`).join("\n") : "- None");
const link = (id) => `[${id}](USER_STORIES.md#${id.toLowerCase()})`;
const summary = `**${stories.length} stories** · Done ${byStatus("Done")} · Ready ${byStatus("Ready")} · Backlog ${byStatus("Backlog")} · Blocked ${byStatus("Blocked")} · P0 ${count((s) => s.priority === "P0")} · P1 ${count((s) => s.priority === "P1")} · P2 ${count((s) => s.priority === "P2")}`;

// ───────────── user-stories.json ─────────────
const json = {
  generated: new Date().toISOString().slice(0, 10),
  source: "scripts/backlog/stories-*.mjs",
  totals: { stories: stories.length, done: byStatus("Done"), ready: byStatus("Ready"), backlog: byStatus("Backlog"), blocked: byStatus("Blocked") },
  criticalPath,
  stories: stories.map((s) => ({
    id: s.id, title: s.title, epic: s.epic, code: s.code, priority: s.priority, status: s.status, sprint: s.sprint, wave: depth.get(s.id),
    stage: STAGES[s.id], stageName: stageName(s.id),
    story: { as: s.as, want: s.want, so: s.so }, businessContext: s.context,
    functionalRequirements: s.fr, nonFunctionalRequirements: s.nfr, acceptanceCriteria: s.ac,
    dependencies: s.deps, technicalImplementation: s.impl, testScenarios: s.tests,
    evidence: s.evidence ?? null, blocker: s.blocker ?? null,
  })),
};

// ───────────── USER_STORIES.md (mandatory template) ─────────────
function storyMd(s) {
  const done = s.status === "Done";
  const box = (b) => (done ? `- [x] ${b}` : `- [ ] ${b}`);
  return `## ${s.id}

# ${s.id} — ${s.title}

Epic: ${s.epic}
Priority: ${s.priority}
Status: ${s.status}${s.blocker ? `\nBlocker: ${s.blocker}` : ""}${s.evidence ? `\nEvidence: ${s.evidence}` : ""}
Journey stage: ${stageName(s.id)} ([VISION_STORY_MAP.md](VISION_STORY_MAP.md))
Planned sprint: ${s.sprint === 0 ? "already delivered" : s.sprint} · Dependency wave: ${depth.get(s.id)}

## User Story

As a ${s.as},
I want ${s.want},
so that ${s.so}.

## Business Context

${s.context}

## Functional Requirements

${list(s.fr)}

## Non-Functional Requirements

${list(s.nfr)}

## Acceptance Criteria

${s.ac.map((a) => `- ${a.replace(/, When /, ",\n  When ").replace(/, Then /, ",\n  Then ")}`).join("\n")}

## Dependencies

- Internal story dependencies: ${s.deps.stories.length ? s.deps.stories.map(link).join(", ") : "none"}${s.deps.optional.length ? ` (optional: ${s.deps.optional.map(link).join(", ")})` : ""}
- External services: ${s.deps.external.join(", ") || "none"}
- Infrastructure dependencies: ${s.deps.infra.join(", ") || "none"}
- API dependencies: ${s.deps.api.join(", ") || "none"}

## Technical Implementation

- Frontend changes: ${s.impl.frontend}
- Backend changes: ${s.impl.backend}
- Database changes: ${s.impl.database}
- Integration changes: ${s.impl.integration}
- Background processing changes: ${s.impl.jobs}

## Test Scenarios

- Happy path: ${s.tests.happy}
- Validation failure: ${s.tests.validation}
- Authorization failure: ${s.tests.authorization}
- External service failure: ${s.tests.external}
- Retry and recovery: ${s.tests.retry}

## Definition of Done

${["Implementation complete", "Unit tests pass", "Integration tests pass", "Acceptance criteria verified", "Documentation updated", "Docker environment validated"].map(box).join("\n")}
`;
}
const storiesMd =
  header("User Stories", `${summary}\n\nStories marked **Done** are verified by the evidence shown. Every story anchors to a stage of the founder journey in [STRATEGY.md §7](../STRATEGY.md) — see [VISION_STORY_MAP.md](VISION_STORY_MAP.md). Stories marked **Blocked** depend on an external capability that does not exist yet ([SOCIALFLOW_INTEGRATION_AUDIT.md](SOCIALFLOW_INTEGRATION_AUDIT.md)).`) +
  epics.map((e) => `- **${e}**: ${stories.filter((s) => s.epic === e).map((s) => link(s.id)).join(", ")}`).join("\n") +
  "\n\n---\n\n" +
  stories.map(storyMd).join("\n---\n\n");

// ───────────── USER_STORY_DEPENDENCIES.md ─────────────
const codes = ["INF", "AUTH", "ONB", "PROFILE", "SF", "AI", "CONTENT", "CAMP", "BILL", "ANALYTICS", "ORG", "OPS"];
const waves = [...new Set([...depth.values()])].sort((a, b) => a - b);
const mermaid = [
  "```mermaid",
  "graph LR",
  ...codes.map((c) => {
    const ids = stories.filter((s) => s.code === c);
    return `  subgraph ${c}\n${ids.map((s) => `    ${s.id.replace("-", "")}["${s.id}${s.status === "Done" ? " ✓" : s.status === "Blocked" ? " ⛔" : ""}"]`).join("\n")}\n  end`;
  }),
  ...stories.flatMap((s) => s.deps.stories.map((d) => `  ${d.replace("-", "")} --> ${s.id.replace("-", "")}`)),
  ...stories.flatMap((s) => s.deps.optional.map((d) => `  ${d.replace("-", "")} -.-> ${s.id.replace("-", "")}`)),
  "```",
].join("\n");
const depRows = stories.map((s) =>
  `| ${link(s.id)} | ${s.code} | ${s.priority} | ${s.status} | ${s.deps.stories.join(", ") || "—"} | ${s.deps.optional.join(", ") || "—"} | ${[...s.deps.external, ...s.deps.api].join("; ") || "—"} | ${depth.get(s.id)} |`,
).join("\n");
const blockedBy = stories.filter((s) => s.status === "Blocked");
const dependents = (id) => stories.filter((s) => s.deps.stories.includes(id)).map((s) => s.id);
const depsMd =
  header("User Story Dependencies", `${summary}\n\nCodes: INF infrastructure · AUTH authentication · ONB onboarding · PROFILE product intelligence · SF SocialFlow.ai and distribution · AI AI services · CONTENT content · CAMP campaigns · BILL credits · ANALYTICS analytics · OPS operations, security, UX and QA.`) +
  `## Graph\n\nSolid arrows are blocking dependencies; dotted arrows are optional. ✓ done, ⛔ blocked on an external dependency.\n\n${mermaid}\n\n` +
  `## Dependency table\n\n| Story | Code | Priority | Status | Blocking deps | Optional deps | External / API deps | Wave |\n| --- | --- | --- | --- | --- | --- | --- | --- |\n${depRows}\n\n` +
  `## Parallelisable waves\n\nStories in the same wave have no blocking dependency on each other and can be built in parallel once the previous wave is done. Wave 0 is already delivered.\n\n` +
  waves.map((w) => `- **Wave ${w}**: ${stories.filter((s) => depth.get(s.id) === w).map((s) => s.id).join(", ")}`).join("\n") +
  `\n\n## Critical path\n\nThe longest chain of blocking dependencies ending in a P0 story (${criticalPath.length} stories). Any delay here delays the MVP.\n\n${criticalPath.map(link).join(" → ")}\n\n` +
  `## External dependencies\n\n| Dependency | Stories | Status |\n| --- | --- | --- |\n` +
  [...new Set(stories.flatMap((s) => [...s.deps.external, ...s.deps.api]))].sort().map((x) => `| ${x} | ${stories.filter((s) => [...s.deps.external, ...s.deps.api].includes(x)).map((s) => s.id).join(", ")} | ${/SocialFlow/.test(x) ? "**Unavailable** (no API exists)" : "Available or optional"} |`).join("\n") +
  `\n\n## Integration risks\n\n` +
  `1. **SocialFlow.ai has no API (critical).** Blocks ${blockedBy.map((s) => s.id).join(", ")}. Mitigation: contract + mocked adapter (US-030, US-031) and export mode (US-034) keep the journey working; enabling the adapter is gated by the live smoke test (US-037).\n` +
  `2. **Primary activation metric cannot be met through SocialFlow.ai** until US-037 passes. Mitigation: report both "through SocialFlow.ai" and "any path" honestly (US-058).\n` +
  `3. **Email delivery needs an SMTP provider in production.** US-011, US-012, US-017, US-073 depend on US-010. Mitigation: labelled dev transport; production config documented.\n` +
  `4. **AI provider availability.** Every AI workflow has a labelled deterministic fallback (US-022, US-042, US-044).\n` +
  `5. **Redis introduces a new runtime dependency.** Postgres remains the source of truth; idempotency keys make duplicate or lost messages harmless (ADR-002).\n` +
  `\n## Most depended-on stories\n\n` +
  stories.map((s) => [s.id, dependents(s.id)]).filter(([, d]) => d.length >= 3).sort((a, b) => b[1].length - a[1].length).map(([id, d]) => `- ${link(id)} unblocks ${d.length}: ${d.join(", ")}`).join("\n") + "\n";

// ───────────── ACCEPTANCE_CRITERIA.md ─────────────
const acMd =
  header("Acceptance Criteria", `${summary}\n\nEvery story's acceptance criteria in Given / When / Then form, grouped by epic. A story is complete only when all of its criteria are verified and the verification is recorded in [DEVELOPMENT_PROGRESS.md](DEVELOPMENT_PROGRESS.md).`) +
  epics.map((e) => `## ${e}\n\n` + stories.filter((s) => s.epic === e).map((s) =>
    `### ${s.id} — ${s.title} (${s.status})\n\n${s.ac.map((a, i) => `${i + 1}. ${a.replace(/^Given /, "**Given** ").replace(/, When /, ", **When** ").replace(/, Then /, ", **Then** ")}`).join("\n")}`).join("\n\n")).join("\n\n") + "\n";

// ───────────── IMPLEMENTATION_ROADMAP.md ─────────────
const phaseOf = (s) => {
  if (s.status === "Done") return "Already delivered";
  if (["US-074", "US-075", "US-067", "US-068", "US-066"].includes(s.id)) return "Phase 9 — Hardening";
  if (s.id === "US-077" || s.id === "US-070" || s.id === "US-071") return "Phase 10 — Release";
  return {
    INF: "Phase 2 — Infrastructure", OPS: "Phase 9 — Hardening", AUTH: "Phase 3 — Authentication and onboarding",
    ONB: "Phase 3 — Authentication and onboarding", PROFILE: "Phase 4 — Product intelligence", SF: "Phase 5 — SocialFlow.ai integration",
    AI: "Phase 6 — Strategy and content", CONTENT: "Phase 6 — Strategy and content", CAMP: "Phase 7 — Campaign execution",
    BILL: "Phase 8 — Credits and analytics", ANALYTICS: "Phase 8 — Credits and analytics", ORG: "Phase 3 — Authentication and onboarding",
  }[s.code];
};
const phaseOverride = { "US-007": "Phase 2 — Infrastructure", "US-009": "Phase 2 — Infrastructure", "US-064": "Phase 2 — Infrastructure", "US-040": "Phase 6 — Strategy and content", "US-041": "Phase 7 — Campaign execution", "US-072": "Phase 7 — Campaign execution", "US-076": "Phase 8 — Credits and analytics", "US-069": "Phase 7 — Campaign execution", "US-065": "Phase 8 — Credits and analytics", "US-073": "Phase 9 — Hardening" };
const phases = ["Already delivered", "Phase 2 — Infrastructure", "Phase 3 — Authentication and onboarding", "Phase 4 — Product intelligence", "Phase 5 — SocialFlow.ai integration", "Phase 6 — Strategy and content", "Phase 7 — Campaign execution", "Phase 8 — Credits and analytics", "Phase 9 — Hardening", "Phase 10 — Release"];
const phaseFor = (s) => (s.status === "Done" ? "Already delivered" : phaseOverride[s.id] ?? phaseOf(s));
const roadmapMd =
  header("Implementation Roadmap", `${summary}\n\nPhases follow the brief's autonomous development protocol. Phase 0 (repository audit) and Phase 1 (this backlog) are complete. Within a phase, build in dependency-wave order; never start a story before its blocking dependencies are Done.`) +
  `## Phase 0 — Repository audit ✓\n\n[PROJECT_AUDIT.md](PROJECT_AUDIT.md), [CURRENT_ARCHITECTURE.md](CURRENT_ARCHITECTURE.md), [TECHNICAL_DEBT.md](TECHNICAL_DEBT.md), [MVP_GAP_ANALYSIS.md](MVP_GAP_ANALYSIS.md), [SOCIALFLOW_INTEGRATION_AUDIT.md](SOCIALFLOW_INTEGRATION_AUDIT.md), [ARCHITECTURE_DECISIONS.md](ARCHITECTURE_DECISIONS.md). Baseline: 354/354 unit, 42/42 E2E.\n\n` +
  `## Phase 1 — Backlog ✓\n\nThis backlog: ${stories.length} stories with dependencies, acceptance criteria and a sprint plan.\n\n` +
  phases.map((p) => {
    const ss = stories.filter((s) => phaseFor(s) === p).sort((a, b) => depth.get(a.id) - depth.get(b.id) || a.id.localeCompare(b.id));
    if (!ss.length) return "";
    return `## ${p}\n\n| Story | Priority | Status | Wave | Blocking deps |\n| --- | --- | --- | --- | --- |\n${ss.map((s) => `| ${link(s.id)} ${s.title} | ${s.priority} | ${s.status} | ${depth.get(s.id)} | ${s.deps.stories.join(", ") || "—"} |`).join("\n")}\n`;
  }).join("\n") +
  `\n## Exit criteria (from the brief, §25)\n\nThe MVP is declared ready only when every P0 story is Done with evidence, the end-to-end journey (US-074) and failure suite (US-075) pass in Docker, and the SocialFlow.ai publishing path is either verified (US-037) or reported as the single remaining external blocker.\n`;

// ───────────── SPRINT_PLAN.md ─────────────
const sprints = [...new Set(stories.map((s) => s.sprint))].sort((a, b) => a - b);
const sprintGoals = {
  0: "Already delivered before the MVP brief",
  1: "Foundation: Compose stack, queue, shared rate limiting, provider-neutral distribution, Postiz removed",
  2: "Accounts and onboarding foundations; SocialFlow.ai contract and adapter; export mode as the live path",
  3: "Product intelligence and strategy: URL analysis, approved profile, structured strategy",
  4: "Content and campaigns: generation, lifecycle, distribution, first publication; funnel events",
  5: "Credits, notifications, metrics; SocialFlow.ai stories if its API appears",
  6: "Hardening and release: end-to-end and failure suites in Docker, backups, cleanup",
  7: "Built after the backlog froze: cycle report, billing, supervised autonomy, multi-product, 360° onboarding",
};
const sprintMd =
  header("Sprint Plan", `${summary}\n\nTwo-week sprints. Planned order respects every blocking dependency (validated by the generator). Blocked stories are planned where they would land if SocialFlow.ai ships its API in time; they do not hold up any other story.`) +
  sprints.map((n) => {
    const ss = stories.filter((s) => s.sprint === n);
    return `## ${n === 0 ? "Delivered" : `Sprint ${n}`} — ${sprintGoals[n] ?? ""}\n\n| Story | Code | Priority | Status |\n| --- | --- | --- | --- |\n${ss.map((s) => `| ${link(s.id)} ${s.title} | ${s.code} | ${s.priority} | ${s.status} |`).join("\n")}\n\n${n === 0 ? "" : `P0 in sprint: ${ss.filter((s) => s.priority === "P0").length} · total: ${ss.length}\n`}`;
  }).join("\n");

// ───────────── VISION_STORY_MAP.md ─────────────
const storyRow = (s) => `| [${s.id}](USER_STORIES.md#${s.id.toLowerCase()}) ${s.title} | ${s.priority} | ${s.status} |`;
const stageTable = (ss, emptyNote) =>
  ss.length
    ? `| Story | Priority | Status |\n| --- | --- | --- |\n${ss.sort((a, b) => a.priority.localeCompare(b.priority) || a.id.localeCompare(b.id)).map(storyRow).join("\n")}`
    : emptyNote;
const doneIn = (st) => stories.filter((s) => STAGES[s.id] === st && s.status === "Done").length;
const notDoneP0 = stories.filter((s) => s.priority === "P0" && s.status !== "Done").map((s) => s.id);
const stageSections = journeyStages
  .map((st) => {
    const ss = stories.filter((s) => STAGES[s.id] === st.n);
    const done = ss.filter((s) => s.status === "Done");
    return `## Stage ${st.n} — ${st.name}

${st.what}

Done here: ${done.length} of ${ss.length} stories.

${stageTable(ss, "_No story anchors here — the map validation fails._")}`;
  })
  .join("\n\n");
const foundationStories = stories.filter((s) => STAGES[s.id] === FOUNDATION);
const e2eStories = stories.filter((s) => STAGES[s.id] === END_TO_END);
const visionMapMd =
  header(
    "Vision → Story Map",
    `${summary}\n\nThe traceability spine: [vision.md](../vision.md) and [STRATEGY.md](../STRATEGY.md) define the goal; STRATEGY.md §7 defines the nine-stage founder journey; every user story anchors to one stage (or to foundation / end-to-end suites) and carries Given/When/Then acceptance criteria verified by the evidence column. This file is generated and validated — a story without an anchor, or a stage without a story, fails \`render.mjs --check\`.\n\n**The promise being traced (STRATEGY.md §3):** *Ship one update. Get one complete distribution cycle: strategy, three channel-native assets, your approval, real publishing, measured results, and the next move.*`
  ) +
  `## How development stays story-driven, end to end

1. **Goal first.** New work starts from [vision.md](../vision.md) and [STRATEGY.md](../STRATEGY.md) — if it does not serve the cycle, it waits.
2. **Story second.** Add or update the story in \`scripts/backlog/stories-*.mjs\` with its journey-stage anchor, Given/When/Then acceptance criteria and dependency list. \`Done\` requires an evidence string naming the test or run that proved it.
3. **Build third.** Implement to the story's functional requirements; never start a story before its blocking dependencies are \`Done\`.
4. **Verify fourth.** Unit/integration tests per the test scenarios, the CI founder journey, then \`node scripts/backlog/render.mjs --check\` and \`node scripts/backlog/render.mjs\` to regenerate this file and the backlog docs.

## The journey and its stories

${stageSections}

## Foundation — platform work every stage stands on

${stageTable(foundationStories, "_No foundation stories._")}

## End-to-end suites — they span the whole journey

${stageTable(e2eStories, "_No end-to-end suites._")}

## Coverage read-out

| Journey stage | Stories | Done |
| --- | --- | --- |
${journeyStages.map((st) => `| ${st.n} — ${st.name} | ${stories.filter((s) => STAGES[s.id] === st.n).length} | ${doneIn(st.n)} |`).join("\n")}
| Foundation | ${foundationStories.length} | ${doneIn(FOUNDATION)} |
| End-to-end | ${e2eStories.length} | ${doneIn(END_TO_END)} |

**P0 stories not yet Done:** ${notDoneP0.length ? notDoneP0.map(link).join(", ") : "none — every P0 story is verified."}

**External blockers** are listed in [USER_STORY_DEPENDENCIES.md](USER_STORY_DEPENDENCIES.md) and
[docs/mvp-blockers/README.md](mvp-blockers/README.md). The multi-product (BOS) backlog from the God-mode brief is
anchored by [US-083](USER_STORIES.md#us-083) and lives in detail in
[user-stories/MULTI_PRODUCT_BACKLOG.md](user-stories/MULTI_PRODUCT_BACKLOG.md) and
[IMPLEMENTATION_STATUS.md](IMPLEMENTATION_STATUS.md).
`;

writeFileSync(docs("user-stories.json"), JSON.stringify(json, null, 2) + "\n");
writeFileSync(docs("USER_STORIES.md"), storiesMd);
writeFileSync(docs("USER_STORY_DEPENDENCIES.md"), depsMd);
writeFileSync(docs("ACCEPTANCE_CRITERIA.md"), acMd);
writeFileSync(docs("IMPLEMENTATION_ROADMAP.md"), roadmapMd);
writeFileSync(docs("SPRINT_PLAN.md"), sprintMd);
writeFileSync(docs("VISION_STORY_MAP.md"), visionMapMd);
console.log(`Rendered ${stories.length} stories. Critical path (${criticalPath.length}): ${criticalPath.join(" → ")}`);
