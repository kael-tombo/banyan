import { NextRequest } from "next/server";
import { apiError, assertSameOrigin, json } from "@/lib/api-utils";
import { revokeSession } from "@/lib/auth/account-security";
import { getSessionUser, readSessionToken } from "@/lib/auth/session";

/** US-015: sign out one other session. Someone else's session answers like one that does not exist. */
export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const csrf = assertSameOrigin(req);
  if (csrf) return csrf;
  const token = await readSessionToken();
  const user = await getSessionUser(token);
  if (!user || !token) return apiError("Unauthorized", 401);
  const res = await revokeSession(user.id, token, (await params).id);
  if (res === "current") return apiError("That is this session. Use Sign out instead.", 409, { code: "current_session" });
  if (res === "missing") return apiError("Session not found.", 404);
  return json({ ok: true });
}
