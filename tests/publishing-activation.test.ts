import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * The last onboarding stage is "first publication". A founder-confirmed manual
 * publication is a real distribution action, so it completes activation just
 * like a provider-confirmed one.
 */

vi.mock("@/lib/db", () => {
  const prisma = {
    contentItem: { findUnique: vi.fn(), update: vi.fn() },
    publication: { create: vi.fn() },
    $transaction: (fn: (tx: unknown) => unknown) => fn(prisma),
  };
  return { prisma };
});
vi.mock("@/lib/activity", () => ({ recordActivity: vi.fn(async () => {}) }));
vi.mock("@/lib/onboarding/progress", () => ({ markStage: vi.fn(async () => {}) }));
vi.mock("@/lib/campaign/lifecycle-service", () => ({ syncCampaignLifecycle: vi.fn(async () => {}) }));
vi.mock("@/lib/distribution/providers", () => ({
  providerFor: vi.fn(() => null),
  credentialsFromConnection: vi.fn(() => ({})),
  EXPORT_MODE_MESSAGE: "Export mode.",
}));
vi.mock("@/lib/publishing/status-sync", () => ({
  checkPriorAttempts: vi.fn(),
  syncAcceptedPost: vi.fn(),
}));
vi.mock("@/lib/queue/jobs", () => ({ enqueuePublicationAttempt: vi.fn(async () => ({ queued: false })) }));
vi.mock("@/lib/auth/verification", () => ({
  VERIFY_FIRST_MESSAGE: "Verify your email first.",
  workspacePublishingBlocked: vi.fn(async () => false),
}));

const { recordManualPublication } = await import("@/lib/publishing/publish");
const { markStage } = await import("@/lib/onboarding/progress");
const { prisma } = await import("@/lib/db");

beforeEach(() => {
  vi.clearAllMocks();
});

describe("activation onboarding stage", () => {
  it("completes when the founder records a manual publication", async () => {
    vi.mocked(prisma.contentItem.findUnique)
      .mockResolvedValueOnce({
        id: "content_1",
        workspaceId: "ws_1",
        status: "approved",
        approvedById: "user_1",
        title: "Launch post",
        body: "Banyan is live.",
        channel: "x",
        publications: [],
      } as never)
      .mockResolvedValueOnce({ campaignId: null } as never);
    vi.mocked(prisma.publication.create).mockResolvedValue({ id: "pub_1" } as never);
    vi.mocked(prisma.contentItem.update).mockResolvedValue({} as never);

    const result = await recordManualPublication({ contentItemId: "content_1", workspaceId: "ws_1", url: "https://x.com/founder/status/1" });

    expect(result).toEqual({ ok: true, message: "Manual publication recorded." });
    expect(prisma.publication.create).toHaveBeenCalledWith({ data: expect.objectContaining({ manual: true, status: "published" }) });
    expect(markStage).toHaveBeenCalledWith("ws_1", "activation", "done");
  });
});
