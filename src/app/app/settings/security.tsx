"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Badge, Button, ErrorNote, Field, Input } from "@/components/ui";

export type SessionRow = { id: string; device: string; signedIn: string; lastSeen: string; current: boolean };

async function call(path: string, method: string, body?: unknown) {
  const res = await fetch(path, { method, ...(body ? { headers: { "content-type": "application/json" }, body: JSON.stringify(body) } : {}) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "That did not work. Try again.");
  return data as { signedOut?: number };
}

const signedOut = (n = 0) => (n === 0 ? "No other device was signed in." : `${n} other session${n === 1 ? " was" : "s were"} signed out.`);

/** US-015: change the password, see where the account is signed in, sign other devices out. */
export function Security({ hasPassword, sessions }: { hasPassword: boolean; sessions: SessionRow[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [sessionError, setSessionError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function run(key: string, setError: (m: string | null) => void, work: () => Promise<string>) {
    setBusy(key);
    setError(null);
    setNotice(null);
    try {
      setNotice(await work());
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(null);
    }
  }

  function changePassword(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    const newPassword = String(data.get("newPassword"));
    if (newPassword !== String(data.get("confirmPassword"))) return setPasswordError("The two new passwords do not match.");
    void run("password", setPasswordError, async () => {
      const res = await call("/api/account/password", "POST", { currentPassword: String(data.get("currentPassword")), newPassword });
      form.reset();
      return `Password changed. ${signedOut(res.signedOut)}`;
    });
  }

  return (
    <div className="grid gap-x-10 gap-y-8 lg:grid-cols-2">
      <section aria-labelledby="password-heading">
        <h3 id="password-heading" className="text-sm font-medium text-charcoal">Password</h3>
        {hasPassword ? (
          <form onSubmit={changePassword} className="mt-3 space-y-4">
            <Field label="Current password" htmlFor="currentPassword">
              <Input id="currentPassword" name="currentPassword" type="password" autoComplete="current-password" required maxLength={200} />
            </Field>
            <Field label="New password" htmlFor="newPassword" hint="At least 8 characters. Changing it signs out your other devices.">
              <Input id="newPassword" name="newPassword" type="password" autoComplete="new-password" required minLength={8} maxLength={200} />
            </Field>
            <Field label="Repeat the new password" htmlFor="confirmPassword">
              <Input id="confirmPassword" name="confirmPassword" type="password" autoComplete="new-password" required minLength={8} maxLength={200} />
            </Field>
            <ErrorNote>{passwordError}</ErrorNote>
            <Button type="submit" disabled={!!busy}>{busy === "password" ? "Changing…" : "Change password"}</Button>
          </form>
        ) : (
          <p className="mt-2 text-sm text-charcoal-soft">
            You sign in through a provider, so there is no password to change. To add one, ask for a link on the{" "}
            <Link href="/forgot-password" className="text-forest">forgot password</Link> page.
          </p>
        )}
      </section>

      <section aria-labelledby="sessions-heading">
        <h3 id="sessions-heading" className="text-sm font-medium text-charcoal">Where you are signed in</h3>
        <ul className="mt-2 divide-y divide-bark/10 text-sm">
          {sessions.map((s) => (
            <li key={s.id} className="flex items-center justify-between gap-4 py-3">
              <span className="min-w-0">
                <span className="text-charcoal">{s.device}</span>
                <span className="block text-xs text-charcoal-soft">Last active: {s.lastSeen}. Signed in: {s.signedIn}.</span>
              </span>
              {s.current ? (
                <Badge variant="forest">This device</Badge>
              ) : (
                <button
                  type="button"
                  disabled={!!busy}
                  aria-label={`Sign out ${s.device}, last active ${s.lastSeen}`}
                  onClick={() => run(s.id, setSessionError, async () => { await call(`/api/account/sessions/${s.id}`, "DELETE"); return `${s.device} was signed out.`; })}
                  className="shrink-0 text-[13px] text-charcoal-soft hover:text-clay disabled:opacity-50"
                >
                  {busy === s.id ? "Signing out…" : "Sign out"}
                </button>
              )}
            </li>
          ))}
        </ul>
        <ErrorNote>{sessionError}</ErrorNote>
        {sessions.some((s) => !s.current) && (
          <Button className="mt-3" variant="secondary" size="sm" disabled={!!busy} onClick={() => run("all", setSessionError, async () => signedOut((await call("/api/account/sessions", "DELETE")).signedOut))}>
            {busy === "all" ? "Signing out…" : "Sign out all other devices"}
          </Button>
        )}
      </section>
      <p role="status" className="text-sm text-moss lg:col-span-2">{notice}</p>
    </div>
  );
}
