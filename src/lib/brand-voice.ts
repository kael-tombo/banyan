import { z } from "zod";

/**
 * The brand voice — US-026. One schema and one reading of it, for every
 * place that saves it and every writer that follows it. Pure and unit-tested.
 *
 * `avoid` is enforced: each term in it is banned, and a draft that contains
 * one is flagged before review (bannedTerms in src/lib/content/checks.ts).
 * The rest guides the writer.
 */

export const MAX_TONES = 3;

/** The tone field holds up to three, separated by commas. */
export const tonesOf = (tone: string): string[] => tone.split(/[,;]+/).map((t) => t.trim()).filter(Boolean);

const optional = (max: number) => z.string().trim().max(max).optional();

export const brandVoiceSchema = z.object({
  tone: z.string().trim().min(3).max(200).refine((t) => tonesOf(t).length <= MAX_TONES, `Choose at most ${MAX_TONES} tones.`),
  language: z.string().trim().min(2).max(60),
  themes: optional(500),
  avoid: optional(500),
  dos: optional(800),
  donts: optional(800),
  guidelines: optional(2000),
  cta: optional(200),
  approvalPreference: z.enum(["manual_everything", "manual_external_only"]).default("manual_everything"),
});

export type BrandVoice = Partial<z.infer<typeof brandVoiceSchema>>;

/** Read the stored JSON; anything that is not text is ignored. */
export function readBrandVoice(raw: string | null | undefined): BrandVoice {
  try {
    const v: unknown = JSON.parse(raw || "{}");
    if (!v || typeof v !== "object" || Array.isArray(v)) return {};
    return Object.fromEntries(Object.entries(v).filter(([, x]) => typeof x === "string")) as BrandVoice;
  } catch {
    return {};
  }
}

const items = (text: string | undefined) => (text ?? "").split("\n").map((l) => l.replace(/^\s*[-*•]\s*/, "").trim()).filter(Boolean);

/** The founder's messaging rules, as lines for a writer's prompt. */
export function messagingRules(v: BrandVoice): string[] {
  const dos = items(v.dos);
  const donts = items(v.donts);
  return [
    ...(dos.length ? [`Messaging, always: ${dos.join("; ")}`] : []),
    ...(donts.length ? [`Messaging, never: ${donts.join("; ")}`] : []),
    ...(v.guidelines?.trim() ? [`Brand guidelines: ${v.guidelines.trim().replace(/\s+/g, " ")}`] : []),
  ];
}
