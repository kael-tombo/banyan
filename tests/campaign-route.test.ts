import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

/**
 * Creating the first campaign completes the onboarding `first_campaign` stage.
 * The campaign is still a draft; the stage records that the founder did the
 * action, not that the campaign was approved or published.
 */

const ctx = {
  user: { id: "user_1" },
  workspace: { id: "ws_1" },
  membership: { role: "owner" },
};

vi.mock("@/lib/api-utils", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api-utils")>();
  return { ...actual, requireWorkspace: vi.fn(async () => ctx) };
});

vi.mock("@/lib/db", () => ({
  prisma: {
    campaign: {
      create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => ({
        id: "camp_1",
        createdAt: new Date("2026-11-01T00:00:00.000Z"),
        updatedAt: new Date("2026-11-01T00:00:00.000Z"),
        ...data,
      })),
    },
  },
}));

vi.mock("@/lib/activity", () => ({ recordActivity: vi.fn(async () => {}) }));
vi.mock("@/lib/onboarding/progress", () => ({ markStage: vi.fn(async () => {}) }));

const { POST } = await import("@/app/api/campaigns/route");
const { markStage } = await import("@/lib/onboarding/progress");
const { prisma } = await import("@/lib/db");

const body = {
  name: "First 50 signups",
  objective: "Reach 50 signups with solo founders",
  targetAudience: "Solo founders shipping their first product",
  keyMessage: "Distribution is a system, not a pile of posts.",
  evidence: "Private beta at banyan.ai.",
  cta: "Start your first cycle",
  channels: ["x", "linkedin"],
  formats: ["single", "problem_solution"],
  schedule: { cadence: "3 posts over 2 weeks" },
  successMetric: "50 signups attributed to tracked links",
};

beforeEach(() => {
  vi.clearAllMocks();
});

describe("POST /api/campaigns onboarding stage", () => {
  it("marks first_campaign done when the draft campaign is created", async () => {
    const res = await POST(
      new NextRequest("http://localhost/api/campaigns", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      })
    );

    expect(res.status).toBe(201);
    await expect(res.json()).resolves.toMatchObject({ campaign: { id: "camp_1", name: body.name, status: "draft" } });
    expect(prisma.campaign.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ workspaceId: "ws_1", status: "draft" }) })
    );
    expect(markStage).toHaveBeenCalledWith("ws_1", "first_campaign", "done");
  });
});
