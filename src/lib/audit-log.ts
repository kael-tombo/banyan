/** The audit log's filters and links (US-065). Pure, so the page only queries and renders. */

export const LOG_FILTERS = {
  publishing: {
    label: "Publishing",
    types: ["publication_attempt", "publication_retry_scheduled", "publication_success", "publication_failed", "publication_blocked", "publication_cancelled"],
  },
  approvals: { label: "Approvals", types: ["approval", "rejection", "strategy", "autonomy", "autonomy_spotcheck", "autonomy_policy"] },
  credits: { label: "Credits", types: ["credit"] },
} as const;

export type LogFilter = keyof typeof LOG_FILTERS;
export const isLogFilter = (v: string | undefined): v is LogFilter => !!v && Object.hasOwn(LOG_FILTERS, v);

/** What an event is about, as links. */
export function eventLinks(meta: string): { href: string; label: string }[] {
  let m: Record<string, unknown>;
  try {
    const parsed: unknown = JSON.parse(meta);
    if (!parsed || typeof parsed !== "object") return [];
    m = parsed as Record<string, unknown>;
  } catch {
    return [];
  }
  const id = (k: string) => {
    const v = m[k];
    return typeof v === "string" && /^[\w-]+$/.test(v) ? v : null;
  };
  const [post, campaign, goal, entry] = ["contentItemId", "campaignId", "goalId", "creditEntryId"].map(id);
  const links: { href: string; label: string }[] = [];
  if (post) links.push({ href: `/app/content/${post}`, label: "Post" });
  if (campaign) links.push({ href: `/app/campaigns/${campaign}`, label: "Campaign" });
  if (goal) links.push({ href: `/app/goals/${goal}`, label: "Goal" });
  if (entry) links.push({ href: `/app/credits?entry=${entry}#entry-${entry}`, label: "Ledger entry" });
  return links;
}
