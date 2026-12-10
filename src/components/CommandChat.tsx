"use client";

import { useEffect, useRef, useState } from "react";
import { Button, Card, Textarea } from "@/components/ui";
import { BanyanMark } from "@/components/BanyanMark";
import Link from "next/link";
import { SendHorizonal, MessageCircle, Check, X } from "lucide-react";

/**
 * Command center chat — the conversation with the workspace's growth agent.
 *
 * Real, not simulated: messages POST to /api/chat, replies are grounded in
 * workspace records at send time, and every assistant message carries its
 * model label. When the deployment has no live model, the label says so —
 * the fallback reply is assembled from records and never pretends to be
 * generated copy.
 */

export type ChatMessageDTO = {
  id: string;
  role: string;
  content: string;
  modelLabel: string | null;
  isFallback: boolean;
  createdAt: string;
};

export type ChatProposalDTO = {
  id: string;
  kind: string;
  title: string;
  summary: string;
  payload: string;
  acceptedRef: string | null;
  createdAt: string;
};

const MAX_LEN = 2000;

/** What a proposal would create, shown before the founder decides. */
function proposalPreview(p: ChatProposalDTO): string {
  try {
    const payload = JSON.parse(p.payload) as { body?: unknown; rationale?: unknown };
    const text = typeof payload.body === "string" ? payload.body : typeof payload.rationale === "string" ? payload.rationale : null;
    if (text) return text;
  } catch {
    /* fall through to the summary */
  }
  return p.summary;
}

const SUGGESTIONS = [
  "What should I focus on this week?",
  "What is blocking my goal right now?",
  "What did we learn from the last experiment?",
  "What can you not do yet?",
];

