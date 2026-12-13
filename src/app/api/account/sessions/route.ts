import { NextRequest } from "next/server";
import { apiError, assertSameOrigin, json } from "@/lib/api-utils";
import { listSessions, revokeOtherSessions } from "@/lib/auth/account-security";
import { getSessionUser, readSessionToken } from "@/lib/auth/session";

/** US-015: where this account is signed in. */
export async function GET() {
  const token = await readSessionToken();
  const user = await getSessionUser(token);
  if (!user || !token) return apiError("Unauthorized", 401);
  return json({ sessions: await listSessions(user.id, token) });
}

/** Sign out everywhere except here. */
export async function DELETE(req: NextRequest) {
  const csrf = assertSameOrigin(req);
  if (csrf) return csrf;
  const token = await readSessionToken();
  const user = await getSessionUser(token);
  if (!user || !token) return apiError("Unauthorized", 401);
  return json({ ok: true, signedOut: await revokeOtherSessions(user.id, token) });
}
