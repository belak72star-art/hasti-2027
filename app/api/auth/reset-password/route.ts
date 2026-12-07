import { and, eq, gt } from "drizzle-orm";
import { z } from "zod";
import { db, users, sessions } from "@/db";
import { checkRateLimit, getClientIp, hashPassword, sha256Hex } from "@/lib/security";

export const dynamic = "force-dynamic";

const schema = z.object({
  email: z.string().trim().email().max(180),
  token: z.string().trim().min(12).max(128),
  newPassword: z.string().min(8).max(128),
});

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`reset:${ip}`, 8, 60_000);
  if (!rl.allowed) {
    return Response.json({ error: "Too many attempts." }, { status: 429 });
  }

  const body = await request.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "ورودی نامعتبر است." }, { status: 400 });
  }

  const email = parsed.data.email.toLowerCase();
  const tokenHash = sha256Hex(parsed.data.token);
  const [user] = await db
    .select()
    .from(users)
    .where(
      and(
        eq(users.email, email),
        eq(users.resetTokenHash, tokenHash),
        gt(users.resetTokenExpiresAt, new Date())
      )
    )
    .limit(1);

  if (!user) {
    return Response.json({ error: "توکن بازیابی نامعتبر یا منقضی شده است." }, { status: 400 });
  }

  const passwordHash = await hashPassword(parsed.data.newPassword);
  await db
    .update(users)
    .set({
      passwordHash,
      resetTokenHash: null,
      resetTokenExpiresAt: null,
      updatedAt: new Date(),
    })
    .where(eq(users.id, user.id));

  // Revoke existing sessions on password reset
  await db.delete(sessions).where(eq(sessions.userId, user.id));

  return Response.json({ ok: true });
}
