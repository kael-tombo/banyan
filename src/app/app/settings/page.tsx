import type { Metadata } from "next";
import Link from "next/link";
import { requireWorkspaceServer } from "@/lib/workspace";
import { PageHeader, Card, Badge } from "@/components/ui";
import { CHANNEL_META, isChannel } from "@/lib/formats";
import { Suspense } from "react";
import { prisma } from "@/lib/db";
import { settingsProviders } from "@/lib/auth/oauth/server";
import { isProviderId } from "@/lib/auth/oauth/providers";
import { listSessions } from "@/lib/auth/account-security";
import { readSessionToken } from "@/lib/auth/session";
import { formatDayInZone } from "@/lib/time-zone";
import { Security } from "./security";
import { SignInMethods, type LinkedAccount } from "./sign-in-methods";
import { AssistantTokens } from "./assistant-tokens";
import { listApiTokens } from "@/lib/api-tokens";
import { env } from "@/lib/env";
import { EmailPreferences } from "./email-preferences";
import { parseEmailPrefs } from "@/lib/email/preferences";
import { emailConfigured } from "@/lib/email/transport";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const ctx = await requireWorkspaceServer();
  const channels = JSON.parse(ctx.profile?.channels || "[]") as string[];
  const linked = await prisma.oAuthAccount.findMany({ where: { userId: ctx.user.id }, orderBy: { createdAt: "asc" } });
  const sessions = await listSessions(ctx.user.id, (await readSessionToken()) ?? "");
  const day = (iso: string) => formatDayInZone(new Date(iso), ctx.workspace.timeZone);
  const accounts: LinkedAccount[] = linked.flatMap((a) =>
    isProviderId(a.provider) ? [{ id: a.id, provider: a.provider, email: a.email, displayName: a.displayName, lastUsedAt: a.lastUsedAt?.toISOString() ?? null }] : [],
  );

  return (
    <>
      <PageHeader
        title="Settings"
        description="Account, workspace, and operational details. Secrets are never shown here — third-party credentials are stored encrypted and only ever sent from the server."
      />

      {/* The page is long: let people jump to the section they came for. */}
      <nav aria-label="Settings sections" className="mb-6 flex flex-wrap gap-x-4 gap-y-2 border-b border-bark/10 pb-3 text-[13px]">
        {[
          ["#account", "Account"],
          ["#security", "Security"],
          ["#workspace", "Workspace"],
          ["#email", "Email"],
          ["#assistant", "AI assistant"],
          ["#channels", "Channels"],
          ["#publishing", "Publishing worker"],
          ["#legal", "Legal"],
        ].map(([href, label]) => (
          <a key={href} href={href} className="text-charcoal-soft underline-offset-4 hover:text-forest hover:underline">
            {label}
          </a>
        ))}
      </nav>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card id="account" className="scroll-mt-20">
          <h2 className="mb-3 font-medium text-charcoal">Account</h2>
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-charcoal-soft">Name</dt>
              <dd className="text-charcoal">{ctx.user.name}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-charcoal-soft">Email</dt>
              <dd className="truncate text-charcoal">{ctx.user.email}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-charcoal-soft">Onboarding</dt>
              <dd>
                {ctx.user.onboardingCompletedAt ? (
                  <Badge variant="forest">completed</Badge>
                ) : (
                  <Link href="/onboarding" className="text-forest">finish onboarding</Link>
                )}
              </dd>
            </div>
          </dl>
        </Card>

        <Card id="workspace" className="scroll-mt-20">
          <h2 className="mb-3 font-medium text-charcoal">Workspace</h2>
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-charcoal-soft">Name</dt>
              <dd className="text-charcoal">{ctx.workspace.name}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-charcoal-soft">Slug</dt>
              <dd className="text-charcoal">{ctx.workspace.slug}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-charcoal-soft">Role</dt>
              <dd className="text-charcoal">{ctx.membership.role}</dd>
            </div>
            {ctx.workspace.isSelf && (
              <div className="flex justify-between gap-4">
                <dt className="text-charcoal-soft">Type</dt>
                <dd><Badge variant="sage">Banyan self-distribution</Badge></dd>
              </div>
            )}
          </dl>
          <p className="mt-3 text-xs text-charcoal-soft">
            Product profile, audience and distribution goal live in <Link href="/app/workspace" className="text-forest">Workspace</Link>.
          </p>
        </Card>
      </div>

      <Suspense>
        <SignInMethods hasPassword={Boolean(ctx.user.passwordHash)} accounts={accounts} providers={settingsProviders(accounts.map((a) => a.provider))} />
      </Suspense>

      <Card className="mt-6 scroll-mt-20" id="security">
        <h2 className="mb-4 font-medium text-charcoal">Security</h2>
        <Security
          hasPassword={Boolean(ctx.user.passwordHash)}
          sessions={sessions.map((s) => ({ id: s.id, device: s.device, current: s.current, signedIn: day(s.createdAt), lastSeen: s.current ? "now" : day(s.lastSeenAt) }))}
        />
      </Card>

      <Card className="mt-6 scroll-mt-20" id="email">
        <h2 className="mb-2 font-medium text-charcoal">Email</h2>
        <EmailPreferences initial={parseEmailPrefs(ctx.user.emailPrefs)} emailConfigured={emailConfigured()} />
      </Card>

      <Card className="mt-6 scroll-mt-20" id="channels">
        <h2 className="mb-2 font-medium text-charcoal">Selected channels</h2>
        <div className="flex flex-wrap gap-2">
          {channels.length ? (
            channels.map((c) => (
              <Badge key={c} variant="warm">
                {isChannel(c) ? CHANNEL_META[c].label : c}
              </Badge>
            ))
          ) : (
            <span className="text-sm text-charcoal-soft">None selected yet — choose channels in Workspace.</span>
          )}
        </div>
      </Card>

      <Card className="mt-6 scroll-mt-20" id="assistant">
        <h2 className="mb-2 font-medium text-charcoal">Connect an AI assistant (MCP)</h2>
        <AssistantTokens
          mcpUrl={`${env.NEXT_PUBLIC_APP_URL.replace(/\/$/, "")}/api/mcp`}
          initial={(await listApiTokens(ctx.workspace.id, ctx.user.id)).map((t) => ({ ...t, createdAt: t.createdAt.toISOString(), lastUsedAt: t.lastUsedAt?.toISOString() ?? null }))}
        />
      </Card>

      <Card className="mt-6 scroll-mt-20" id="publishing">
        <h2 className="mb-2 font-medium text-charcoal">Publishing worker</h2>
        <p className="text-sm text-charcoal-soft">
          Scheduled publications are attempted by a worker endpoint,
          <code className="mx-1">POST /api/worker/tick</code>, protected by <code>WORKER_SECRET</code>. Run it in-process
          with <code className="mx-1">npm run worker</code>, or point a cron job at the endpoint with an
          <code className="mx-1">Authorization: Bearer &lt;WORKER_SECRET&gt;</code> header. Until a channel connection is
          configured, attempts are recorded as <Badge variant="clay">blocked</Badge> with actionable messaging instead of
          failing silently.
        </p>
      </Card>

      <Card className="mt-6 scroll-mt-20" id="legal">
        <h2 className="mb-2 font-medium text-charcoal">Legal</h2>
        <p className="text-sm text-charcoal-soft">
          <Link href="/privacy" className="text-forest">Privacy</Link>
          <span className="mx-2">·</span>
          <Link href="/terms" className="text-forest">Terms</Link>
        </p>
      </Card>
    </>
  );
}
