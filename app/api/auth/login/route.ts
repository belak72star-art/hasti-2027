import { eq } from "drizzle-orm";
import { z } from "zod";
import { db, users, carts } from "@/db";
import { createSession, readCartTokenHash, recordAuditLog } from "@/lib/auth";
import { checkRateLimit, getClientIp, verifyPassword } from "@/lib/security";

export const dynamic = "force-dynamic";

const loginSchema = z.object({
  email: z.string().trim().email().max(180),
  password: z.string().min(6).max(128),
});

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const rl = checkRateLimit(`login:${ip}`, 15, 60_000);
    if (!rl.allowed) {
      return Response.json(
        { error: "تعداد تلاش‌های ورود بیش از حد مجاز است. لطفاً کمی بعد تلاش کنید." },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
      );
    }

    const body = await request.json().catch(() => null);
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return Response.json(
        { error: "ایمیل یا رمز عبور نامعتبر است." },
        { status: 400 }
      );
    }

    const email = parsed.data.email.toLowerCase();
    const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);

    if (!user || !user.isActive) {
      return Response.json(
        { error: "ایمیل یا رمز عبور نادرست است." },
        { status: 401 }
      );
    }

    const valid = await verifyPassword(parsed.data.password, user.passwordHash);
    if (!valid) {
      await recordAuditLog({
        actorEmail: email,
        action: "auth.login_failed",
        entityType: "user",
        entityId: user.id,
        ipAddress: ip,
      });
      return Response.json(
        { error: "ایمیل یا رمز عبور نادرست است." },
        { status: 401 }
      );
    }

    await createSession(user.id, {
      userAgent: request.headers.get("user-agent"),
      ipAddress: ip,
    });

    // Attach guest cart to logged-in user if present
    const cartHash = await readCartTokenHash();
    if (cartHash) {
      await db
        .update(carts)
        .set({ userId: user.id, updatedAt: new Date() })
        .where(eq(carts.cartTokenHash, cartHash));
    }

    await recordAuditLog({
      actorUserId: user.id,
      actorEmail: user.email,
      action: "auth.login",
      entityType: "user",
      entityId: user.id,
      ipAddress: ip,
    });

    return Response.json({
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        fullName: user.fullName,
        phone: user.phone,
        preferredLocale: user.preferredLocale,
      },
    });
  } catch (err) {
    console.error("[Login Error]", err);
    return Response.json({ error: "خطای داخلی سرور" }, { status: 500 });
  }
}
