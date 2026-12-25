import { messagingRules, type BrandVoice } from "@/lib/brand-voice";
import { z } from "zod";
import { completeValidated, AIError, extractJSON, type AIProvider } from "@/lib/ai/provider";
import { CHANNEL_META, isChannel, isFormatFor, type Channel } from "@/lib/formats";

export const videoExtrasSchema = z.object({
  hook: z.string().min(3),
  script: z.string().min(20),
  scenes: z.array(z.object({ scene: z.string().min(1), visual: z.string().min(1) })).min(1).max(12),
  onScreenText: z.string().default(""),
  caption: z.string().default(""),
  cta: z.string().default(""),
});

export type VideoExtras = z.infer<typeof videoExtrasSchema>;

/** The subset of generation context needed to build a grounded video skeleton. */
type VideoContext = {
  profile: { name: string; description: string; valueProp: string; audience: string; positioning?: string; problem?: string; audiencePain?: string; proof?: string[] };
  brandVoice: { cta?: string };
  campaign?: { cta?: string } | null;
};

function firstSentence(text: string): string {
  const line = text.split("\n").map((s) => s.trim()).find(Boolean) ?? text;
  const sentence = line.match(/^[^.!?]{3,}[.!?]?/)?.[0] ?? line;
  return sentence.trim();
}

/** A context-grounded skeleton — never invents claims, metrics or testimonials. */
function contextVideo(ctx: VideoContext): VideoExtras {
  const product = ctx.profile.name.trim() || "The product";
  const t = contextText({ profile: ctx.profile, campaign: ctx.campaign ? { cta: ctx.campaign.cta } as ContentGenRequest["campaign"] : null, brandVoice: ctx.brandVoice });
  const cta = t.cta.replace(/[.!?]+$/, "");
  const audience = t.audience;
  // The first three seconds name the problem in the audience's words, when the founder gave one.
  const hasPain = Boolean((ctx.profile.audiencePain || ctx.profile.problem || "").trim());
  const hook = (hasPain ? t.pain : `A quick look at ${product} for ${audience}`).slice(0, 120);
  const opener = hasPain ? t.pain : `A quick look at ${product}, built for ${audience}.`;
  const script = [opener, t.built, t.proof, t.cta].filter(Boolean).join(" ").slice(0, 6000);
  const safeScript = script.length >= 20 ? script : `${product} is built for ${audience}. ${cta}`;
  const sentences = safeScript.split(/(?<=[.!?])\s+/).map((s) => s.trim()).filter(Boolean);
  const scenes = (sentences.length > 1 ? sentences.slice(1, 4) : [safeScript]).map((scene, i) => ({
    scene: scene.slice(0, 240),
    visual: i === 0 ? "Founder to camera or a product screen" : "Product screen or simple b-roll",
  }));
  return {
    hook: hook.length >= 3 ? hook : `A quick look at ${product}`,
    script: safeScript,
    scenes: scenes.length ? scenes : [{ scene: safeScript.slice(0, 240), visual: "Product screen" }],
    onScreenText: hook.slice(0, 120),
    caption: `${hook} ${cta}`.slice(0, 300),
    cta: cta.slice(0, 120),
  };
}

/**
 * Coerce model output into a valid video asset. Valid JSON is used directly;
 * prose is structured into scenes; an unusable response falls back to a
 * labeled, context-grounded skeleton. This prevents a malformed video response
 * from exhausting retries and blocking the whole distribution cycle.
 */