/** `compact` fits a side column: shorter log, suggestions as a list, no key hints. */
export default function CommandChat({
  initialMessages,
  initialProposals = [],
  compact = false,
}: {
  initialMessages: ChatMessageDTO[];
  initialProposals?: ChatProposalDTO[];
  compact?: boolean;
}) {
  const [messages, setMessages] = useState<ChatMessageDTO[]>(initialMessages);
  const [proposals, setProposals] = useState<ChatProposalDTO[]>(initialProposals);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [deciding, setDeciding] = useState<string | null>(null);
  const [decision, setDecision] = useState<{ text: string; href: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const listRef = useRef<HTMLDivElement>(null);

  // Keep the newest message in view as the conversation grows.
  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, busy]);

  async function send(text: string) {
    const content = text.trim();
    if (!content || busy) return;
    if (content.length > MAX_LEN) {
      setError(`Message is longer than ${MAX_LEN} characters.`);
      return;
    }
    setBusy(true);
    setError(null);
    setInput("");
    const tempId = `pending-${Date.now()}`;
    setMessages((prev) => [
      ...prev,
      { id: tempId, role: "user", content, modelLabel: null, isFallback: false, createdAt: new Date().toISOString() },
    ]);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ content }),
      });
      const body = (await res.json()) as {
        userMessage?: ChatMessageDTO;
        assistantMessage?: ChatMessageDTO;
        proposals?: ChatProposalDTO[];
        error?: string;
      };
      if (!res.ok || !body.assistantMessage) {
        setError(body.error ?? "The message could not be answered — nothing ran in the background.");
        // Drop the optimistic bubble; the record was not returned by the server.
        setMessages((prev) => prev.filter((m) => m.id !== tempId));
        setInput(content); // let the user retry without retyping
        return;
      }
      setMessages((prev) => {
        const next = prev.filter((m) => m.id !== tempId);
        if (body.userMessage) next.push(body.userMessage);
        next.push(body.assistantMessage!);
        return next;
      });
      if (body.proposals) setProposals(body.proposals);
    } catch {
      setError("Network error — the message was not sent. Nothing ran in the background.");
      setMessages((prev) => prev.filter((m) => m.id !== tempId));
      setInput(content);
    } finally {
      setBusy(false);
    }
  }

  async function decide(id: string, action: "accept" | "dismiss") {
    if (deciding) return;
    setDeciding(id);
    setError(null);
    try {
      const res = await fetch(`/api/chat/proposals/${id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const body = (await res.json()) as { acceptedRef?: string | null; href?: string | null; error?: string };
      if (!res.ok) {
        setError(body.error ?? "The decision could not be saved.");
        return;
      }
      setProposals((prev) => prev.filter((p) => p.id !== id));
      setDecision(
        action === "accept"
          ? { text: "Accepted — saved for you to review.", href: body.href ?? "/app/approvals" }
          : { text: "Dismissed. Nothing was created.", href: "" }
      );
    } catch {
      setError("Network error — the decision was not saved.");
    } finally {
      setDeciding(null);
    }
  }

  const empty = messages.length === 0;

  return (
    <Card id="command-chat" className={compact ? "flex h-full flex-col" : ""}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-base font-medium text-charcoal">
          <BanyanMark size={20} className="rounded-sm" /> Ask Banyan
        </h2>
        <p className={`text-[13px] text-muted ${compact ? "w-full" : ""}`}>{compact ? "Answers from your records. It never publishes." : "Reads your records, proposes, never publishes on its own"}</p>
      </div>

      <div
        ref={listRef}
        role="log"
        aria-live="polite"
        aria-label="Conversation with Banyan"
        className={`app-light-scroll mt-4 flex flex-col gap-3 overflow-y-auto rounded-lg border border-bark/[0.08] bg-ivory/70 ${compact ? "min-h-56 flex-1 p-3" : "h-80 p-4"}`}
      >
        {empty && !busy ? (
          <div className={`flex h-full flex-col gap-4 ${compact ? "justify-end" : "items-center justify-center text-center"}`}>
            {!compact && <MessageCircle size={20} className="text-muted" aria-hidden="true" />}
            {!compact && (
              <p className="max-w-sm text-[13px] leading-5 text-charcoal-soft">
                Ask about your goal, your funnel or what to do next. Answers come from your workspace records.
              </p>
            )}
            <div className={compact ? "flex flex-col gap-1.5" : "flex flex-wrap justify-center gap-2"} aria-label="Suggested first questions">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => send(s)}
                  className={`rounded-lg border border-bark/15 bg-white px-3 text-[13px] text-charcoal transition-colors hover:border-bark/30 ${compact ? "py-2 text-left leading-5" : "h-8"}`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <>
            {messages.map((m) =>
              m.role === "user" ? (
                <div key={m.id} className="flex justify-end">
                  <div className="max-w-[85%] whitespace-pre-wrap rounded-xl rounded-br-sm bg-forest-deep px-3 py-2 text-sm leading-relaxed text-ivory sm:max-w-[75%]">
                    {m.content}
                  </div>
                </div>
              ) : (
                <div key={m.id} className="flex items-start gap-2">
                  <BanyanMark size={22} className="mt-0.5 shrink-0 rounded-sm" />
                  <div className="min-w-0 max-w-[85%] sm:max-w-[75%]">
                    <div className="whitespace-pre-wrap rounded-xl rounded-bl-sm border border-bark/10 bg-white px-3 py-2 text-sm leading-relaxed text-charcoal">
                      {m.content}
                    </div>
                    <p className="mt-1 font-mono text-xs text-muted">
                      {m.isFallback
                        ? `${m.modelLabel ?? "Template fallback"} · not generated copy`
                        : m.modelLabel ?? "Assistant reply"}
                    </p>
                  </div>
                </div>
              )
            )}
            {busy && (
              <div className="flex items-start gap-2" aria-hidden="true">
                <BanyanMark size={22} className="mt-0.5 shrink-0 rounded-sm opacity-60" />
                <div className="rounded-xl rounded-bl-sm border border-bark/10 bg-white px-3 py-2 text-sm text-muted">
                  <span>Reading your records…</span>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {proposals.length > 0 && (
        <div className="mt-3 space-y-2" aria-label="Banyan's proposals waiting for you">
          <p className="text-xs text-muted">Proposed by Banyan · nothing happens until you decide</p>
          {proposals.map((p) => (
            <div key={p.id} className="rounded-lg border border-bark/15 bg-ivory/60 p-3">
              <p className="text-[13px] font-medium text-charcoal">{p.title}</p>
              <p className="mt-1 line-clamp-3 whitespace-pre-wrap text-[13px] leading-5 text-charcoal-soft">
                {proposalPreview(p)}
              </p>
              <div className="mt-2 flex items-center gap-2">
                <Button size="sm" onClick={() => void decide(p.id, "accept")} disabled={deciding === p.id}>
                  <Check size={14} aria-hidden="true" /> {deciding === p.id ? "Saving…" : "Accept"}
                </Button>
                <Button size="sm" variant="ghost" onClick={() => void decide(p.id, "dismiss")} disabled={deciding === p.id}>
                  <X size={14} aria-hidden="true" /> Dismiss
                </Button>
                <span className="ml-auto text-[11px] uppercase tracking-wide text-muted">{p.kind}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {decision && (
        <p className="mt-2 rounded-lg bg-forest-deep/[0.06] px-3 py-2 text-[13px] text-charcoal">
          {decision.text}{" "}
          {decision.href && (
            <Link href={decision.href} className="underline hover:text-forest-deep">
              Open
            </Link>
          )}
        </p>
      )}

      {error && (
        <p role="alert" className="mt-2 rounded-lg bg-clay/[0.06] px-3 py-2 text-[13px] text-clay">
          {error}
        </p>
      )}

      <div className="mt-3">
        <label htmlFor="chat-input" className="sr-only">
          Message Banyan
        </label>
        <Textarea
          id="chat-input"
          rows={2}
          maxLength={MAX_LEN}
          placeholder="Ask about your goal, funnel or next move"
          value={input}
          disabled={busy}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              void send(input);
            }
          }}
          className="resize-none"
        />
        <div className="mt-2 flex items-center justify-between gap-3">
          <p className={`text-xs text-muted ${compact ? "invisible" : ""}`}>
            <kbd className="font-mono">Enter</kbd> sends · <kbd className="font-mono">Shift Enter</kbd> new line ·{" "}
            <span className="num font-mono">
              {input.length.toLocaleString()}/{MAX_LEN.toLocaleString()}
            </span>
          </p>
          <Button onClick={() => void send(input)} disabled={busy || input.trim().length === 0} size="sm">
            <SendHorizonal size={16} aria-hidden="true" /> {busy ? "Thinking…" : "Send"}
          </Button>
        </div>
      </div>
    </Card>
  );
}
