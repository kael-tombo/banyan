"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button, Card, ErrorNote, Field, Input, Textarea } from "@/components/ui";
import type { BrandVoice } from "@/lib/brand-voice";

/** How drafts should sound, and what they must never say (US-026). */
export function BrandVoiceForm({ voice }: { voice: BrandVoice }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fields = Object.fromEntries([...new FormData(e.currentTarget)].map(([k, v]) => [k, String(v)]));
    setBusy(true);
    setError(null);
    setSaved(false);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ brandVoice: { approvalPreference: voice.approvalPreference, ...fields } }),
      });
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || "Could not save the brand voice.");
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
        <h2 className="font-medium text-charcoal">Brand voice</h2>
        <p className="mt-1 text-sm text-charcoal-soft">Every new draft follows this.</p>
        <div className="mt-4 flex flex-col gap-4">
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Tone" hint="Up to three, separated by commas." required><Input name="tone" defaultValue={voice.tone ?? ""} maxLength={200} placeholder="direct, warm, plain-spoken" /></Field>
            <Field label="Language" required><Input name="language" defaultValue={voice.language ?? "English"} maxLength={60} /></Field>
          </div>
          <Field label="Words and claims to ban" hint="Separate them with commas. A draft that contains one is flagged before you review it."><Textarea name="avoid" defaultValue={voice.avoid ?? ""} rows={2} maxLength={500} placeholder="revolutionary, game-changer, guaranteed" /></Field>
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Always" hint="One per line."><Textarea name="dos" defaultValue={voice.dos ?? ""} rows={3} maxLength={800} placeholder="Open with the customer's problem" /></Field>
            <Field label="Never" hint="One per line."><Textarea name="donts" defaultValue={voice.donts ?? ""} rows={3} maxLength={800} placeholder="Compare us with a named competitor" /></Field>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Themes to rotate"><Input name="themes" defaultValue={voice.themes ?? ""} maxLength={500} /></Field>
            <Field label="Preferred call to action"><Input name="cta" defaultValue={voice.cta ?? ""} maxLength={200} /></Field>
          </div>
          <Field label="Guidelines (optional)" hint="Paste the part of your brand guide a writer needs."><Textarea name="guidelines" defaultValue={voice.guidelines ?? ""} rows={4} maxLength={2000} /></Field>
        </div>
        <ErrorNote>{error}</ErrorNote>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Button type="submit" disabled={busy}>{busy ? "Saving…" : "Save brand voice"}</Button>
          <span role="status" className="text-sm text-charcoal-soft">{saved ? "Saved. Existing drafts keep their wording." : null}</span>
        </div>
      </Card>
    </form>
  );
}
