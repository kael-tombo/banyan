import { NextRequest } from "next/server";
import { z } from "zod";
import { apiError, assertSameOrigin, json, readJson, requireWorkspace } from "@/lib/api-utils";
import { getNotifications, markNotificationsRead } from "@/lib/notifications/service";

const schema = z.union([z.object({ all: z.literal(true) }), z.object({ keys: z.array(z.string().min(1).max(120)).min(1).max(100) })]);

/** US-072: what waits on this person, or went wrong, in the active product. */
export async function GET() {
  const ctx = await requireWorkspace();
  if (!ctx) return apiError("Unauthorized", 401);
  return json({ notifications: await getNotifications(ctx.workspace, ctx.user.id) });
}

/** Mark read, for this person only. */
export async function POST(req: NextRequest) {
  const csrf = assertSameOrigin(req);
  if (csrf) return csrf;
  const ctx = await requireWorkspace();
  if (!ctx) return apiError("Unauthorized", 401);
  const parsed = await readJson(req, schema);
  if (!parsed.ok) return apiError(parsed.message, parsed.status);
  return json({ notifications: await markNotificationsRead(ctx.workspace, ctx.user.id, "all" in parsed.data ? "all" : parsed.data.keys) });
}
