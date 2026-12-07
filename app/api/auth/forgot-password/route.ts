import { eq } from "drizzle-orm";
import { z } from "zod";
import { db, users } from "@/db";
import { checkRateLimit, generateOpaqueToken, getClientIp, sha256Hex } from "@/lib/security";
import { logTransactionalEmail } from "@/lib/webhooks";

export const dynamic = "force-dynamic";

const schema = z.object({
  email: z.string().trim().email().max(180),
});

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`forgot:${ip}`, 6, 60_000);
  if (!rl.allowed) {
    return Response.json({ error: "تعداد درخواست‌ها زیاد است." }, { status: 429 });
  }

  const body = await request.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "ایمیل معتبر وارد کنید." }, { status: 400 });
  }

  const email = parsed.data.email.toLowerCase();
  const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);

  if (user && user.isActive) {
    const rawToken = generateOpaqueToken(18);
    const tokenHash = sha256Hex(rawToken);
    const expiresAt = new Date(Date.now() + 30 * 60 * 1000);

    await db
      .update(users)
      .set({ resetTokenHash: tokenHash, resetTokenExpiresAt: expiresAt, updatedAt: new Date() })
      .where(eq(users.id, user.id));

    await logTransactionalEmail({
      recipient: email,
      subject: "بازیابی رمز عبور — کیف هستی (HASTI BAGS)",
      templateCode: "password_reset",
      payload: {
        email,
        expiresAt: expiresAt.toISOString(),
        note: "Reset token issued (stored hashed in DB). Configure SMTP provider for live delivery.",
        previewTokenHint: rawToken,
      },
    });
  }

  // Always return generic response to prevent account enumeration
  return Response.json({
    ok: true,
    messageFa:
      "در صورت وجود حساب کاربری با این ایمیل، درخواست بازیابی ثبت شد. (در غیاب سرویس SMTP خارجی، گزارش در لاگ ایمیل پنل مدیریت ثبت می‌شود.)",
    messageEn:
      "If an account exists for that email, a recovery token has been logged. (Configure an SMTP provider for live email delivery; admins can inspect EmailLog.)",
  });
}
