"use client";

import { useState, FormEvent, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { formatInZone, zonedToUtc } from "@/lib/time-zone";
import { Badge, Button, Card, EmptyState, ErrorNote, Field, Input, Select, StatusBadge, Textarea, Loading } from "@/components/ui";
import { CHANNEL_META, CHANNEL_FORMATS, isChannel } from "@/lib/formats";
import { PublicationState } from "@/components/PublicationState";
import { ADAPTATION_TARGETS, adaptationLimit, type TimelineSegment, type ReviewCheck } from "@/lib/video-script";
import { CalendarClock, Save, Sparkles, Send, Ban, CheckCircle2, Clock, Eye, ExternalLink, Film, Layers, ShieldCheck } from "lucide-react";

type VideoExtras = { hook?: string; script?: string; scenes?: { scene: string; visual: string }[]; onScreenText?: string; caption?: string; cta?: string };

type ItemShape = {
  id: string; title: string; body: string; channel: string; format: string; status: string;
  campaignId: string | null; scheduledFor: string | null; approvedAt: string | null; rejectionReason: string | null;
  sourceRef: string | null; videoExtras: VideoExtras;
  /** US-044: the strategy angle this draft serves, and pre-review flags on the current text. */
  angle?: string | null; flags?: string[];
};

type PubShape = {
  id: string; status: string; provider: string; manual: boolean; externalId: string | null; externalUrl: string | null;
  attempts: number; lastError: string | null; scheduledFor: string | null; publishedAt: string | null; createdAt: string;
};

/** The platform's own composer, for posting by hand. */
const COMPOSE_URL: Record<string, string | undefined> = {
  linkedin: "https://www.linkedin.com/feed/?shareActive=true",
  x: "https://x.com/compose/post",
};

export function ContentEditor({
  item, revisions, publications, campaigns, connections, trackedUrl, timezone,
  timeline, estimatedSeconds, adaptations, reviewChecks, provenance, claimFlags,
}: {
  item: ItemShape;
  revisions: { id: string; title: string; body: string; note: string; authorType: string; createdAt: string }[];
  publications: PubShape[];
  campaigns: { id: string; name: string }[];
  connections: { id: string; label: string; status: string; lastError: string | null }[];
  trackedUrl: string | null;
  timezone: string;
  timeline: TimelineSegment[] | null;
  estimatedSeconds: number | null;
  adaptations: Record<string, string>;
  reviewChecks: { checks: ReviewCheck[]; humanReviewRequired: boolean };
  provenance: { generatedWith: string | null; generatedModel: string | null; generatedAt: string | null; campaignEvidence: string | null; revisionCount: number };
  claimFlags: { phrase: string; why: string }[];
}) {
  const router = useRouter();
  const [busy, setBusy] = useState<null | string>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [title, setTitle] = useState(item.title);
  const [body, setBody] = useState(item.body);
  const [sourceRef, setSourceRef] = useState(item.sourceRef ?? "");
  const [channel, setChannel] = useState(item.channel);
  const [format, setFormat] = useState(item.format);
  const [scheduleAt, setScheduleAt] = useState("");
  const [manualUrl, setManualUrl] = useState("");
  const [handoffNote, setHandoffNote] = useState<string | null>(null);
  const [trackedLink, setTrackedLink] = useState<string | null>(null);
  const canAutoPublish = item.channel !== "shortvideo" && connections.some((c) => c.status !== "error");
  const [tone, setTone] = useState("");
  const [adaptTexts, setAdaptTexts] = useState<Record<string, string>>(adaptations);
  const [adaptDirty, setAdaptDirty] = useState(false);
  // US-054: claims the server refused to approve without the approver vouching for them.
  const [claimGate, setClaimGate] = useState<{ key: string; phrase: string; why: string }[] | null>(null);
  const [vouched, setVouched] = useState<string[]>([]);

  const isChannelNow = isChannel(channel);

  async function post(path: string, payload: unknown, label: string) {
    if (dirty) {
      setError("You have unsaved edits. Save them first — generation and review never silently overwrite your work.");
      router.refresh();
      return { ok: false };
    }
    setBusy(label); setError(null); setNotice(null);
    try {
      const res = await fetch(path, {
        method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Action failed.");
      if (data.label) setNotice(data.label);
      else if (data.message) setNotice(data.message);
      router.refresh();
      return { ok: true };
    } catch (err) {
      setError((err as Error).message);
      return { ok: false };
    } finally {
      setBusy(null);
    }
  }

  async function save(e: FormEvent) {
    e.preventDefault();
    setBusy("save"); setError(null); setNotice(null);
    try {
      const res = await fetch(`/api/content/${item.id}`, {
        method: "PATCH", headers: { "content-type": "application/json" },
        body: JSON.stringify({ title, body, sourceRef, revisionNote: "Manual edit saved" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not save.");
      setDirty(false);
      if (data.flowRestarted) setNotice("Saved. Content returned to draft for re-review after editing approved copy.");
      else setNotice("Saved. Revision stored.");
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(null);
    }
  }

  async function aiAction(action: string, extra: Record<string, unknown> = {}) {
    const res = await post(`/api/content/${item.id}/generate`, { action, ...extra }, action);
    if (res.ok) {
      const data = await fetch(`/api/content/${item.id}`).then((r) => r.json());
      setTitle(data.item.title); setBody(data.item.body);
      if (isChannelNow) setChannel(data.item.channel); setFormat(data.item.format);
      setDirty(false);
    }
  }

  async function review(action: string, reason?: string) {
    if (action === "approve") return approve([]);
    await post(`/api/content/${item.id}/review`, reason ? { action, reason } : { action }, action);
  }

  async function approve(vouchedClaims: string[]) {
    if (dirty) {
      setError("You have unsaved edits. Save them first — generation and review never silently overwrite your work.");
      return;
    }
    setBusy("approve"); setError(null); setNotice(null);
    try {
      const res = await fetch(`/api/content/${item.id}/review`, {
        method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "approve", vouchedClaims }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 409 && Array.isArray(data.unsupportedClaims)) {
        setClaimGate(data.unsupportedClaims);
        setVouched((v) => v.filter((k) => data.unsupportedClaims.some((c: { key: string }) => c.key === k)));
        return;
      }
      if (!res.ok) throw new Error(data.error || "Action failed.");
      setClaimGate(null); setVouched([]);
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(null);
    }
  }

  async function sched() {
    const at = zonedToUtc(scheduleAt, timezone);
    if (!at) { setError("Pick a time first."); return; }
    await post(`/api/content/${item.id}/schedule`, { scheduledFor: at.toISOString() }, "schedule");
  }

  async function cancelSchedule() {
    await post(`/api/content/${item.id}/schedule`, { cancel: true }, "cancel");
  }

  async function publishNow() {
    const conn = connections[0];
    await post(`/api/content/${item.id}/publish`, { mode: "now", connectionId: conn?.id ?? null }, "publish");
  }

  async function recordManual(e: FormEvent) {
    e.preventDefault();
    await post(`/api/content/${item.id}/publish`, { mode: "manual", liveUrl: manualUrl }, "manual");
    setManualUrl("");
  }

  /** Export mode (US-034): copy the ready-to-publish package, or download it. */
  async function exportPost(as: "copy" | "download") {
    setBusy("export"); setError(null); setHandoffNote(null);
    try {
      const res = await fetch(`/api/content/${item.id}/export${as === "download" ? "?format=md" : ""}`, { method: "POST" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Could not export this post.");
      }
      if (as === "download") {
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `banyan-${item.channel}-${item.id}.md`;
        a.click();
        URL.revokeObjectURL(url);
        setHandoffNote("Downloaded. Publish it yourself, then record the live URL below.");
      } else {
        const data = await res.json();
        setTrackedLink(data.package?.trackedLink ?? null);
        await navigator.clipboard.writeText(data.text);
        setHandoffNote("Copied. Publish it yourself, then record the live URL below.");
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(null);
    }
  }

  async function saveAdaptations() {
    setBusy("adaptations"); setError(null); setNotice(null);
    try {
      const res = await fetch(`/api/content/${item.id}`, {
        method: "PATCH", headers: { "content-type": "application/json" },
        body: JSON.stringify({ videoExtras: { adaptations: adaptTexts }, revisionNote: "Platform adaptations updated" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not save adaptations.");
      setAdaptDirty(false);
      setNotice("Platform adaptations saved.");
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(null);
    }
  }

  const charHint = useMemo(() => {
    if (!isChannelNow) return null;
    if (channel === "x" && format !== "thread") return `${body.length}/280 characters (single post)`;
    if (channel === "linkedin") return `${body.length}/3000 characters`;
    return `${body.length} characters`;
  }, [body, channel, format, isChannelNow]);

  const locked = ["published", "archived", "publishing"].includes(item.status);
  const canEdit = !locked && ["draft", "rejected", "ready_for_review"].includes(item.status);
  void canEdit;

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] lg:items-start">
      {/* Editor column */}
      <div className="flex flex-col gap-4">
        <Card>
          <form className="flex flex-col gap-4">
            <Field label="Title"><Input disabled={locked} value={title} onChange={(e) => { setTitle(e.target.value); setDirty(true); }} maxLength={200} /></Field>
            <div className="grid gap-3 md:grid-cols-2">
              <Field label="Channel">
                <Select
                  disabled={locked || !["draft", "rejected"].includes(item.status)}
                  value={channel}
                  onChange={(e) => { setChannel(e.target.value); setFormat(CHANNEL_FORMATS[e.target.value as keyof typeof CHANNEL_FORMATS][0].key); setDirty(true); }}
                  aria-label="Channel"
                >
                  <option value="x">X</option>
                  <option value="linkedin">LinkedIn</option>
                  <option value="shortvideo">Short-form video</option>
                </Select>
              </Field>
              <Field label="Format">
                <Select disabled={locked} value={format} onChange={(e) => { setFormat(e.target.value); setDirty(true); }} aria-label="Format">
                  {(CHANNEL_FORMATS[channel as keyof typeof CHANNEL_FORMATS] ?? []).map((f) => <option key={f.key} value={f.key}>{f.label}</option>)}
                </Select>
              </Field>
            </div>

            {channel === "shortvideo" && item.videoExtras?.hook && (
              <div className="rounded-lg border border-moss/30 bg-moss/5 p-3 text-sm">
                <p className="font-medium text-forest-deep">Hook (first 3 seconds)</p>
                <p className="mt-1 text-charcoal">{item.videoExtras.hook}</p>
                {item.videoExtras.scenes?.length ? (
                  <ol className="mt-2 list-decimal space-y-1 pl-5 text-xs text-charcoal-soft">
                    {item.videoExtras.scenes.map((s, i) => <li key={i}>Scene {i + 1}: {s.scene} — visual note: {s.visual}</li>)}
                  </ol>
                ) : null}
                {item.videoExtras.onScreenText && <p className="mt-2 text-xs"><strong>On-screen text:</strong> {item.videoExtras.onScreenText}</p>}
                {item.videoExtras.caption && <p className="mt-1 text-xs"><strong>Caption:</strong> {item.videoExtras.caption}</p>}
                <p className="mt-2 text-xs text-clay">A script is not a finished video: production and upload remain manual.</p>
              </div>
            )}

            {/* Script & timeline — estimated pacing from the recorded structure */}
            {channel === "shortvideo" && timeline && (
              <div className="rounded-lg border border-bark/15 bg-white p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="flex items-center gap-1.5 text-sm font-medium text-forest-deep">
                    <Film size={14} className="text-forest" aria-hidden="true" /> Script &amp; timeline
                  </p>
                  <Badge variant="warm">est. {estimatedSeconds}s runtime · pacing estimated</Badge>
                </div>
                <ol className="mt-3 space-y-2">
                  {timeline.map((seg) => (
                    <li key={seg.key} className="flex items-start gap-2.5">
                      <span className="w-20 shrink-0 rounded-lg bg-ivory px-1.5 py-1 text-center text-[11px] font-semibold text-charcoal-soft">
                        {seg.startSec}–{seg.endSec}s
                      </span>
                      <span className="min-w-0">
                        <span className="block text-xs font-semibold text-charcoal">{seg.label}</span>
                        <span className="block text-xs text-charcoal-soft">{seg.text}</span>
                        {seg.visual && <span className="block text-[11px] text-charcoal-soft/80">visual: {seg.visual}</span>}
                      </span>
                    </li>
                  ))}
                </ol>
                <p className="mt-2 text-[11px] text-charcoal-soft">
                  Seconds are estimated pacing (hook ~3s, scenes ~6s, CTA ~3s) — final timing is decided when the video is
                  recorded.
                </p>
              </div>
            )}

            <Field label="Body" hint={charHint ?? undefined}>
              <Textarea disabled={locked} value={body} onChange={(e) => { setBody(e.target.value); setDirty(true); }} rows={Math.max(6, Math.min(20, Math.ceil(body.length / 90)))} />
            </Field>
            {sourceRef.startsWith("task:") ? (
              <p className="text-[12px] text-muted">Written by Banyan from this cycle&apos;s approved plan. The task is linked in the audit trail.</p>
            ) : (
              <Field label="Source material (optional)" hint="Link the external page or note this draft is based on.">
                <Input disabled={locked} value={sourceRef} onChange={(e) => { setSourceRef(e.target.value); setDirty(true); }} maxLength={500} placeholder="https://…" />
              </Field>
            )}

            <ErrorNote>{error}</ErrorNote>
            {notice && <div role="status" className="rounded-md border border-forest/20 bg-forest/5 px-3 py-2 text-sm text-forest-deep">{notice}</div>}
            <div className="flex flex-wrap items-center gap-2">
              <Button type="submit" onClick={save} disabled={!!busy || locked}>
                <Save size={14} aria-hidden="true" /> {busy === "save" ? "Saving…" : "Save"}
              </Button>
              {dirty && <Badge variant="warm">unsaved edits</Badge>}
              {busy && !(busy === "save") && <Loading label="Working…" />}
            </div>
          </form>
        </Card>

        {/* Generation controls */}
        <Card>
          <h2 className="mb-3 flex items-center gap-2 font-medium text-charcoal"><Sparkles size={15} className="text-forest" aria-hidden="true" /> AI studio</h2>
          {item.status !== "draft" && item.status !== "rejected" && (
            <p className="mb-3 text-xs text-charcoal-soft">
              Generation applies to draft or rejected items only — approved, scheduled or published copy is never overwritten by the AI.
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <Button size="sm" onClick={() => aiAction(item.body ? "regenerate" : "generate")} disabled={!!busy || !["draft", "rejected"].includes(item.status)}>
              {item.body ? "Regenerate draft" : "Generate draft"}
            </Button>
            <Button size="sm" variant="secondary" onClick={() => aiAction("improve_hook")} disabled={!!busy || !["draft", "rejected"].includes(item.status)}>Improve hook</Button>
            <Button size="sm" variant="secondary" onClick={() => aiAction("shorten")} disabled={!!busy || !["draft", "rejected"].includes(item.status)}>Shorten</Button>
            <Button size="sm" variant="secondary" onClick={() => aiAction("change_tone", { tone })} disabled={!!busy || !["draft", "rejected"].includes(item.status)}>Change tone</Button>
            <Input
              placeholder="tone override" value={tone} onChange={(e) => setTone(e.target.value)} className="max-w-36" aria-label="tone override"
            />
            <Button size="sm" variant="secondary" onClick={() => aiAction("alternatives")} disabled={!!busy || !["draft", "rejected"].includes(item.status)}>Alternatives</Button>
          </div>
          <details className="mt-4">
            <summary className="cursor-pointer text-sm font-medium text-charcoal">Adapt to another channel</summary>
            <div className="mt-3 flex flex-wrap items-end gap-2">
              <div className="w-44">
                <Field label="Target channel">
                  <Select value={channel === "x" ? "linkedin" : "x"} onChange={() => {}} aria-label="Adapt target" disabled>
                    <option value="x">X</option>
                    <option value="linkedin">LinkedIn</option>
                    <option value="shortvideo">Short-form video</option>
                  </Select>
                </Field>
              </div>
              <Button size="sm" variant="secondary" onClick={() => aiAction("adapt_channel")} disabled={!!busy}>Adapt</Button>
              <p className="text-xs text-charcoal-soft">Adapt converts the current channel selection's format into the target's conventions.</p>
            </div>
          </details>
        </Card>

        {/* Platform-specific versions — one asset, per-channel copy with honest limits */}
        <Card>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 font-medium text-charcoal"><Layers size={15} className="text-forest" aria-hidden="true" /> Platform-specific versions</h2>
            {adaptDirty && <Badge variant="warm">unsaved</Badge>}
          </div>
          <p className="mt-0.5 text-xs text-charcoal-soft">
            Keep the approved copy intact and maintain a tuned version per platform. These ride along with the item —
            handoff and publishing notes use the body; adaptations are your execution sheet.
          </p>
          <div className="mt-3 flex flex-col gap-3">
            {ADAPTATION_TARGETS.map((t) => {
              const text = adaptTexts[t.channel] ?? "";
              const over = text.length > t.limit;
              return (
                <div key={t.channel}>
                  <div className="flex items-center justify-between gap-2">
                    <label htmlFor={`adapt-${t.channel}`} className="text-xs font-semibold text-charcoal">{t.label}</label>
                    <span className={`text-[11px] ${over ? "font-medium text-clay" : "text-charcoal-soft"}`}>{text.length}/{t.limit}</span>
                  </div>
                  <Textarea
                    id={`adapt-${t.channel}`}
                    value={text}
                    onChange={(e) => { setAdaptTexts((prev) => ({ ...prev, [t.channel]: e.target.value })); setAdaptDirty(true); }}
                    rows={t.channel === "x" ? 3 : 4}
                    disabled={locked}
                    aria-label={`${t.label} adaptation`}
                  />
                  <p className="mt-0.5 text-[11px] text-charcoal-soft">{t.requirement}</p>
                </div>
              );
            })}
          </div>
          <div className="mt-3 flex items-center gap-2">
            <Button size="sm" onClick={saveAdaptations} disabled={!!busy || locked || !adaptDirty}>
              <Save size={13} aria-hidden="true" /> {busy === "adaptations" ? "Saving…" : "Save adaptations"}
            </Button>
          </div>
        </Card>
      </div>

      {/* Workflow column */}
      <div className="flex flex-col gap-4">
        {/* The decision first: it's what the founder came here to do. */}
        <Card>
          <h2 className="mb-3 flex items-center gap-2 font-serif text-lg text-forest-deep"><Eye size={16} className="text-forest" aria-hidden="true" /> Your decision</h2>
          <div className="flex flex-col gap-2 text-sm">
            <div className="flex items-center gap-2"><span className="text-charcoal-soft">Status:</span><StatusBadge status={item.status} /></div>
            {item.angle && <p className="text-xs text-charcoal-soft"><span className="font-medium text-charcoal">Strategy angle:</span> {item.angle}</p>}
            {item.flags && item.flags.length > 0 && (
              <div role="status" className="rounded-md border border-fig/30 bg-fig/[0.06] px-2.5 py-2 text-xs leading-5 text-charcoal">
                <p className="font-medium">Check before approving</p>
                <ul className="mt-1 list-disc pl-4 text-charcoal-soft">
                  {item.flags.map((f) => <li key={f}>{f}</li>)}
                </ul>
              </div>
            )}
            {claimGate && claimGate.length > 0 && item.status === "ready_for_review" && (
              <div role="alert" className="rounded-md border border-clay/30 bg-clay/[0.05] px-2.5 py-2 text-xs leading-5 text-charcoal">
                <p className="font-medium">Unsupported claims: approval is on hold</p>
                <p className="mt-0.5 text-charcoal-soft">Nothing in your profile, facts or campaign evidence backs these. Edit them out, add the source (the source reference field counts), or vouch for each one.</p>
                <ul className="mt-1.5 space-y-1">
                  {claimGate.map((c) => (
                    <li key={c.key}>
                      <label className="flex items-start gap-2">
                        <input type="checkbox" className="mt-0.5" checked={vouched.includes(c.key)} onChange={(e) => setVouched((v) => (e.target.checked ? [...v, c.key] : v.filter((k) => k !== c.key)))} />
                        <span><span className="font-medium text-charcoal">“{c.phrase}”</span> <span className="text-charcoal-soft">({c.why}) — I can back this up</span></span>
                      </label>
                    </li>
                  ))}
                </ul>
                <div className="mt-2 flex gap-2">
                  <Button size="sm" variant="primary" onClick={() => approve(vouched)} disabled={!!busy || claimGate.some((c) => !vouched.includes(c.key))}>
                    Approve, vouching for {claimGate.length === 1 ? "this claim" : "these claims"}
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => { setClaimGate(null); setVouched([]); }}>Cancel</Button>
                </div>
              </div>
            )}
            {item.approvedAt && <p className="text-xs text-moss">Approved at {formatInZone(item.approvedAt, timezone)} — approval recorded server-side with the approver's identity.</p>}
            {item.rejectionReason && <p className="rounded-md bg-clay/5 px-2 py-1 text-xs text-clay">Rejected: {item.rejectionReason}</p>}

            {!locked && (
              <div className="flex flex-wrap gap-2">
                {item.status === "draft" && (
                  <Button size="sm" onClick={() => review("submit")} disabled={!!busy || !body.trim()}>
                    <Send size={13} aria-hidden="true" /> Submit for review
                  </Button>
                )}
                {item.status === "ready_for_review" && (
                  <>
                    {!claimGate?.length && <Button size="sm" variant="primary" onClick={() => review("approve")} disabled={!!busy}>
                      <CheckCircle2 size={13} aria-hidden="true" /> Approve
                    </Button>}
                    <Button size="sm" variant="danger" onClick={() => {
                      const reason = prompt("Rejection reason (required):");
                      if (reason && reason.trim().length >= 3) review("reject", reason);
                    }} disabled={!!busy}>
                      <Ban size={13} aria-hidden="true" /> Reject
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => review("back_to_draft")} disabled={!!busy}>Back to draft</Button>
                  </>
                )}
                {item.status === "rejected" && (
                  <Button size="sm" onClick={() => review("back_to_draft")} disabled={!!busy}>Return to draft</Button>
                )}
              </div>
            )}
            <p className="text-xs text-charcoal-soft">Approval is enforced by the publishing pipeline: unapproved content cannot reach any external platform, whatever the UI shows.</p>
          </div>
        </Card>

        {/* Agent-style review checklist — derived state, labeled honestly */}
        <Card>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 font-medium text-charcoal"><ShieldCheck size={15} className="text-forest" aria-hidden="true" /> Review checklist</h2>
            <Badge variant={reviewChecks.humanReviewRequired ? "warm" : "forest"}>
              {reviewChecks.humanReviewRequired ? "Human review required" : "All checks pass"}
            </Badge>
          </div>
          <ul className="mt-3 space-y-2.5">
            {reviewChecks.checks.map((c) => (
              <li key={c.key} className="flex items-start gap-2">
                <span className="mt-0.5 shrink-0" aria-hidden="true">
                  {c.state === "ready" ? (
                    <CheckCircle2 size={14} className="text-forest" />
                  ) : c.state === "needs_review" ? (
                    <Ban size={14} className="text-clay" />
                  ) : (
                    <Eye size={14} className="text-fig-deep" />
                  )}
                </span>
                <span className="min-w-0">
                  <span className="block text-xs font-semibold text-charcoal">{c.label}</span>
                  <span className="mt-0.5 block text-[11px] leading-relaxed text-charcoal-soft">{c.detail}</span>
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-3 border-t border-bark/10 pt-2 text-[11px] leading-relaxed text-charcoal-soft">
            These are deterministic checks over recorded state — provenance, evidence linkage, a claim lint, and the
            human gate. They slow publishing down for a human look; they never clear copy on their own.
          </p>
        </Card>

        <Card>
          <h2 className="mb-3 flex items-center gap-2 font-medium text-charcoal"><Clock size={15} className="text-moss" aria-hidden="true" /> {canAutoPublish ? "Schedule & publish" : "Post it"}</h2>
          <div className="flex flex-col gap-3 text-sm">
            {["draft", "ready_for_review", "rejected"].includes(item.status) && (
              <p className="text-xs text-charcoal-soft">Publishing unlocks once you approve this post.</p>
            )}

            {/* No connection for this channel: posting by hand is the path, so it leads, step by step. */}
            {!canAutoPublish && ["approved", "scheduled"].includes(item.status) && (
              <ol className="flex flex-col gap-3">
                <li className="flex gap-2.5">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-forest text-[11px] font-semibold text-ivory">1</span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] font-medium text-charcoal">Copy the post</p>
                    <p className="text-[12px] leading-5 text-muted">It comes with a tracked link, so Banyan can count the clicks it brings.</p>
                    <div className="mt-1.5 flex flex-wrap gap-2">
                      <Button size="sm" onClick={() => exportPost("copy")} disabled={!!busy}>Copy post</Button>
                      <Button size="sm" variant="ghost" onClick={() => exportPost("download")} disabled={!!busy}>Download .md</Button>
                    </div>
                    {handoffNote && <p className="mt-1 text-[12px] text-forest">{handoffNote}</p>}
                    {trackedLink && <p className="mt-1 break-all font-mono text-[11px] text-charcoal-soft">Tracked link: {trackedLink}</p>}
                  </div>
                </li>
                <li className="flex gap-2.5">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-forest text-[11px] font-semibold text-ivory">2</span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] font-medium text-charcoal">{item.channel === "shortvideo" ? "Record it and post it" : `Publish it on ${item.channel === "x" ? "X" : "LinkedIn"}`}</p>
                    {COMPOSE_URL[item.channel] ? (
                      <a href={COMPOSE_URL[item.channel]} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex items-center gap-1 text-[13px] font-medium text-forest hover:underline">
                        Open {item.channel === "x" ? "X" : "LinkedIn"} to post <ExternalLink size={12} aria-hidden="true" />
                      </a>
                    ) : (
                      <p className="text-[12px] leading-5 text-muted">Banyan wrote the script; recording and uploading are yours, on whichever platform you use.</p>
                    )}
                  </div>
                </li>
                <li className="flex gap-2.5">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-forest text-[11px] font-semibold text-ivory">3</span>
                  <form onSubmit={recordManual} className="min-w-0 flex-1">
                    <label htmlFor="manual-url" className="text-[13px] font-medium text-charcoal">Paste the live link</label>
                    <div className="mt-1.5 flex flex-col gap-2">
                      <Input id="manual-url" placeholder={item.channel === "x" ? "https://x.com/you/status/…" : item.channel === "linkedin" ? "https://www.linkedin.com/posts/…" : "https://…"} value={manualUrl} onChange={(e) => setManualUrl(e.target.value)} inputMode="url" />
                      <Button size="sm" type="submit" disabled={!!busy || !manualUrl.trim()}>Mark as posted</Button>
                    </div>
                    <p className="mt-1 text-[12px] leading-5 text-muted">Recorded as posted by you, never as confirmed by a platform.</p>
                  </form>
                </li>
              </ol>
            )}

            {/* With a connection: Banyan publishes, the founder picks when. */}
            {canAutoPublish && item.status === "approved" && (
              <div className="flex flex-col gap-2">
                <Field label="Schedule for" htmlFor="schedule-at">
                  <Input id="schedule-at" type="datetime-local" value={scheduleAt} onChange={(e) => setScheduleAt(e.target.value)} aria-describedby="schedule-zone" />
                </Field>
                <p id="schedule-zone" className="text-xs text-charcoal-soft">
                  {timezone} time, your workspace&apos;s zone. <Link href="/app/workspace" className="text-forest hover:underline">Change</Link>
                </p>
                <Button size="sm" onClick={sched} disabled={!!busy}><CalendarClock size={13} aria-hidden="true" /> Schedule publication</Button>
                <Button size="sm" variant="primary" onClick={publishNow} disabled={!!busy}>Publish now</Button>
              </div>
            )}
            {item.status === "scheduled" && canAutoPublish && (
              <div className="flex flex-col gap-2">
                {publications.some((p) => p.status === "scheduled" && p.externalId) ? (
                  <p className="text-xs text-charcoal-soft">
                    SocialFlow.ai has this post but has not confirmed it is live. Banyan checks again {item.scheduledFor ? `at ${formatInZone(item.scheduledFor, timezone)}` : "shortly"} and marks it published only when SocialFlow.ai confirms. Cancelling also cancels it in SocialFlow.ai.
                  </p>
                ) : (
                  <p className="text-xs text-charcoal-soft">Scheduled for {item.scheduledFor ? formatInZone(item.scheduledFor, timezone) : "?"}. The publishing worker attempts delivery then; until then its state is pending.</p>
                )}
                <Button size="sm" variant="secondary" onClick={cancelSchedule} disabled={!!busy}>Cancel schedule</Button>
              </div>
            )}
            {item.status === "failed" && (
              <div className="flex flex-col gap-2">
                <p className="text-xs text-clay">The previous attempt failed. Check the publication log below.</p>
                {canAutoPublish && <Button size="sm" onClick={publishNow} disabled={!!busy}>Retry publish now</Button>}
              </div>
            )}
            {item.status === "published" && <p className="text-xs text-moss">Posted. Its live link and clicks are in the log below.</p>}

            {canAutoPublish && ["approved", "scheduled", "failed"].includes(item.status) && (
              <details>
                <summary className="cursor-pointer text-xs font-medium text-charcoal">Or post it yourself and record the link</summary>
                <div className="mt-2 flex flex-col gap-2">
                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" variant="secondary" onClick={() => exportPost("copy")} disabled={!!busy}>Copy post</Button>
                    <Button size="sm" variant="ghost" onClick={() => exportPost("download")} disabled={!!busy}>Download .md</Button>
                  </div>
                  {trackedLink && <p className="break-all font-mono text-xs text-charcoal-soft">Tracked link: {trackedLink}</p>}
                  {handoffNote && <p className="text-xs text-charcoal-soft">{handoffNote}</p>}
                  <form onSubmit={recordManual} className="flex flex-col gap-2">
                    <Input placeholder="Live link after you post it" value={manualUrl} onChange={(e) => setManualUrl(e.target.value)} aria-label="Live URL" />
                    <Button size="sm" variant="secondary" type="submit" disabled={!!busy || !manualUrl.trim()}>Mark as posted</Button>
                  </form>
                </div>
              </details>
            )}
          </div>
        </Card>

        {/* Publications audit */}
        <Card>
          <h2 className="mb-2 font-medium text-charcoal">Publication audit trail</h2>
          {publications.length === 0 ? (
            <p className="text-sm text-charcoal-soft">No publication attempts yet.</p>
          ) : (
            <ul className="space-y-2 text-sm">
              {publications.map((p) => (
                <li key={p.id} className="rounded-md border border-bark/10 bg-ivory p-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <PublicationState publication={p} timeZone={timezone} />
                    <span className="shrink-0 text-xs text-charcoal-soft">{p.provider}{p.manual ? " (manual)" : ""} · {p.attempts} attempt(s)</span>
                  </div>
                  {p.createdAt && <p className="mt-1 text-xs text-bark/50">attempted {formatInZone(p.createdAt, timezone)}</p>}
                </li>
              ))}
            </ul>
          )}
          {trackedUrl && (
            <p className="mt-3 text-xs text-charcoal-soft">Tracked link for this content: <code>{trackedUrl}</code></p>
          )}
        </Card>

        {/* Revisions */}
        <Card>
          <h2 className="mb-2 font-medium text-charcoal">Revision history</h2>
          {revisions.length === 0 ? (
            <p className="text-sm text-charcoal-soft">No revisions stored yet.</p>
          ) : (
            <ul className="space-y-1.5 text-xs">
              {revisions.map((r) => (
                <li key={r.id} className="border-b border-bark/5 pb-1.5">
                  <span className="flex items-center justify-between text-bark/70">
                    <span>{formatInZone(r.createdAt, timezone)}</span>
                    <Badge variant={r.authorType === "ai" ? "forest" : r.authorType === "system" ? "charcoal" : "warm"}>{r.authorType}</Badge>
                  </span>
                  <span className="mt-0.5 block text-charcoal-soft">{r.note}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>

      {/* Channel association switcher */}
      <Card>
        <h2 className="mb-2 font-medium text-charcoal">Campaign association</h2>
          <Select
            value={item.campaignId ?? ""}
            disabled={locked}
            onChange={async (e) => {
              setBusy("campaign");
              await fetch(`/api/content/${item.id}`, {
                method: "PATCH", headers: { "content-type": "application/json" },
                body: JSON.stringify({ revisionNote: `Campaign association: ${e.target.value || "(none)"}` }),
              });
              // campaign switching happens server-side via same edit route (fields only; campaign moves through detail page for now)
              setBusy(null); router.refresh();
            }}
            aria-label="Campaign"
          >
            <option value="">(no campaign)</option>
            {campaigns.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </Select>
          <p className="mt-2 text-xs text-charcoal-soft">Campaign assignment is captured in the revision log; full reassignment lives on the campaign page.</p>
        </Card>

        {/* Provenance strip — what this asset is and where it came from */}
        <Card>
          <h2 className="mb-2.5 font-medium text-charcoal">Asset provenance</h2>
          <dl className="grid grid-cols-1 gap-2 text-xs sm:grid-cols-2">
            <div>
              <dt className="font-semibold text-charcoal">Generated with</dt>
              <dd className="text-charcoal-soft">
                {provenance.generatedWith
                  ? `${provenance.generatedWith}${provenance.generatedModel ? ` · ${provenance.generatedModel}` : ""}${provenance.generatedAt ? ` · ${new Date(provenance.generatedAt).toLocaleDateString()}` : ""}`
                  : "No generation record — drafted by hand."}
              </dd>
            </div>
            <div>
              <dt className="font-semibold text-charcoal">Source references</dt>
              <dd className="text-charcoal-soft">
                {provenance.campaignEvidence
                  ? `Campaign evidence: ${provenance.campaignEvidence.slice(0, 90)}`
                  : item.sourceRef && !item.sourceRef.startsWith("task:")
                    ? `Source link: ${item.sourceRef.slice(0, 90)}`
                    : "None linked."}
              </dd>
            </div>
            <div>
              <dt className="font-semibold text-charcoal">Version history</dt>
              <dd className="text-charcoal-soft">{provenance.revisionCount} revision(s) recorded — every edit is kept.</dd>
            </div>
            <div>
              <dt className="font-semibold text-charcoal">Usage rights</dt>
              <dd className="text-charcoal-soft">
                Your content, your responsibility: claims must survive the review checklist before public use.
              </dd>
            </div>
          </dl>
          {claimFlags.length > 0 && (
            <p className="mt-2.5 rounded-lg border border-fig/30 bg-fig/5 px-2 py-1.5 text-[11px] text-fig-deep">
              Claim lint flags: {claimFlags.map((f) => `“${f.phrase}” (${f.why})`).join(", ")} — review before submitting.
            </p>
          )}
        </Card>
      </div>
    </div>
  );
}
