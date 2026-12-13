"use client";

import Link from "next/link";
import { Bell } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import type { NotificationView } from "@/lib/notifications/compose";

const POLL_MS = 60_000;
const DOT: Record<NotificationView["tone"], string> = { decision: "bg-fig", problem: "bg-clay", news: "bg-forest" };
const unreadIds = (items: NotificationView[]) => new Set(items.filter((i) => i.unread).map((i) => `${i.key}@${i.at}`));

/** US-072: the bell in the top bar, its list, and a polite announcement when something new arrives. */
export function NotificationBell({ initial }: { initial: NotificationView[] }) {
  const pathname = usePathname();
  const [items, setItems] = useState(initial);
  const [open, setOpen] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const [failed, setFailed] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const known = useRef(unreadIds(initial));
  const unread = items.filter((i) => i.unread);

  const receive = useCallback((next: NotificationView[]) => {
    const fresh = next.filter((i) => i.unread && !known.current.has(`${i.key}@${i.at}`));
    known.current = unreadIds(next);
    if (fresh.length) setAnnouncement(fresh.length === 1 ? `New notification: ${fresh[0].title}` : `${fresh.length} new notifications`);
    setItems(next);
    setFailed(false);
  }, []);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/notifications", { cache: "no-store" });
      if (res.ok) receive((await res.json()).notifications);
    } catch {
      /* offline: the next poll tries again */
    }
  }, [receive]);

  // After moving to another page (what was done there may have resolved something); the first page came with its list.
  const lastPath = useRef(pathname);
  useEffect(() => {
    if (lastPath.current === pathname) return;
    lastPath.current = pathname;
    void refresh();
  }, [pathname, refresh]);

  useEffect(() => {
    const tick = () => { if (document.visibilityState === "visible") void refresh(); };
    const timer = setInterval(tick, POLL_MS);
    document.addEventListener("visibilitychange", tick);
    return () => { clearInterval(timer); document.removeEventListener("visibilitychange", tick); };
  }, [refresh]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); button.current?.focus(); } };
    const onPointer = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => { document.removeEventListener("keydown", onKey); document.removeEventListener("pointerdown", onPointer); };
  }, [open]);

  async function markRead(body: { all: true } | { keys: string[] }) {
    try {
      // keepalive: the request outlives the page when a link is followed.
      const res = await fetch("/api/notifications", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body), keepalive: true });
      if (!res.ok) throw new Error();
      receive((await res.json()).notifications);
    } catch {
      setFailed(true);
    }
  }

  return (
    <div ref={root} className="sm:relative">
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls={open ? "notifications" : undefined}
        aria-label={unread.length ? `Notifications, ${unread.length} unread` : "Notifications"}
        onClick={() => { if (!open) void refresh(); setOpen(!open); }}
        className="relative flex h-9 w-9 items-center justify-center rounded-lg text-charcoal-soft transition-colors hover:bg-bark/[0.06] hover:text-charcoal sm:h-8 sm:w-8"
      >
        <Bell size={16} aria-hidden="true" />
        {unread.length > 0 && (
          <span aria-hidden="true" className="num absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-forest-deep px-1 text-[10px] font-medium leading-none text-white">
            {unread.length > 9 ? "9+" : unread.length}
          </span>
        )}
      </button>
      <p role="status" aria-live="polite" className="sr-only">{announcement}</p>

      {open && (
        <section
          id="notifications"
          aria-label="Notifications"
          className="card-shadow absolute inset-x-3 top-full z-40 mt-2 rounded-xl border border-bark/12 bg-white sm:inset-x-auto sm:right-0 sm:w-96"
        >
          <div className="flex items-center justify-between gap-3 border-b border-bark/10 px-4 py-3">
            <h2 className="text-sm font-medium text-charcoal">Notifications</h2>
            {unread.length > 0 && (
              <button type="button" onClick={() => markRead({ all: true })} className="text-[13px] text-forest hover:text-forest-deep">Mark all read</button>
            )}
          </div>
          {failed && <p role="alert" className="px-4 pt-3 text-[13px] text-clay">Could not save that. Try again.</p>}
          {items.length === 0 ? (
            <p className="px-4 py-6 text-sm text-charcoal-soft">Nothing waits on you, and nothing has gone wrong.</p>
          ) : (
            <ul className="max-h-[min(60vh,26rem)] divide-y divide-bark/[0.07] overflow-y-auto">
              {items.map((i) => (
                <li key={i.key}>
                  <Link
                    href={i.href}
                    onClick={() => { setOpen(false); if (i.unread) void markRead({ keys: [i.key] }); }}
                    className="flex gap-3 px-4 py-3 hover:bg-bark/[0.04]"
                  >
                    <span aria-hidden="true" className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${i.unread ? DOT[i.tone] : "bg-bark/15"}`} />
                    <span className="min-w-0">
                      <span className={`block text-sm text-charcoal ${i.unread ? "font-medium" : ""}`}>{i.title}{i.unread && <span className="sr-only"> (unread)</span>}</span>
                      <span className="mt-0.5 line-clamp-2 text-[13px] leading-5 text-charcoal-soft">{i.detail}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}