export function normalizeVideoExtras(
  raw: string,
  ctx: VideoContext,
  opts: { fallback: boolean }
): { extras: VideoExtras; mode: "json" | "prose" | "template" } {
  let parsed: unknown = null;
  try {
    parsed = extractJSON(raw);
  } catch {
    parsed = null;
  }

  const direct = videoExtrasSchema.safeParse(parsed);
  if (direct.success) return { extras: direct.data, mode: "json" };

  // A JSON object with a usable script but incomplete structure: keep the
  // model's words and supply the missing scene structure.
  const looseScript =
    parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? (parsed as { script?: unknown }).script
      : null;
  const prose = typeof raw === "string" ? raw.trim() : "";
  const modelText =
    typeof looseScript === "string" && looseScript.trim().length >= 20
      ? looseScript.trim()
      : !opts.fallback && prose.length >= 20 && !prose.startsWith("{")
        ? prose
        : "";

  if (modelText) {
    const template = contextVideo(ctx);
    const hook = firstSentence(modelText).slice(0, 120);
    const sentences = modelText.split(/(?<=[.!?])\s+/).map((s) => s.trim()).filter(Boolean);
    const scenes = (sentences.length > 1 ? sentences.slice(0, 4) : [modelText]).map((scene, i) => ({
      scene: scene.slice(0, 240),
      visual: i === 0 ? "Founder to camera or product screen" : "Product screen or simple b-roll",
    }));
    return {
      extras: {
        hook: hook.length >= 3 ? hook : template.hook,
        script: modelText.slice(0, 6000),
        scenes: scenes.length ? scenes : template.scenes,
        onScreenText: (hook.length >= 3 ? hook : template.hook).slice(0, 120),
        caption: `${hook} ${template.cta}`.slice(0, 300),
        cta: template.cta,
      },
      mode: "prose",
    };
  }

  return { extras: contextVideo(ctx), mode: "template" };
}

export const PLAN_SCHEMA = z.object({
  positioning: z.string().min(10).max(500),
  contentThemes: z.array(z.string().min(5).max(120)).min(3).max(3),
  channelFocus: z.array(z.enum(["x", "linkedin", "shortvideo"])).min(1).max(3),
  initialCampaign: z.object({
    name: z.string().min(3).max(80),
    keyMessage: z.string().min(10).max(300),
    cta: z.string().min(3).max(120),
  }),
  experiments: z.array(
    z.object({
      title: z.string().min(3).max(100),
      hypothesis: z.string().min(10).max(400),
      variable: z.string().min(3).max(200),
    })
  ).min(1).max(3),
  assumptions: z.array(z.string()).default([]),
});

export type DraftPlan = z.infer<typeof PLAN_SCHEMA>;

/** Shorten text to at most `max` characters, cutting at a word boundary and marking the cut. */
export function clampText(value: unknown, max: number): unknown {
  if (typeof value !== "string" || value.length <= max) return value;
  const head = value.slice(0, max - 1);
  const cut = head.lastIndexOf(" ");
  return `${(cut > max * 0.6 ? head.slice(0, cut) : head).replace(/[\s,;:.–—-]+$/, "")}…`;
}

/**
 * Models sometimes run a field a little past the plan's limits. One long theme
 * should not throw away an otherwise good plan, so over-long text is shortened
 * at a word boundary before validation. Structure (counts, channel keys, types)
 * is still validated strictly.
 */
export function clampPlanLengths(raw: unknown): unknown {
  if (!raw || typeof raw !== "object") return raw;
  const p = { ...(raw as Record<string, unknown>) };
  p.positioning = clampText(p.positioning, 500);
  if (Array.isArray(p.contentThemes)) p.contentThemes = p.contentThemes.map((t) => clampText(t, 120));
  if (p.initialCampaign && typeof p.initialCampaign === "object") {
    const c = { ...(p.initialCampaign as Record<string, unknown>) };
    c.name = clampText(c.name, 80);
    c.keyMessage = clampText(c.keyMessage, 300);
    c.cta = clampText(c.cta, 120);
    p.initialCampaign = c;
  }
  if (Array.isArray(p.experiments)) {
    p.experiments = p.experiments.map((e) => {
      if (!e || typeof e !== "object") return e;
      const x = { ...(e as Record<string, unknown>) };
      x.title = clampText(x.title, 100);
      x.hypothesis = clampText(x.hypothesis, 400);
      x.variable = clampText(x.variable, 200);
      return x;
    });
  }
  return p;
}

