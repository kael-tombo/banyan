/**
 * US-075 — every mandatory failure scenario (brief §21) in one place.
 *
 * Each scenario is triggered for real: the real SocialFlow adapter and model
 * router talk HTTP to a local server that misbehaves on request, against a real
 * Postgres. Each asserts three things: the state that was stored, the words the
 * founder reads, and that nothing happened twice.
 *
 *   npx tsx --env-file=.env scripts/failure-paths-check.ts
 *
 * Creates throwaway workspaces and deletes them. Takes about 30 s: one scenario
 * waits out a real publishing timeout.
 */
import { spawnSync } from "node:child_process";
import http from "node:http";
import type net from "node:net";

const DB_DOWN_FLAG = "--database-down";

/** Child process: the health endpoint with a database nobody listens on. */
async function databaseDown() {
  const { GET } = await import("@/app/api/health/route");
  const { NextRequest } = await import("next/server");
  const res = await GET(new NextRequest("http://localhost/api/health"));
  console.log(`RESULT ${JSON.stringify({ status: res.status, body: await res.json() })}`);
  process.exit(0);
}

type Mode = "ok" | "outage" | "revoked" | "unsupported" | "rate-limited" | "hang";

async function main() {
  // ── A server that is SocialFlow and the model provider, and fails on request ──
  let mode: Mode = "ok";
  const posts = new Map<string, { id: string; status: string; url: string }>();
  let modelCalls = 0;
  let onModelCall: (() => Promise<unknown>) | null = null;
  const server = http.createServer((req, res) => {
    let raw = "";
    req.on("data", (c: Buffer) => (raw += c));
    req.on("end", () => {
      const reply = (status: number, body: unknown, headers: Record<string, string> = {}) => {
        res.writeHead(status, { "content-type": "application/json", ...headers });
        res.end(JSON.stringify(body));
      };
      const error = (status: number, code: string, message: string, headers = {}) => reply(status, { error: { code, message } }, headers);
      const url = req.url ?? "";
      if (url.startsWith("/model")) {
        modelCalls++;
        const answer = () => error(503, "overloaded", "model is down");
        if (!onModelCall) return answer();
        const hook = onModelCall;
        onModelCall = null;
        return void hook().then(answer, answer);
      }
      if (mode === "outage") return error(503, "provider_unavailable", "maintenance");
      if (mode === "revoked") return error(401, "auth_failed", "the account authorization was revoked");
      if (url === "/v1/posts" && req.method === "POST") {
        if (mode === "unsupported") return error(422, "unsupported_format", "polls cannot be published");
        if (mode === "rate-limited") return error(429, "rate_limited", "slow down", { "retry-after": "600" });
        const key = String(req.headers["idempotency-key"]);
        const post = posts.get(key) ?? { id: `post-${posts.size + 1}`, status: "published", url: `https://x.com/i/web/status/${posts.size + 1}` };
        posts.set(key, post);
        if (mode === "hang") return; // accepted, but the answer never arrives
        return reply(200, post);
      }
      const known = [...posts.values()].find((p) => url === `/v1/posts/${p.id}`);
      return known ? reply(200, known) : error(404, "not_found", "no such post");
    });
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  const base = `http://127.0.0.1:${(server.address() as net.AddressInfo).port}`;
  Object.assign(process.env, {
    SOCIALFLOW_API_URL: base, SOCIALFLOW_VERIFIED: "true", SOCIALFLOW_ALLOW_PRIVATE_NETWORK: "true", SOCIALFLOW_TRANSPORT: "rest",
    AI_PROVIDER: "openai", OPENAI_API_KEY: "failure-check", OPENAI_BASE_URL: `${base}/model`, OPENAI_MODEL: "failure-check",
    // Inline work only: a queue would hand these throwaway rows to a running worker.
    REDIS_URL: "", AGENT_RUNTIME: "direct",
  });

  // Imported after the environment is set, because src/lib/env.ts reads it once.
  const { prisma } = await import("@/lib/db");
  const { encryptSecret } = await import("@/lib/crypto");
  const { startAnalysis, getAnalysis } = await import("@/lib/product/analysis-runner");
  const { routeComplete } = await import("@/lib/model/router");
  const { attemptPublication, executePublication, processDueSchedule } = await import("@/lib/publishing/publish");
  const { getNotifications, markNotificationsRead } = await import("@/lib/notifications/service");
  const { describePublication } = await import("@/lib/publishing/plain-state");
  const { applyCampaignAction } = await import("@/lib/campaign/lifecycle-service");
  const { writeDraftsFromStrategy } = await import("@/lib/content/from-strategy");
  const { getBalance, reserveCredits, finalizeReservation, InsufficientCreditsError } = await import("@/lib/credits/service");

  let failures = 0;
  const check = (ok: boolean, label: string, detail = "") => {
    console.log(`${ok ? "PASS" : "FAIL"}: ${label}${detail ? ` — ${detail}` : ""}`);
    if (!ok) failures++;
  };
  const scenario = (name: string) => console.log(`\n${name}`);

  const stamp = Date.now();
  const user = await prisma.user.create({ data: { email: `failures-${stamp}@check.local`, name: "Failure Check", emailVerifiedAt: new Date() } });
  const bystander = await prisma.user.create({ data: { email: `failures-b-${stamp}@check.local`, name: "Second Person" } });
  const slugs = [`failures-${stamp}`, `failures-other-${stamp}`];
  const [ws, other] = await Promise.all(
    slugs.map((slug) => prisma.workspace.create({ data: { name: slug, slug, organization: { create: { name: slug, slug } } } })),
  );

  try {
    await prisma.membership.create({ data: { userId: user.id, workspaceId: ws.id, role: "owner" } });
    const conn = await prisma.channelConnection.create({
      data: { workspaceId: ws.id, channel: "x", adapter: "socialflow", label: "SocialFlow", configEncrypted: encryptSecret(JSON.stringify({ apiKey: "k" })), status: "verified" },
    });
    const approved = (title: string) =>
      prisma.contentItem.create({ data: { workspaceId: ws.id, channel: "x", format: "single", title, body: `${title}.`, status: "approved", approvedById: user.id, approvedAt: new Date() } });
    const publish = async (title: string) => {
      const item = await approved(title);
      const result = await attemptPublication({ contentItemId: item.id, workspaceId: ws.id, connectionId: conn.id, mode: "now" });
      return { item, result, ...(await read(item.id)) };
    };
    const read = async (contentItemId: string) => {
      const pubs = await prisma.publication.findMany({ where: { contentItemId } });
      return { pubs, pub: pubs[0], plain: describePublication(pubs[0]), content: (await prisma.contentItem.findUniqueOrThrow({ where: { id: contentItemId } })).status };
    };
    const due = (id: string) => prisma.publication.update({ where: { id }, data: { scheduledFor: new Date(Date.now() - 1000) } });

    scenario("Invalid URL");
    const invalid = await startAnalysis(ws.id, "ftp://not-a-website");
    check(!invalid.ok && invalid.status === 400 && invalid.message.length > 10, "refused with a reason", invalid.ok ? "" : invalid.message);
    check((await prisma.productAnalysis.count({ where: { workspaceId: ws.id } })) === 0, "nothing is stored for it");

    scenario("Website unavailable");
    const down = await startAnalysis(ws.id, "https://banyan-failure-check.invalid");
    const analysis = down.ok ? await getAnalysis(ws.id, down.analysisId) : null;
    check(analysis?.status === "failed" && analysis.error?.code === "unreachable" && analysis.result === null, "ends failed, with no invented profile", analysis?.status);
    check(/yourself|try again/i.test(analysis?.error?.message ?? ""), "the message gives a next step", analysis?.error?.message ?? "");

    scenario("AI provider unavailable");
    const ai = await routeComplete({ workspaceId: ws.id, purpose: "content_draft", system: "s", user: "u", maxTokens: 100 });
    check(ai.usage.isFallback && /live model failed/i.test(ai.usage.label), "the draft is labelled as a template, with the reason", ai.usage.label);
    const calls = await prisma.modelCall.findMany({ where: { workspaceId: ws.id } });
    check(modelCalls >= 1 && calls.filter((c) => !c.ok).length === modelCalls, "every failed call is in the ledger", `${modelCalls} failed call(s)`);

    scenario("SocialFlow.ai unavailable");
    mode = "outage";
    const outage = await publish("Outage");
    check(outage.result.status === "retry_scheduled" && outage.pub.status === "scheduled" && outage.content === "scheduled", "a retry is scheduled; nothing is marked published", outage.pub.status);
    check(outage.plain.label === "Retrying" && /did not go through/.test(outage.plain.detail), "the founder reads that it is retrying", outage.plain.detail);
    mode = "ok";
    await due(outage.pub.id);
    await executePublication(outage.pub.id);
    const recovered = await read(outage.item.id);
    check(recovered.pub.status === "published" && recovered.pubs.length === 1 && Boolean(recovered.pub.externalUrl), "once it is back, the same publication goes out once", recovered.pub.externalUrl ?? "");

    scenario("Revoked authorization");
    mode = "revoked";
    const revoked = await publish("Revoked");
    check(revoked.pub.status === "failed" && revoked.pub.attempts === 1 && revoked.content === "failed", "fails at once, without pointless retries");
    check(revoked.plain.next.kind === "reconnect", "the founder is told to reconnect the account", revoked.plain.label);

    const note = async (userId = user.id) => (await getNotifications(ws, userId)).filter((n) => n.key === `failed:${revoked.item.id}`);
    const [first] = await note();
    check(first?.unread === true && first.href === `/app/content/${revoked.item.id}`, "a notification links to the failed post (US-072)", first?.title);
    await markNotificationsRead(ws, user.id, [first.key, "made-up-key"]);
    check((await note())[0]?.unread === false && (await note(bystander.id))[0]?.unread === true, "reading it is remembered, for that person only");
    check((await prisma.notificationRead.count({ where: { workspaceId: ws.id } })) === 1, "only real notifications are stored as read");
    const log = await prisma.activityEvent.findMany({ where: { workspaceId: ws.id, meta: { contains: revoked.item.id } }, orderBy: { createdAt: "asc" } });
    check(log.map((e) => e.type).join() === "publication_attempt,publication_failed", "the audit log holds the attempt and its result (US-065)", log.map((e) => e.type).join());

    scenario("Unsupported format");
    mode = "unsupported";
    const unsupported = await publish("Unsupported");
    check(unsupported.pub.status === "failed" && unsupported.pub.attempts === 1, "fails at once, without pointless retries");
    check(/polls cannot be published\. Nothing went out/.test(unsupported.plain.detail), "the founder reads the platform's reason", unsupported.plain.detail);

    scenario("Rate limit");
    mode = "rate-limited";
    const limited = await publish("Rate limited");
    const waitMin = ((limited.pub.scheduledFor?.getTime() ?? 0) - Date.now()) / 60_000;
    check(limited.pub.status === "scheduled" && waitMin > 9.9, "waits at least as long as the provider asked (10 min)", `${waitMin.toFixed(1)} min`);
    check(limited.plain.label === "Retrying", "the founder reads that it is retrying", limited.plain.detail);

    scenario("Publishing timeout");
    mode = "hang";
    const before = posts.size;
    const timedOut = await publish("Timeout");
    check(timedOut.pub.status === "scheduled" && /timed out/i.test(timedOut.pub.lastError ?? ""), "an answer that never comes is a retry, not a success", timedOut.pub.lastError ?? "");
    mode = "ok";
    await due(timedOut.pub.id);
    await executePublication(timedOut.pub.id);
    const afterTimeout = await read(timedOut.item.id);
    check(afterTimeout.pub.status === "published" && posts.size === before + 1, "the retry finds the post that did go out, instead of posting again", `${posts.size - before} post`);

    scenario("Duplicate publish");
    const twice = await approved("Twice");
    const count = posts.size;
    const go = () => attemptPublication({ contentItemId: twice.id, workspaceId: ws.id, connectionId: conn.id, mode: "now" });
    const clicks = await Promise.allSettled([go(), go()]);
    const loser = clicks.find((c) => c.status === "fulfilled" && !c.value.ok);
    check(clicks.every((c) => c.status === "fulfilled") && Boolean(loser), "the second click gets an answer, not an error", loser?.status === "fulfilled" ? loser.value.message : "rejected");
    const third = await go();
    const dup = await read(twice.id);
    check(posts.size === count + 1 && dup.pubs.length === 1, "two clicks at once send one post", `${posts.size - count} post, ${dup.pubs.length} publication`);
    check(!third.ok && /already published/i.test(third.message), "a later click is told it is already published", third.message);

    scenario("Scheduled post");
    const later = await approved("Later");
    const scheduled = await attemptPublication({ contentItemId: later.id, workspaceId: ws.id, connectionId: conn.id, mode: "schedule", scheduledFor: new Date(Date.now() + 3600_000) });
    await executePublication(scheduled.publicationId!);
    check((await read(later.id)).pub.status === "scheduled", "does not go out early");
    await due(scheduled.publicationId!);
    await processDueSchedule();
    check((await read(later.id)).content === "published", "goes out when it is due");

    scenario("Paused and cancelled campaign");
    const campaignData = { workspaceId: ws.id, objective: "o", targetAudience: "t", keyMessage: "k", cta: "c", successMetric: "s", lifecycle: "approved" };
    const camp = await prisma.campaign.create({ data: { ...campaignData, name: "Held" } });
    const inCampaign = async (title: string) => {
      const item = await approved(title);
      await prisma.contentItem.update({ where: { id: item.id }, data: { campaignId: camp.id } });
      const r = await attemptPublication({ contentItemId: item.id, workspaceId: ws.id, connectionId: conn.id, mode: "schedule", scheduledFor: new Date(Date.now() + 3600_000) });
      return { id: item.id, publicationId: r.publicationId! };
    };
    const heldPost = await inCampaign("Held post");
    await applyCampaignAction(ws.id, camp.id, "pause");
    await due(heldPost.publicationId);
    const sentBefore = posts.size;
    await executePublication(heldPost.publicationId);
    await processDueSchedule();
    const held = await read(heldPost.id);
    check(posts.size === sentBefore && held.pub.status === "scheduled" && held.pub.attempts === 0, "a due post in a paused campaign does not go out, and no attempt is counted");
    await applyCampaignAction(ws.id, camp.id, "resume");
    await processDueSchedule();
    check((await read(heldPost.id)).content === "published" && posts.size === sentBefore + 1, "it goes out once after the campaign is resumed");
    const dropped = await inCampaign("Dropped post");
    await applyCampaignAction(ws.id, camp.id, "cancel");
    await due(dropped.publicationId);
    await processDueSchedule();
    const after = await read(dropped.id);
    check(after.pub.status === "blocked" && after.content === "approved" && posts.size === sentBefore + 1, "cancelling takes scheduled posts off the calendar, back to Approved");

    // Drafts being written when the campaign is cancelled: the run stops and returns its credits.
    await prisma.productProfile.create({ data: { workspaceId: ws.id, name: "Acme", description: "Invoices for freelancers.", stage: "launched", problem: "Invoices take too long.", valueProp: "Send one in a minute." } });
    const strategyBody = { channels: [{ channel: "x", priority: 1, rationale: "r", formats: ["single", "update", "discussion"], cites: ["F1"], publishing: "export", scheduling: false }], messaging_angles: [{ angle: "Fast invoices" }], objectives: ["o"], frequency: [{ channel: "x", posts_per_week: 3 }], kpis: [], assumptions: [], labelled_as: "hypothesis" };
    const newStrategy = (version: number) => prisma.strategy.create({ data: { workspaceId: ws.id, version, status: "approved", body: JSON.stringify(strategyBody), method: "template", facts: "[]", objective: "o", profileVersion: 1 } });
    const toStop = await newStrategy(1);
    const held0 = await getBalance(ws.id);
    onModelCall = async () => {
      const c = await prisma.campaign.findUniqueOrThrow({ where: { strategyId: toStop.id } });
      check((await getBalance(ws.id)).reserved > held0.reserved, "credits are held while drafts are written");
      await applyCampaignAction(ws.id, c.id, "cancel");
    };
    const run = await writeDraftsFromStrategy(ws.id, { strategyId: toStop.id });
    const returned = await getBalance(ws.id);
    check(run.created.length === 1 && /cancelled/.test(run.stopped ?? ""), "cancelling mid-run stops after the draft being written", `${run.created.length} of 3 drafts`);
    check(returned.available === held0.available && returned.reserved === held0.reserved, "the credits it held come back");

    const second = await newStrategy(2);
    const key = `drafts:${second.id}:n0`;
    await reserveCredits(ws.id, 4, key);
    await finalizeReservation(ws.id, key, 0); // a run that failed before its first draft
    await writeDraftsFromStrategy(ws.id, { strategyId: second.id });
    const retryHold = await prisma.creditEntry.findFirst({ where: { workspaceId: ws.id, kind: "reserve", idempotencyKey: `${key}:r1` } });
    check(retryHold !== null && (await getBalance(ws.id)).reserved === held0.reserved, "retrying a run that failed before its first draft holds credits again");

    scenario("Insufficient credits");
    const start = await getBalance(ws.id);
    const short = await reserveCredits(ws.id, start.available + 1, `short-${stamp}`).then(() => null, (e: unknown) => e);
    const unchanged = await getBalance(ws.id);
    check(short instanceof InsufficientCreditsError && short.message.includes(String(start.available)), "refused, saying what is available", short instanceof Error ? short.message : "");
    check(unchanged.available === start.available && unchanged.reserved === start.reserved, "the balance does not move");

    scenario("Concurrent reservations");
    const most = Math.floor(start.available / 2) + 1;
    const race = await Promise.allSettled(["a", "b"].map((k) => reserveCredits(ws.id, most, `race-${k}-${stamp}`)));
    const end = await getBalance(ws.id);
    check(race.filter((r) => r.status === "fulfilled").length === 1, "two holds that do not both fit: one wins");
    check(end.available === start.available - most && end.available >= 0, "the balance never goes below zero", `${end.available} left`);

    scenario("Unauthorized workspace access");
    const mine = await approved("Mine");
    const foreign = await attemptPublication({ contentItemId: mine.id, workspaceId: other.id, connectionId: conn.id, mode: "now" });
    check(!foreign.ok && foreign.message === "Content not found.", "another workspace cannot publish it, or learn that it exists", foreign.message);
    check((await prisma.publication.count({ where: { contentItemId: mine.id } })) === 0, "no publication is created");
    check(!down.ok || (await getAnalysis(other.id, down.analysisId)) === null, "another workspace cannot read the analysis");
  } finally {
    await prisma.workspace.deleteMany({ where: { id: { in: [ws.id, other.id] } } });
    await prisma.organization.deleteMany({ where: { slug: { in: slugs } } });
    await prisma.user.deleteMany({ where: { id: { in: [user.id, bystander.id] } } });
    await prisma.$disconnect();
    server.closeAllConnections();
    server.close();
  }

  scenario("Database connection failure");
  const password = "hunter2-must-not-leak";
  const child = spawnSync(process.execPath, [...process.execArgv, __filename, DB_DOWN_FLAG], {
    env: { ...process.env, DATABASE_URL: `postgresql://banyan:${password}@127.0.0.1:1/banyan?connect_timeout=3` },
    encoding: "utf8",
    timeout: 60_000,
  });
  const line = child.stdout.split("\n").find((l) => l.startsWith("RESULT "));
  const health = line ? (JSON.parse(line.slice(7)) as { status: number; body: { ok: boolean; db: { reachable: boolean; error?: string } } }) : null;
  check(health?.status === 503 && health.body.ok === false && health.body.db.reachable === false, "the health check answers 503 and names the database", health ? "" : child.stderr.slice(-400));
  check(Boolean(health?.body.db.error) && !JSON.stringify(health).includes(password), "its message says why, without the password");

  console.log(failures === 0 ? "\nAll failure-path checks passed." : `\n${failures} check(s) failed.`);
  process.exitCode = failures ? 1 : 0;
}

(process.argv.includes(DB_DOWN_FLAG) ? databaseDown() : main()).catch((err) => {
  console.error(err);
  process.exit(1);
});
