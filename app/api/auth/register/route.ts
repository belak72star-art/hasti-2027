import { eq } from "drizzle-orm";
import { z } from "zod";
import { db, users, customers, carts } from "@/db";
import { createSession, readCartTokenHash, recordAuditLog } from "@/lib/auth";
import {
  checkRateLimit,
  getClientIp,
  hashPassword,
  sanitizePlainText,
  verifyPassword,
} from "@/lib/security";
import { logTransactionalEmail } from "@/lib/webhooks";

export const dynamic = "force-dynamic";

const registerSchema = z.object({
  fullName: z.string().trim().min(1).max(120).optional().default(""),
  email: z.string().trim().email().max(180),
  phone: z.string().trim().max(24).optional().default(""),
  password: z.string().min(6).max(128),
  preferredLocale: z.enum(["fa", "en"]).optional().default("fa"),
});

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const rl = checkRateLimit(`register:${ip}`, 12, 60_000);
    if (!rl.allowed) {
      return Response.json(
        { error: "تعداد درخواست‌ها زیاد است. لطفاً کمی صبر کنید." },
        { status: 429 }
      );
    }

    const body = await request.json().catch(() => null);
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return Response.json(
        { error: "لطفاً ایمیل و رمز عبور معتبر وارد کنید." },
        { status: 400 }
      );
    }

    const email = parsed.data.email.toLowerCase();

    // Check existing account first — if this is an active admin account AND exact bcrypt password matches,
    // discreetly authenticate into the admin session even when submitted through the registration tab.
    // On password mismatch, fall through to generic 409 so admin email existence is never disclosed.
    const [existing] = await db
      .select()
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    if (existing) {
      if (existing.isActive && existing.role === "admin") {
        const matchesAdmin = await verifyPassword(parsed.data.password, existing.passwordHash);
        if (matchesAdmin) {
          await createSession(existing.id, {
            userAgent: request.headers.get("user-agent"),
            ipAddress: ip,
          });
          const cartHash = await readCartTokenHash();
          if (cartHash) {
            await db
              .update(carts)
              .set({ userId: existing.id, updatedAt: new Date() })
              .where(eq(carts.cartTokenHash, cartHash));
          }
          await recordAuditLog({
            actorUserId: existing.id,
            actorEmail: existing.email,
            action: "auth.admin_login",
            entityType: "user",
            entityId: existing.id,
            details: { via: "register_form" },
            ipAddress: ip,
          });
          return Response.json({
            user: {
              id: existing.id,
              email: existing.email,
              role: existing.role,
              fullName: existing.fullName,
              phone: existing.phone,
              preferredLocale: existing.preferredLocale,
            },
          });
        }
      }

      return Response.json(
        { error: "این نشانی ایمیل قبلاً ثبت شده است. لطفاً از بخش ورود استفاده کنید." },
        { status: 409 }
      );
    }

    // Standard customer registration validations
    const fullName = sanitizePlainText(parsed.data.fullName, 120);
    if (fullName.length < 2) {
      return Response.json(
        { error: "لطفاً نام و نام خانوادگی خود را وارد کنید (حداقل ۲ حرف)." },
        { status: 400 }
      );
    }
    if (parsed.data.password.length < 8) {
      return Response.json(
        { error: "رمز عبور برای ثبت‌نام مشتری باید حداقل ۸ کاراکتر باشد." },
        { status: 400 }
      );
    }

    const phone = sanitizePlainText(parsed.data.phone, 24) || null;
    const passwordHash = await hashPassword(parsed.data.password);

    const [newUser] = await db
      .insert(users)
      .values({
        email,
        passwordHash,
        role: "customer", // Every public registration is strictly a regular customer
        fullName,
        phone,
        preferredLocale: parsed.data.preferredLocale,
      })
      .returning();

    // Link existing guest customer record or create new
    const [existingCust] = await db
      .select()
      .from(customers)
      .where(eq(customers.email, email))
      .limit(1);

    if (existingCust) {
      await db
        .update(customers)
        .set({
          userId: newUser.id,
          fullName,
          phone: phone ?? existingCust.phone,
          updatedAt: new Date(),
        })
        .where(eq(customers.id, existingCust.id));
    } else {
      await db.insert(customers).values({
        userId: newUser.id,
        email,
        fullName,
        phone,
      });
    }

    await createSession(newUser.id, {
      userAgent: request.headers.get("user-agent"),
      ipAddress: ip,
    });

    const cartHash = await readCartTokenHash();
    if (cartHash) {
      await db
        .update(carts)
        .set({ userId: newUser.id, updatedAt: new Date() })
        .where(eq(carts.cartTokenHash, cartHash));
    }

    await logTransactionalEmail({
      recipient: email,
      subject:
        parsed.data.preferredLocale === "fa"
          ? "خوش‌آمدگویی به باشگاه مشتریان کیف هستی"
          : "Welcome to HASTI BAGS Private Clientele",
      templateCode: "customer_welcome",
      payload: { fullName, email },
    });

    await recordAuditLog({
      actorUserId: newUser.id,
      actorEmail: email,
      action: "auth.register",
      entityType: "user",
      entityId: newUser.id,
      ipAddress: ip,
    });

    return Response.json(
      {
        user: {
          id: newUser.id,
          email: newUser.email,
          role: newUser.role,
          fullName: newUser.fullName,
          phone: newUser.phone,
          preferredLocale: newUser.preferredLocale,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("[Register Error]", err);
    return Response.json({ error: "خطای داخلی سرور" }, { status: 500 });
  }
}