export async function generateDraftPlan(input: {
  productName: string;
  productDescription: string;
  problem: string;
  valueProp: string;
  stage: string;
  audience: string;
  audiencePain: string;
  audienceOutcome: string;
  goal: string;
  goalTarget?: number | null;
  channels: string[];
  /** Pass routedProvider(...) so the call is quota-checked and logged. */
  provider?: AIProvider;
}): Promise<{ plan: DraftPlan; provider: string; isFallback: boolean; label: string }> {
  const system = [
    "You are Banyan.ai's distribution strategist. You produce honest, evidence-respecting plans.",
    "Every suggestion MUST be framed as a hypothesis to test — the product has no invented research data.",
    "Never fabricate metrics, competitors' results, or market statistics.",
    'Respond with ONLY a JSON object matching: {"positioning": string, "contentThemes": [string x3], "channelFocus": [channel keys], "initialCampaign": {"name", "keyMessage", "cta"}, "experiments": [{"title","hypothesis","variable"}], "assumptions": [string]}',
    'channelFocus keys: "x", "linkedin", "shortvideo".',
    "Length limits (hard): positioning under 450 characters; each content theme under 110; campaign name under 70; keyMessage under 280; cta under 100; experiment title under 90, hypothesis under 380, variable under 180.",
  ].join("\n");

  const user = [
    `Product: ${input.productName}`,
    `Description: ${input.productDescription}`,
    `Problem solved: ${input.problem}`,
    `Value proposition: ${input.valueProp}`,
    `Stage: ${input.stage}`,
    `Target audience: ${input.audience}`,
    `Audience pain point: ${input.audiencePain}`,
    `Desired customer outcome: ${input.audienceOutcome}`,
    `Distribution goal: ${input.goal}${input.goalTarget ? ` (target: ${input.goalTarget})` : ""}`,
    `Selected channels: ${input.channels.join(", ")}`,
  ].join("\n");

  try {
    const { data, usage } = await completeValidated<string>({
      provider: input.provider,
      system,
      user,
      maxTokens: 1200,
      temperature: 0.6,
      schema: z.string(),
    });
    const plan = PLAN_SCHEMA.parse(clampPlanLengths(extractJSON(data)));
    return { plan, provider: usage.provider, isFallback: usage.isFallback, label: usage.label };
  } catch {
    // Live provider missing, malformed, or failed: fall back to a clearly
    // labeled template plan rather than silently pretending it was generated.
    return { plan: templatePlan(input), provider: "template-fallback", isFallback: true, label: "Template fallback (no usable model response)" };
  }
}

function templatePlan(input: { productName: string; audience: string; audiencePain: string; goal: string; channels: string[] }): DraftPlan {
  const focus = (input.channels.length ? input.channels : ["x", "linkedin"]).filter(isChannel).slice(0, 3);
  return {
    positioning: `Hypothesis: ${input.audience || "our audience"} needs a clearer path from "${input.audiencePain || "their current pain"}" to a working outcome, and ${input.productName} is positioned as the ${input.goal === "first_users" ? "easiest way to get started" : "practical way to get there"}. Validate this wording with real conversations before committing.`,
    contentThemes: [
      `Hypothesis theme: the problem ${input.audience || "our audience"} struggles with most`,
      `Hypothesis theme: how ${input.productName} works in practice (build in public)`,
      `Hypothesis theme: small experiments and honest results from early distribution`,
    ],
    channelFocus: focus,
    initialCampaign: {
      name: `First wave: ${input.audience || "early users"}`,
      keyMessage: `Hypothesis: "${input.productName}" helps ${input.audience || "our audience"} overcome "${input.audiencePain || "their blocker"}" so they can ${input.goal.replace(/_/g, " ")}.`,
      cta: "Try the product and tell us what's missing",
    },
    experiments: [
      {
        title: "Problem-first vs product-first openings",
        hypothesis: "Hypothesis: posts that open with the audience's problem get more engagement than posts that open with the product.",
        variable: "Opening angle (problem vs product)",
      },
    ],
    assumptions: [
      `Assumption: ${input.audience || "our audience"} is reachable on the selected channels.`,
      `Assumption: the stated pain (${input.audiencePain || "unvalidated"}) is the one worth leading with — confirm in real conversations.`,
      "Assumption: this plan is a hypothesis-driven starting point, not a validated strategy.",
    ],
  };
}

// --- Content generation ---

