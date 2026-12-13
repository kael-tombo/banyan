import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  MAX_AGE_SECONDS,
  applySocialFlowEvent,
  signSocialFlow,
  verifySocialFlowSignature,
  type SocialFlowWebhookDeps,
  type WaitingPublication,
} from "@/lib/distribution/socialflow/webhook";

const { config, realDeps } = vi.hoisted(() => ({
  config: { SOCIALFLOW_WEBHOOK_SECRET: "" },
  realDeps: { current: null as unknown },
}));
vi.mock("@/lib/env", () => ({ env: config }));
vi.mock("@/lib/distribution/socialflow/webhook-deps", () => ({ socialFlowWebhookDeps: () => realDeps.current }));

import { POST } from "@/app/api/webhooks/socialflow/route";

const SECRET = "s".repeat(32);
const NOW = 1_800_000_000;

function fakeDeps(pubs: WaitingPublication[] = [], workspaces: string[] = []) {
  const handled = new Set<string>();
  return {
    alreadyHandled: vi.fn(async (id: string) => handled.has(id)),
    markHandled: vi.fn(async (id: string) => void handled.add(id)),
    publicationsForPost: vi.fn(async () => pubs),
    attemptNow: vi.fn(async () => true),
    fillUrl: vi.fn(async () => true),
    workspacesForAccount: vi.fn(async () => workspaces),
    noteAccount: vi.fn(async () => {}),
  } satisfies SocialFlowWebhookDeps;
}

describe("SocialFlow signature", () => {
  const body = '{"id":"evt_1"}';
  const sig = signSocialFlow(SECRET, NOW, body);

  it("matches the signature Lite's Sign() produces", () => {
    // Computed independently: printf '1800000000.{"id":"evt_1"}' | openssl dgst -sha256 -hmac ssss…
    expect(sig).toBe("v1=82123eb7c60fd57b1a0630998d0f3a472789de242776154c2daa03d7426ac0e7");
  });

  it("accepts a fresh delivery and refuses a changed body, time, secret or missing header", () => {
    expect(verifySocialFlowSignature(body, String(NOW), sig, SECRET, NOW)).toBe(true);
    expect(verifySocialFlowSignature(body + " ", String(NOW), sig, SECRET, NOW)).toBe(false);
    expect(verifySocialFlowSignature(body, String(NOW + 1), sig, SECRET, NOW)).toBe(false);
    expect(verifySocialFlowSignature(body, String(NOW), sig, "x".repeat(32), NOW)).toBe(false);
    expect(verifySocialFlowSignature(body, null, sig, SECRET, NOW)).toBe(false);
    expect(verifySocialFlowSignature(body, String(NOW), null, SECRET, NOW)).toBe(false);
    expect(verifySocialFlowSignature(body, String(NOW), signSocialFlow("", NOW, body), "", NOW)).toBe(false);
  });

  it("refuses a replay outside the window, in either direction", () => {
    expect(verifySocialFlowSignature(body, String(NOW), sig, SECRET, NOW + MAX_AGE_SECONDS)).toBe(true);
    expect(verifySocialFlowSignature(body, String(NOW), sig, SECRET, NOW + MAX_AGE_SECONDS + 1)).toBe(false);
    expect(verifySocialFlowSignature(body, String(NOW), sig, SECRET, NOW - MAX_AGE_SECONDS - 1)).toBe(false);
  });
});

