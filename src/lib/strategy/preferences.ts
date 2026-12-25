import { z } from "zod";
import { CHANNELS, CHANNEL_FORMATS, CHANNEL_META, type Channel } from "@/lib/formats";

/**
 * Distribution preferences — US-039. Pure and unit-tested.
 *
 * What the founder decides about distribution before a strategy exists. The
 * objective and the platforms live on the profile (`goal`, `channels`); this
 * holds the rest. Everything is optional: what is not chosen, Banyan proposes.
 * Changing them does not touch the approved profile or an existing strategy;
 * the next strategy follows them.
 */

export const GOAL_OPTIONS = [
  ["first_users", "Find first users"],
  ["launch", "Launch a product"],
  ["audience", "Grow an audience"],
  ["leads", "Generate qualified leads"],
  ["activation", "Improve activation"],
  ["conversions", "Increase conversions"],
  ["feedback", "Get feedback"],
] as const;
export const GOAL_KEYS = GOAL_OPTIONS.map(([key]) => key) as [(typeof GOAL_OPTIONS)[number][0], ...(typeof GOAL_OPTIONS)[number][0][]];

/** The range a strategy may propose, so a preference can always be honoured. */
export const MAX_POSTS_PER_WEEK = 7;
/** A strategy lists at most this many formats per channel. */
export const MAX_FORMATS = 4;

export type DistributionPreferences = {
  postsPerWeek: Partial<Record<Channel, number>>;
  /** Format keys; a channel with none chosen is left to Banyan. */
  formats: string[];
  /** One of the profile's audiences, or "" for all of them. */
  audienceFocus: string;
};

export const NO_PREFERENCES: DistributionPreferences = { postsPerWeek: {}, formats: [], audienceFocus: "" };

const ALL_FORMATS = CHANNELS.flatMap((c) => CHANNEL_FORMATS[c].map((f) => f.key));
const perWeek = z
  .number()
  .int("Posts per week must be a whole number.")
  .min(1, `Choose between 1 and ${MAX_POSTS_PER_WEEK} posts per week.`)
  .max(MAX_POSTS_PER_WEEK, `Choose between 1 and ${MAX_POSTS_PER_WEEK} posts per week.`);

/** What the API accepts. Fields left out keep their value. */
export const preferencesInput = z.object({
  goal: z.enum(GOAL_KEYS).optional(),
  channels: z.array(z.enum(CHANNELS)).min(1, "Choose at least one platform.").max(CHANNELS.length).optional(),
  postsPerWeek: z.object({ x: perWeek, linkedin: perWeek, shortvideo: perWeek }).partial().strict().optional(),
  formats: z.array(z.string().refine((f) => ALL_FORMATS.includes(f), "Unknown format.")).max(ALL_FORMATS.length).optional(),
  audienceFocus: z.string().trim().max(300).optional(),
});

/** The profile keeps several audiences in one field, separated by semicolons. */
export function audiencesOf(audience: string | null | undefined): string[] {
  return [...new Set((audience ?? "").split(";").map((a) => a.trim()).filter(Boolean))];
}

/** Read stored preferences, dropping whatever no longer applies to the profile. */
export function readPreferences(raw: string | null | undefined, profile: { channels: Channel[]; audience?: string | null }): DistributionPreferences {
  let stored: Partial<Record<keyof DistributionPreferences, unknown>> = {};
  try {
    const v: unknown = JSON.parse(raw || "{}");
    if (v && typeof v === "object") stored = v;
  } catch {
    // unreadable: as if nothing had been chosen
  }
  const perChannel = (stored.postsPerWeek ?? {}) as Record<string, unknown>;
  const postsPerWeek: DistributionPreferences["postsPerWeek"] = {};
  for (const c of profile.channels) {
    const n = perWeek.safeParse(perChannel[c]);
    if (n.success) postsPerWeek[c] = n.data;
  }
  const possible = profile.channels.flatMap((c) => CHANNEL_FORMATS[c].map((f) => f.key));
  const chosen = Array.isArray(stored.formats) ? stored.formats : [];
  const focus = typeof stored.audienceFocus === "string" ? stored.audienceFocus : "";
  return {
    postsPerWeek,
    formats: possible.filter((f) => chosen.includes(f)),
    audienceFocus: audiencesOf(profile.audience).includes(focus) ? focus : "",
  };
}

/** The formats chosen for one channel; empty means Banyan chooses. */
export function formatsFor(p: DistributionPreferences, channel: Channel): string[] {
  return CHANNEL_FORMATS[channel].map((f) => f.key).filter((f) => p.formats.includes(f));
}

/** The choices as sentences for the strategist. The audience is quoted separately: it can come from a website. */
export function preferenceLines(p: DistributionPreferences, channels: Channel[]): string[] {
  return channels.flatMap((c) => {
    const n = p.postsPerWeek[c];
    const formats = formatsFor(p, c);
    return [
      ...(n ? [`- ${c} (${CHANNEL_META[c].label}): include it, at exactly ${n} post${n === 1 ? "" : "s"} per week`] : []),
      ...(formats.length ? [`- ${c} formats: only ${formats.join(", ")}`] : []),
    ];
  });
}