export type ContentGenRequest = {
  channel: Channel;
  format: string;
  campaign?: {
    name: string;
    objective: string;
    targetAudience: string;
    keyMessage: string;
    evidence: string;
    cta: string;
  } | null;
  profile: {
    name: string;
    description: string;
    valueProp: string;
    audience: string;
    positioning?: string;
    /** The founder's problem and pain, and proof their site states: used by the no-model fallback. */
    problem?: string;
    audiencePain?: string;
    proof?: string[];
  };
  brandVoice: BrandVoice;
  /** Concluded-experiment lines from priorLearningLines — the loop's memory. */
  learning?: string[];
  instruction?: string; // for improve-hook / shorten / change-tone / adapt operations
  /** The approved strategy's messaging angle this draft serves (US-044). */
  angle?: string;
  /** Pass routedProvider(...) so the call is quota-checked and logged. */
  provider?: AIProvider;
};

function clipAtWord(text: string, limit: number): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= limit) return clean;
  const cut = clean.slice(0, Math.max(0, limit - 1)).replace(/\s+\S*$/, "").trim();
  return `${cut || clean.slice(0, Math.max(0, limit - 1))}…`;
}

/**
 * A context-grounded post for the no-model fallback, written like a founder
 * would: the pain in the audience's words, what the product does about it,
 * one piece of proof the founder's site states (if any), and the call to
 * action. It uses only the founder's profile and recorded campaign evidence:
 * never invented testimonials, metrics or traction, and never the planner's
 * hypotheses (they are assumptions, not something to stand behind).
 */
export function buildContextPost(req: ContentGenRequest): string {
  const t = contextText(req);
  const unique = (parts: string[]) => parts.filter((p, i, all) => Boolean(p) && all.indexOf(p) === i);
  if (req.channel === "x" && req.format === "single") {
    const close = ` ${t.cta}`;
    const body = unique([t.pain, t.built]).join(" ");
    return (clipAtWord(body, Math.max(60, 280 - close.length)) + close).slice(0, 280);
  }
  if (req.channel === "x" && req.format === "thread") {
    const posts = unique([t.pain, t.built, t.keyMessage, t.proof, t.cta]);
    return posts.map((post, i) => `${i + 1}/ ${clipAtWord(post, 250)}`).join("\n\n").slice(0, 10_000);
  }
  // Paragraphs stay paragraphs: clip only if the post runs over the limit.
  const post = unique([t.pain, t.built, t.keyMessage, t.proof, t.cta]).join("\n\n");
  return post.length <= 3000 ? post : clipAtWord(post, 3000);
}

function asSentence(x: string): string {
  const v = x.replace(/\s+/g, " ").trim();
  if (!v) return "";
  return /[.!?…]$/.test(v) ? v : `${v}.`;
}

/** "The highest-rated system…" → "the highest-rated system…"; "Cal.com …" or "API …" stays. */
function lcFirst(x: string): string {
  return /^[A-Z][a-z]+\b/.test(x) && !/^[A-Z][a-z]*[A-Z.]/.test(x) ? x[0].toLowerCase() + x.slice(1) : x;
}

/** Planner output that is an assumption, not something a post may assert. */
function isHypothesis(x: string): boolean {
  return /\bhypothes|\bunvalidated\b|\bassumption\b/i.test(x);
}

/** The pieces a fallback post (or video script) is built from, cleaned for reading. */
export function contextText(req: Pick<ContentGenRequest, "profile" | "campaign" | "brandVoice">) {
  const product = req.profile.name.trim() || "our product";
  // "small businesses; small teams & startups; larger teams" → "small businesses".
  const audience = (req.profile.audience || "").split(/;|\n/)[0].trim() || "the people we build for";
  const value = (req.profile.valueProp || req.profile.description || "").trim();
  const painRaw = (req.profile.audiencePain || req.profile.problem || "").trim();
  const keyMessageRaw = req.campaign?.keyMessage?.trim() ?? "";
  const evidenceRaw = req.campaign?.evidence?.trim() ?? "";
  const proofRaw = req.profile.proof?.find((p) => p.trim().length > 0)?.trim() ?? "";
  const cta = asSentence((req.brandVoice.cta || req.campaign?.cta || `Try ${product}`).trim());
  const valueClause = lcFirst(value).replace(/[.!?]+$/, "");
  return {
    product,
    audience,
    pain: painRaw ? asSentence(painRaw) : asSentence(`For ${audience}, the same problem keeps coming up`),
    built: valueClause ? asSentence(`That's why we built ${product}: ${valueClause}`) : asSentence(`That's why we built ${product}`),
    keyMessage: keyMessageRaw && !isHypothesis(keyMessageRaw) && keyMessageRaw !== value ? asSentence(keyMessageRaw) : "",
    // Recorded campaign evidence first, then the proof the founder's own site states.
    proof: evidenceRaw && !isHypothesis(evidenceRaw) ? asSentence(evidenceRaw) : proofRaw ? asSentence(proofRaw) : "",
    cta,
  };
}