describe("applying a SocialFlow event", () => {
  const published = { id: "evt_1", type: "social.content.published", data: { post_id: "post_1" } };
  const failed = { ...published, type: "social.content.failed" };

  it("re-reads a waiting publication, once per event id", async () => {
    const deps = fakeDeps([{ id: "p1", status: "scheduled", externalUrl: null }]);
    expect((await applySocialFlowEvent(published, deps)).outcome).toBe("applied");
    expect((await applySocialFlowEvent(published, deps)).outcome).toBe("duplicate");
    expect(deps.attemptNow).toHaveBeenCalledTimes(1);
  });

  it("does not claim to have applied an attempt that did not run", async () => {
    const deps = fakeDeps([{ id: "p1", status: "scheduled", externalUrl: null }]);
    deps.attemptNow.mockResolvedValue(false);
    expect((await applySocialFlowEvent(published, deps)).outcome).toBe("ignored");
  });

  it("only asks for the URL of a post already confirmed without one", async () => {
    const deps = fakeDeps([
      { id: "p1", status: "published", externalUrl: null },
      { id: "p2", status: "published", externalUrl: "https://x.com/a/status/1" },
    ]);
    await applySocialFlowEvent(published, deps);
    expect(deps.fillUrl.mock.calls).toEqual([["p1"]]);
    expect(deps.attemptNow).not.toHaveBeenCalled();
  });

  it("leaves failed, blocked and in-flight publications alone", async () => {
    const deps = fakeDeps(["failed", "blocked", "attempting"].map((status) => ({ id: status, status, externalUrl: null })));
    expect((await applySocialFlowEvent(failed, deps)).outcome).toBe("ignored");
    expect(deps.attemptNow).not.toHaveBeenCalled();
    expect(deps.fillUrl).not.toHaveBeenCalled();
  });

  it("leaves a failed event unrecorded, so its redelivery is applied", async () => {
    const deps = fakeDeps([{ id: "p1", status: "scheduled", externalUrl: null }]);
    deps.attemptNow.mockRejectedValueOnce(new Error("db down"));
    await expect(applySocialFlowEvent(published, deps)).rejects.toThrow("db down");
    expect(deps.markHandled).not.toHaveBeenCalled();
    expect((await applySocialFlowEvent(published, deps)).outcome).toBe("applied");
  });

  it("tells each workspace holding the account what to do, and by when", async () => {
    const deps = fakeDeps([], ["ws1", "ws2"]);
    const data = { account_id: "acc_1", platform: "linkedin", handle: "Ada", token_expires_at: "2026-12-20T23:30:00Z" };
    await applySocialFlowEvent({ id: "evt_2", type: "social.account.expiring", data }, deps);
    expect(deps.workspacesForAccount).toHaveBeenCalledWith("acc_1", "linkedin");
    expect(deps.noteAccount).toHaveBeenCalledTimes(2);
    expect(deps.noteAccount).toHaveBeenCalledWith("ws1", expect.stringMatching(/LinkedIn account Ada stops publishing on Dec 20, 2026.*Reconnect/), expect.anything());
  });

  it("ignores unknown event types and events without an id to look up", async () => {
    const deps = fakeDeps();
    expect((await applySocialFlowEvent({ id: "a", type: "social.other", data: {} }, deps)).outcome).toBe("ignored");
    expect((await applySocialFlowEvent({ id: "b", type: "social.content.published", data: {} }, deps)).outcome).toBe("ignored");
    expect(deps.publicationsForPost).not.toHaveBeenCalled();
  });
});

describe("POST /api/webhooks/socialflow", () => {
  const body = JSON.stringify({ id: "evt_1", type: "social.content.published", data: { post_id: "post_1" } });
  const send = (payload: string, signature?: string) => {
    const ts = Math.floor(Date.now() / 1000);
    return POST(
      new Request("http://localhost/api/webhooks/socialflow", {
        method: "POST",
        body: payload,
        headers: { "x-socialflow-timestamp": String(ts), "x-socialflow-signature": signature ?? signSocialFlow(SECRET, ts, payload) },
      }) as unknown as Parameters<typeof POST>[0],
    );
  };
  let deps: ReturnType<typeof fakeDeps>;
  beforeEach(() => {
    config.SOCIALFLOW_WEBHOOK_SECRET = SECRET;
    realDeps.current = deps = fakeDeps([{ id: "p1", status: "scheduled", externalUrl: null }]);
  });

  it("refuses everything while no secret is set", async () => {
    config.SOCIALFLOW_WEBHOOK_SECRET = "";
    expect((await send(body)).status).toBe(503);
    expect(deps.alreadyHandled).not.toHaveBeenCalled();
  });

  it("refuses a bad signature before touching anything", async () => {
    expect((await send(body, "v1=" + "0".repeat(64))).status).toBe(401);
    expect(deps.alreadyHandled).not.toHaveBeenCalled();
  });

  it("refuses a signed body that is not an event", async () => {
    expect((await send("not json")).status).toBe(400);
    expect((await send('{"type":"x"}')).status).toBe(400);
    expect((await send("null")).status).toBe(400);
  });

  it("applies a signed event, and asks for a retry when applying fails", async () => {
    const ok = await send(body);
    expect(ok.status).toBe(200);
    expect(await ok.json()).toMatchObject({ received: true, outcome: "applied" });
    realDeps.current = deps = fakeDeps([{ id: "p1", status: "scheduled", externalUrl: null }]);
    deps.attemptNow.mockRejectedValue(new Error("db down"));
    vi.spyOn(console, "error").mockImplementationOnce(() => {});
    expect((await send(body)).status).toBe(500);
  });
});
