"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button, Card, ErrorNote, Field, Select } from "@/components/ui";
import { CHANNELS, CHANNEL_FORMATS, CHANNEL_META, type Channel } from "@/lib/formats";
import { MAX_POSTS_PER_WEEK, type DistributionPreferences } from "@/lib/strategy/preferences";

/** Save distribution preferences (US-039). Fields left out keep their value. */
export async function savePreferences(data: { channels?: string[] } & Partial<{ postsPerWeek: Record<string, number>; formats: string[]; audienceFocus: string }>) {
  const res = await fetch("/api/onboarding", {
    method: "PUT",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ stage: "preferences", data }),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || "Could not save your preferences.");
  }
}

export function CadenceSelect({ channel, value, onChange }: { channel: string; value?: number; onChange: (n: number | undefined) => void }) {
  const label = CHANNEL_META[channel as Channel]?.label ?? channel;
  return (
    <div className="w-full sm:w-64">
    <Select
      aria-label={`${label}: posts per week`}
      value={value ?? ""}
      onChange={(e) => onChange(e.target.value ? Number(e.target.value) : undefined)}
    >
      <option value="">Let Banyan choose how often</option>
      {Array.from({ length: MAX_POSTS_PER_WEEK }, (_, i) => i + 1).map((n) => (
        <option key={n} value={n}>{n} post{n === 1 ? "" : "s"} per week</option>
      ))}
    </Select>
    </div>
  );
}

/** Platforms, cadence, formats and audience focus. The objective is the goal in the profile form above it. */
export function DistributionPreferencesForm({ channels, preferences, audiences }: { channels: Channel[]; preferences: DistributionPreferences; audiences: string[] }) {
  const router = useRouter();
  const [selected, setSelected] = useState<Channel[]>(channels);
  const [perWeek, setPerWeek] = useState(preferences.postsPerWeek);
  const [formats, setFormats] = useState(preferences.formats);
  const [focus, setFocus] = useState(preferences.audienceFocus);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const toggle = <T,>(list: T[], item: T) => (list.includes(item) ? list.filter((x) => x !== item) : [...list, item]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setSaved(false);
    try {
      await savePreferences({
        channels: selected,
        postsPerWeek: Object.fromEntries(selected.flatMap((c) => (perWeek[c] ? [[c, perWeek[c]]] : []))),
        formats,
        audienceFocus: audiences.includes(focus) ? focus : "",
      });
      setSaved(true);
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} onChange={() => setSaved(false)}>
      <Card>
        <h2 className="font-medium text-charcoal">Distribution preferences</h2>
        <p className="mt-1 text-sm text-charcoal-soft">Your next strategy follows these. Leave a channel&apos;s formats unticked to let Banyan choose them.</p>
        <div className="mt-4 divide-y divide-bark/[0.08] border-y border-bark/[0.08]">
          {CHANNELS.map((c) => (
            <div key={c} className="py-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <label className="flex min-h-10 cursor-pointer items-center gap-3 text-sm text-charcoal">
                  <input type="checkbox" checked={selected.includes(c)} onChange={() => setSelected((s) => toggle(s, c))} className="accent-[#1e4d3a]" />
                  {CHANNEL_META[c].label}
                </label>
                {selected.includes(c) && <CadenceSelect channel={c} value={perWeek[c]} onChange={(n) => setPerWeek((p) => ({ ...p, [c]: n }))} />}
              </div>
              {selected.includes(c) && (
                <fieldset className="mt-2 flex flex-wrap gap-x-5 gap-y-1 pl-7">
                  <legend className="sr-only">{CHANNEL_META[c].label} formats</legend>
                  {CHANNEL_FORMATS[c].map((f) => (
                    <label key={f.key} className="flex min-h-8 cursor-pointer items-center gap-2 text-[13px] text-charcoal-soft">
                      <input type="checkbox" checked={formats.includes(f.key)} onChange={() => setFormats((s) => toggle(s, f.key))} className="accent-[#1e4d3a]" />
                      {f.label}
                    </label>
                  ))}
                </fieldset>
              )}
            </div>
          ))}
        </div>
        {audiences.length > 1 && (
          <div className="mt-4">
            <Field label="Audience to focus on">
              <Select value={audiences.includes(focus) ? focus : ""} onChange={(e) => setFocus(e.target.value)}>
                <option value="">All of them</option>
                {audiences.map((a) => <option key={a} value={a}>{a}</option>)}
              </Select>
            </Field>
          </div>
        )}
        <ErrorNote>{error}</ErrorNote>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Button type="submit" disabled={busy || selected.length === 0}>{busy ? "Saving…" : "Save preferences"}</Button>
          <span role="status" className="text-sm text-charcoal-soft">
            {selected.length === 0 ? "Choose at least one platform." : saved ? <>Saved. <Link href="/app/strategy" className="text-forest underline underline-offset-2">Draft a new strategy</Link> to apply them.</> : null}
          </span>
        </div>
      </Card>
    </form>
  );
}
