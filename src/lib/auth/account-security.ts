import { prisma } from "@/lib/db";
import { log } from "@/lib/log";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { hashToken } from "@/lib/auth/session";
import { describeUserAgent } from "@/lib/auth/user-agent";

/** Password and session control for the signed-in person (US-015). */

export type SessionView = { id: string; device: string; createdAt: string; lastSeenAt: string; current: boolean };

export async function listSessions(userId: string, token: string): Promise<SessionView[]> {
  const current = hashToken(token);
  const rows = await prisma.session.findMany({ where: { userId, expiresAt: { gt: new Date() } }, orderBy: { lastSeenAt: "desc" } });
  return rows
    .map((s) => ({ id: s.id, device: describeUserAgent(s.userAgent), createdAt: s.createdAt.toISOString(), lastSeenAt: s.lastSeenAt.toISOString(), current: s.tokenHash === current }))
    .sort((a, b) => Number(b.current) - Number(a.current));
}

export async function revokeSession(userId: string, token: string, id: string): Promise<"revoked" | "current" | "missing"> {
  const session = await prisma.session.findFirst({ where: { id, userId }, select: { tokenHash: true } });
  if (!session) return "missing";
  if (session.tokenHash === hashToken(token)) return "current";
  await prisma.session.deleteMany({ where: { id, userId } });
  return "revoked";
}

export async function revokeOtherSessions(userId: string, token: string): Promise<number> {
  return (await prisma.session.deleteMany({ where: { userId, tokenHash: { not: hashToken(token) } } })).count;
}

export type ChangeResult = { ok: true; signedOut: number } | { ok: false; status: number; code: string; message: string };

export async function changePassword(input: {
  user: { id: string; passwordHash: string | null };
  token: string;
  currentPassword: string;
  newPassword: string;
}): Promise<ChangeResult> {
  const { user } = input;
  if (!user.passwordHash) {
    return { ok: false, status: 409, code: "no_password", message: "This account has no password yet. Use “Forgot password” on the sign-in page to set one." };
  }
  if (!(await verifyPassword(input.currentPassword, user.passwordHash))) {
    return { ok: false, status: 400, code: "wrong_password", message: "That is not your current password." };
  }
  if (input.newPassword === input.currentPassword) {
    return { ok: false, status: 400, code: "same_password", message: "Choose a password different from the current one." };
  }
  const passwordHash = await hashPassword(input.newPassword);
  const [, sessions] = await prisma.$transaction([
    prisma.user.update({ where: { id: user.id }, data: { passwordHash } }),
    // Whoever else is signed in may be the reason for the change.
    prisma.session.deleteMany({ where: { userId: user.id, tokenHash: { not: hashToken(input.token) } } }),
    // A reset link asked for earlier must not be able to replace the new password.
    prisma.emailToken.updateMany({ where: { userId: user.id, purpose: "reset", usedAt: null }, data: { usedAt: new Date() } }),
  ]);
  log("info", "auth.password_changed", { userId: user.id });
  return { ok: true, signedOut: sessions.count };
}
