import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import {
  createSession,
  destroySession,
  generateRecoveryKey,
  getCurrentUser,
  hashPassword,
  hashRecoveryKey,
  verifyPassword,
} from "@/lib/auth";
import { safeParseJson, verifySameOrigin } from "@/lib/security";
import { PUBLIC_PASSWORDS } from "@/lib/public-secrets";
import { limitWrites } from "@/lib/rateLimit";
import { invalidateServerCache } from "@/lib/server-cache";

const fail = (error: string, status = 400) => NextResponse.json({ error }, { status });

// Account security: change password, new recovery key, delete account.
export async function POST(req: Request) {
  try {
    if (!verifySameOrigin(req)) return fail("Invalid request origin.", 403);
    const user = await getCurrentUser();
    if (!user) return fail("Unauthorized.", 401);

    // Also stops someone guessing the password from an unattended session
    const limited = await limitWrites("account", user.id, 10, 15 * 60 * 1000);
    if (limited) return limited;

    const body = await safeParseJson<{ action?: unknown; password?: unknown; newPassword?: unknown }>(req);
    const password = typeof body?.password === "string" ? body.password : "";
    if (!password || password.length > 128 || !(await verifyPassword(password, user.passwordHash))) {
      return fail("Current password is wrong.");
    }

    if (body?.action === "password") {
      const next = typeof body.newPassword === "string" ? body.newPassword : "";
      if (next.length < 8 || next.length > 128) return fail("New password must be 8 to 128 characters.");
      if (PUBLIC_PASSWORDS.has(next)) return fail("This password is public. Choose another one.");
      await prisma.user.update({ where: { id: user.id }, data: { passwordHash: await hashPassword(next) } });
      // Sign out every other device, keep this one signed in
      await prisma.session.deleteMany({ where: { userId: user.id } });
      await createSession(user.id);
      return NextResponse.json({ success: true, message: "Password changed." });
    }

    if (body?.action === "recovery-key") {
      const recoveryKey = generateRecoveryKey();
      await prisma.user.update({
        where: { id: user.id },
        data: { recoveryKeyHash: hashRecoveryKey(recoveryKey) },
      });
      return NextResponse.json({ success: true, recoveryKey });
    }

    if (body?.action === "delete") {
      if (user.role === "ADMIN") return fail("Admin accounts cannot be deleted here.");
      // Deleting an owner would also delete the group for everyone else
      const sharedGroup = await prisma.group.findFirst({
        where: { ownerId: user.id, members: { some: { userId: { not: user.id } } } },
        select: { name: true },
      });
      if (sharedGroup) {
        return fail(`Transfer ownership of the group "${sharedGroup.name}" or delete it first.`);
      }
      await destroySession();
      await prisma.$transaction(async (tx) => {
        await tx.invitationCode.updateMany({ where: { usedById: user.id }, data: { usedById: null } });
        await tx.invitationCode.deleteMany({ where: { createdById: user.id } });
        await tx.user.delete({ where: { id: user.id } });
      });
      invalidateServerCache("posts:");
      invalidateServerCache("discover:");
      invalidateServerCache("leaderboard:");
      return NextResponse.json({ success: true });
    }

    return fail("Unknown action.");
  } catch (error) {
    console.error("Account security error:", error);
    return fail("Something went wrong.", 500);
  }
}