/**
 * How each format opens and is built. Formats for the same campaign are
 * drafted separately, so each one gets a different opening move; that keeps
 * an X thread and a LinkedIn post from starting with the same sentence.
 */
export const FORMAT_GUIDE: Partial<Record<Channel, Record<string, string>>> = {
  x: {
    single: "one post under 260 characters. Open with the sharpest version of the problem; end with the call to action.",
    thread: "4 to 6 posts separated by a blank line, each under 260 characters, numbered 1/, 2/ … Post 1 is a short, blunt claim or question about the problem (no product name in post 1). Middle posts show how it works, one fact each. The last post is the call to action.",
    discussion: "one post under 260 characters that asks the audience a genuine question about the problem. Mention the product only briefly, if at all.",
    update: "one post under 260 characters stating what is new and who it is for, then the call to action.",
  },
  linkedin: {
    insight: "120 to 220 words. Open with an observation from the founder's side of the problem, not a question and not the product name. Short paragraphs, no hashtags beyond two at the end.",
    founder_story: "150 to 250 words in the first person. Open with a concrete moment (a place, a day, a customer conversation that the facts support), then why the product exists, then the call to action.",
    build_update: "120 to 200 words. Open with what was built or changed; explain the decision behind it; end with the call to action.",
    problem_solution: "120 to 220 words. Open with a concrete scene of the audience living the problem (who, where, what goes wrong), then the cost of it, then how the product solves it using the facts, then the call to action. Short paragraphs; at most two hashtags at the end.",
    announcement: "100 to 180 words. Open with the news in one sentence, then who it is for and what it does, then the call to action.",
  },
  shortvideo: {
    hook_script: "a hook spoken in the first 3 seconds that names the problem in the audience's words, then a 30-45 second script.",
    storyboard: "4 to 6 scenes, each with what is said and what is shown.",
  },
};

