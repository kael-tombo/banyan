import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireWorkspaceServer } from "@/lib/workspace";
import { Card, LinkButton, PageHeader, TabBar } from "@/components/ui";
import { eventLinks, isLogFilter, LOG_FILTERS, type LogFilter } from "@/lib/audit-log";
import { formatInZone } from "@/lib/time-zone";

export const metadata: Metadata = { title: "Audit log" };
export const dynamic = "force-dynamic";

const PAGE = 50;
const ACTOR: Record<string, string> = { user: "Person", system: "Banyan", ai: "Agent" };

/** US-065: every approval, publication and credit movement, newest first. */
export default async function AuditLogPage({ searchParams }: { searchParams: Promise<{ show?: string; after?: string }> }) {
  const ctx = await requireWorkspaceServer();
  const sp = await searchParams;
  const show = isLogFilter(sp.show) ? sp.show : null;
  // Only a row of this workspace can be a cursor.
  const cursor = sp.after ? await prisma.activityEvent.findFirst({ where: { id: sp.after, workspaceId: ctx.workspace.id }, select: { id: true } }) : null;
  const rows = await prisma.activityEvent.findMany({
    where: { workspaceId: ctx.workspace.id, ...(show ? { type: { in: [...LOG_FILTERS[show].types] } } : {}) },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: PAGE + 1,
    ...(cursor ? { cursor, skip: 1 } : {}),
  });
  const events = rows.slice(0, PAGE);
  const href = (filter: LogFilter | null, after?: string) => {
    const q = new URLSearchParams({ ...(filter ? { show: filter } : {}), ...(after ? { after } : {}) }).toString();
    return `/app/activity/log${q ? `?${q}` : ""}`;
  };

  return (
    <>
      <PageHeader
        title="Audit log"
        description={`Every approval, publication and credit movement, newest first. Times are in ${ctx.workspace.timeZone}.`}
        actions={<LinkButton href="/app/activity" variant="secondary" size="sm">Agent activity</LinkButton>}
      />
      <TabBar
        tabs={[
          { href: href(null), label: "Everything", current: !show },
          ...(Object.keys(LOG_FILTERS) as LogFilter[]).map((f) => ({ href: href(f), label: LOG_FILTERS[f].label, current: show === f })),
        ]}
      />
      <Card className="mt-4">
        {events.length === 0 ? (
          <p className="text-sm text-charcoal-soft">{cursor ? "Nothing older." : "Nothing recorded here yet."}</p>
        ) : (
          <ul className="divide-y divide-bark/[0.07]">
            {events.map((e) => (
              <li key={e.id} className="flex flex-col gap-1 py-3 first:pt-0 last:pb-0 sm:flex-row sm:gap-5">
                <time dateTime={e.createdAt.toISOString()} className="w-36 shrink-0 text-xs leading-5 text-muted">{formatInZone(e.createdAt, ctx.workspace.timeZone)}</time>
                <div className="min-w-0 flex-1">
                  <p className="break-words text-sm text-charcoal">{e.summary}</p>
                  <p className="mt-0.5 flex flex-wrap gap-x-3 text-xs text-charcoal-soft">
                    <span>{ACTOR[e.actorType] ?? e.actorType}{e.actorSummary ? ` · ${e.actorSummary}` : ""}</span>
                    {eventLinks(e.meta).map((l) => <Link key={l.href} href={l.href} className="text-forest hover:underline">{l.label}</Link>)}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
      {rows.length > PAGE && (
        <div className="mt-4"><LinkButton href={href(show, events[events.length - 1].id)} variant="secondary" size="sm">Older</LinkButton></div>
      )}
    </>
  );
}
