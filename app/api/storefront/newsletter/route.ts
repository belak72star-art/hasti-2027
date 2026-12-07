import { z } from "zod";
import { db, newsletterSignups } from "@/db";
import { checkRateLimit, getClientIp } from "@/lib/security";

export const dynamic = "force-dynamic";

const schema = z.object({
  email: z.string().trim().email().max(180),
  locale: z.enum(["fa", "en"]).optional().default("fa"),
});

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`newsletter:${ip}`, 10, 60_000);
  if (!rl.allowed) {
    return Response.json({ error: "تعداد درخواست‌ها زیاد است." }, { status: 429 });
  }

  const body = await request.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "ایمیل معتبر وارد کنید." }, { status: 400 });
  }

  const email = parsed.data.email.toLowerCase();
  await db
    .insert(newsletterSignups)
    .values({ email, locale: parsed.data.locale, isActive: true })
    .onConflictDoUpdate({
      target: newsletterSignups.email,
      set: { isActive: true, locale: parsed.data.locale },
    });

  return Response.json({ ok: true }, { status: 201 });
}