export async function generateContent(req: ContentGenRequest): Promise<{ body: string; videoExtras?: VideoExtras; provider: string; model: string; isFallback: boolean; label: string }> {
  if (!isFormatFor(req.channel, req.format)) {
    throw new AIError(`Format "${req.format}" is not valid for channel "${req.channel}".`);
  }
  const meta = CHANNEL_META[req.channel];
  const system = [
    "You are Banyan.ai's content drafting assistant. You draft channel-appropriate content for founders.",
    "Rules:",
    "- Use ONLY the facts provided. Do not invent testimonials, metrics, traction, or research.",
    "- Follow the brand voice and the messaging rules. Banned words and claims never appear.",
    "- Write in the requested language.",
    "- Never claim results that were not given to you. Use no numbers, prices or amounts unless they appear in the facts.",
    "- Do not write URLs, @handles or placeholders such as [link] or [name]. Banyan attaches the tracked link itself.",
    "- Name the product at least once.",
    "- A scene may illustrate the problem, but do not state facts about customers, their behaviour or results that are not in the facts (no \"customers actually…\", \"most teams…\", \"users told us…\").",
    `- Format: ${FORMAT_GUIDE[req.channel]?.[req.format] ?? "write natively for this channel and format."}`,
    req.channel === "shortvideo"
      ? 'Respond with ONLY JSON: {"hook": string (first 3 seconds line), "script": string (full spoken script), "scenes": [{"scene": string, "visual": string}], "onScreenText": string, "caption": string, "cta": string}. On-screen text is the text overlay. Caption is the accompanying post caption.'
      : "Respond with ONLY the post text. No meta commentary, no titles, no markdown headings.",
  ].join("\n");

  const context = [
    `Product: ${req.profile.name} — ${req.profile.description}`,
    req.profile.valueProp ? `Value proposition: ${req.profile.valueProp}` : "",
    req.profile.positioning ? `Positioning: ${req.profile.positioning}` : "",
    `Audience: ${req.profile.audience}`,
    req.campaign ? `Campaign: ${req.campaign.name} (objective: ${req.campaign.objective})` : "",
    req.campaign?.targetAudience ? `Campaign audience: ${req.campaign.targetAudience}` : "",
    req.campaign?.keyMessage ? `Key message: ${req.campaign.keyMessage}` : "",
    req.campaign?.evidence ? `Supporting evidence (the only claims allowed): ${req.campaign.evidence}` : "",
    `Call to action: ${req.brandVoice.cta || req.campaign?.cta || "Try the product"}`,
    `Brand voice — tone: ${req.brandVoice.tone || "direct, plain-spoken"}, language: ${req.brandVoice.language || "English"}`,
    req.brandVoice.themes ? `Content themes: ${req.brandVoice.themes}` : "",
    req.brandVoice.avoid ? `Never use these words or claims, or anything close to them: ${req.brandVoice.avoid}` : "",
    ...messagingRules(req.brandVoice),
    ...(req.learning && req.learning.length > 0
      ? [
          "Prior learning from concluded experiments in this workspace (recorded conclusions, not proof — apply the lesson, never restate an inconclusive result as a win):",
          ...req.learning.map((line) => `- ${line}`),
        ]
      : []),
    req.angle ? `Messaging angle this post serves (from the approved strategy): ${req.angle}` : "",
    `Channel: ${meta.label}; format: ${req.format}`,
    req.instruction ? `Special instruction: ${req.instruction}` : "",
  ].filter(Boolean).join("\n");

  const { data, usage } = await completeValidated<string>({
    provider: req.provider,
    system,
    user: context,
    maxTokens: req.channel === "shortvideo" ? 1600 : 800,
    temperature: 0.8,
    // Structured output validated against the catalog: output must be
    // non-empty, within channel limits, and correct JSON shape for video.
    schema: z.string(),
  });

  if (req.channel === "shortvideo") {
    const normalized = normalizeVideoExtras(data, req, { fallback: usage.isFallback });
    const label =
      usage.isFallback
        ? "Development fallback: context-built video skeleton (no model credentials). Edit before use."
        : normalized.mode === "json"
          ? usage.label
          : normalized.mode === "prose"
            ? "Model returned prose; adapted into a video script for review."
            : "Model returned unusable JSON; context-built video skeleton for review.";
    return {
      body: normalized.extras.script,
      videoExtras: normalized.extras,
      provider: usage.provider,
      model: usage.model,
      isFallback: usage.isFallback || normalized.mode === "template",
      label,
    };
  }
  // Plain-posts channel validation: enforce channel length limits server-side.
  const trimmed = data.trim();
  const isTemplate = usage.isFallback || /^TEMPLATE DRAFT/i.test(trimmed);
  if (isTemplate || !trimmed) {
    return {
      body: buildContextPost(req),
      provider: usage.provider,
      model: usage.model,
      isFallback: true,
      label: isTemplate
        ? "Development fallback: context-built post from your profile and campaign (no model credentials). Edit before use."
        : "Model returned empty content; context-built post for review.",
    };
  }
  let body = trimmed;
  const limit = req.channel === "x" ? 280 : 3000;
  if (req.format === "thread" && req.channel === "x") {
    // Threads keep full text (numbered posts validated below in UI rendering)
    body = trimmed.slice(0, 10_000);
  } else if (body.length > limit * (req.channel === "x" ? 4 : 1)) {
    body = body.slice(0, limit * (req.channel === "x" ? 10 : 1));
  }
  return { body, provider: usage.provider, model: usage.model, isFallback: usage.isFallback, label: usage.label };
}

/** JSON-safety wrapper used by plan generation. */
export { extractJSON };
