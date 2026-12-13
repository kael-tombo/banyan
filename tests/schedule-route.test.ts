import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

/**
 * Scheduling from the editor must create a publication: the worker delivers
 * publications, so a post only marked "scheduled" would never go out.
 */
const { ctx, state } = vi.hoisted(() => ({
  ctx: { user: { id: "u1" }, workspace: { id: "ws1", timeZone: "Africa/Nairobi" }, membership: { role: "owner" } },
  state: { provider: true, status: "approved", unverified: false },
}));
vi.mock("@/lib/api-utils", async (original) => ({ ...(await original<typeof import("@/lib/api-utils")>()), requireWorkspace: vi.fn(async () => ctx) }));
vi.mock("@/lib/db", () => ({
  prisma: {
    contentItem: {
      findFirst: vi.fn(async () => ({ id: "c1", channel: "linkedin", status: state.status, publications: [] })),
      findUniqueOrThrow: vi.fn(async () => ({ id: "c1", status: "scheduled" })),
      update: vi.fn(),
    },
    channelConnection: { findMany: vi.fn(async () => [{ id: "conn1", adapter: "socialflow" }]) },
  },
}));
vi.mock("@/lib/auth/email-flows", () => ({ verificationRequired: () => state.unverified, VERIFY_FIRST_MESSAGE: "Confirm your email first." }));
vi.mock("@/lib/distribution/providers", () => ({ providerFor: () => (state.provider ? {} : null), EXPORT_MODE_MESSAGE: "Export it instead." }));
vi.mock("@/lib/publishing/status-sync", () => ({ cancelPendingPublication: vi.fn() }));
vi.mock("@/lib/campaign/lifecycle-service", () => ({ syncCampaignLifecycle: vi.fn() }));
vi.mock("@/lib/publishing/publish", () => ({
  UNUSABLE_CONNECTION_STATUSES: ["error", "removed"],
  attemptPublication: vi.fn(async () => ({ ok: true, status: "scheduled", message: "ok", publicationId: "p1" })),
}));

const { POST } = await import("@/app/api/content/[id]/schedule/route");
const { attemptPublication } = await import("@/lib/publishing/publish");

const send = (scheduledFor: string) =>
  POST(
    new NextRequest("http://localhost/api/content/c1/schedule", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ scheduledFor }) }),
    { params: Promise.resolve({ id: "c1" }) },
  );

beforeEach(() => {
  vi.clearAllMocks();
  Object.assign(state, { provider: true, status: "approved", unverified: false });
});

describe("POST /api/content/:id/schedule", () => {
  it("creates the publication the worker will deliver, and confirms the time in the workspace's zone", async () => {
    const res = await send("2099-12-14T06:00:00.000Z");
    expect(res.status).toBe(200);
    expect(attemptPublication).toHaveBeenCalledWith({
      contentItemId: "c1", workspaceId: "ws1", connectionId: "conn1", mode: "schedule", scheduledFor: new Date("2099-12-14T06:00:00.000Z"),
    });
    expect((await res.json()).message).toBe("Scheduled for 14 Dec 2099, 09:00 (Africa/Nairobi).");
  });

  it("refuses now, not at the scheduled hour, when nothing could send it", async () => {
    state.provider = false;
    const res = await send("2099-12-14T06:00:00.000Z");
    expect(res.status).toBe(409);
    expect(await res.json()).toMatchObject({ code: "export_mode" });
    expect(attemptPublication).not.toHaveBeenCalled();
  });

  it("refuses a past time, unapproved content and an unconfirmed address", async () => {
    expect((await send("2020-01-01T00:00:00.000Z")).status).toBe(400);
    state.status = "draft";
    expect((await send("2099-12-14T06:00:00.000Z")).status).toBe(400);
    Object.assign(state, { status: "approved", unverified: true });
    expect((await send("2099-12-14T06:00:00.000Z")).status).toBe(403);
    expect(attemptPublication).not.toHaveBeenCalled();
  });
});
