"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Link2 } from "lucide-react";

/**
 * The landing page's "Start my cycle" control: a product URL goes in, and the
 * founder lands on signup and then the cycle intake, with the URL carried
 * through `next` → `/app/cycles/new?url=…`. The intake reads one public page
 * and asks the founder to correct it before anything is stored — the first
 * real step of the cycle.
 */
export function BuildPlanForm() {
  const router = useRouter();
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    const trimmed = url.trim();
    if (!trimmed) {
      router.push("/signup");
      return;
    }
    // Best-effort normalize; the intake form validates and reads the URL.
    const normalized = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    const next = encodeURIComponent(`/app/cycles/new?url=${encodeURIComponent(normalized)}`);
    router.push(`/signup?next=${next}`);
  }

  return (
    <form onSubmit={onSubmit} className="w-full max-w-xl">
      <div
        className="flex flex-col gap-2 rounded-2xl border border-bark/15 bg-white p-2 shadow-[0_10px_30px_-18px_rgba(18,48,40,0.25)] sm:flex-row sm:items-center"
      >
        <label className="flex min-w-0 flex-1 items-center gap-2 px-3 py-2">
          <Link2 size={16} className="shrink-0 text-bark/50" aria-hidden="true" />
          <span className="sr-only">Your product URL</span>
          <input
            type="text"
            inputMode="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://yourproduct.com"
            autoComplete="url"
            spellCheck={false}
            className="w-full bg-transparent text-sm text-charcoal placeholder:text-charcoal-soft/50 focus:outline-none"
          />
        </label>
        <button
          type="submit"
          disabled={busy}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-forest-deep px-5 py-3 text-sm font-semibold text-white transition-all duration-200 hover:bg-forest disabled:opacity-60"
        >
          Start my cycle
          <ArrowRight size={15} aria-hidden="true" />
        </button>
      </div>
      <p className="mt-2.5 text-xs text-charcoal-soft">
        Reads one public page. No publishing connections required to start.
      </p>
    </form>
  );
}
