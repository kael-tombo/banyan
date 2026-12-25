import { NextRequest } from "next/server";
import { z } from "zod";
import { apiError, assertSameOrigin, guardRate, json, readJson } from "@/lib/api-utils";
import { changePassword } from "@/lib/auth/account-security";
import { getSessionUser, readSessionToken } from "@/lib/auth/session";
import { rateLimit } from "@/lib/ratelimit";

const schema = z.object({
  currentPassword: z.string().min(1, "Enter your current password.").max(200),
  newPassword: z.string().min(8, "Use at least 8 characters.").max(200),
});

/** US-015: change the password. Every other session is signed out; this one stays. */
export async function POST(req: NextRequest) {
  const csrf = assertSameOrigin(req);
  if (csrf) return csrf;
  const limited = await guardRate(req, "password-change", 20, 15 * 60_000);
  if (limited) return limited;
  const token = await readSessionToken();
  const user = await getSessionUser(token);
  if (!user || !token) return apiError("Unauthorized", 401);
  const parsed = await readJson(req, schema);
  if (!parsed.ok) return apiError(parsed.message, parsed.status);
  // Per account as well as per address: a stolen session must not be able to guess the password.
  const perUser = await rateLimit(`password-change-user:${user.id}`, 10, 15 * 60_000);
  if (!perUser.ok) return apiError("Too many attempts. Wait a few minutes, then try again.", 429);

  const res = await changePassword({ user, token, ...parsed.data });
  if (!res.ok) return apiError(res.message, res.status, { code: res.code });
  return json({ ok: true, signedOut: res.signedOut });
}
