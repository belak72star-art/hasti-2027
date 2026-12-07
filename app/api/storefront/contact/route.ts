import { z } from "zod";
import { db, contactMessages } from "@/db";
import { checkRateLimit, getClientIp, sanitizePlainText } from "@/lib/security";
import { logTransactionalEmail } from "@/lib/webhooks";

export const dynamic = "force-dynamic";

const schema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(180),
  phone: z.string().trim().max(24).optional().default(""),
  subject: z.string().trim().min(2).max(160),
  message: z.string().trim().min(10).max(2000),
});

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`contact:${ip}`, 6, 60_000);
  if (!rl.allowed) {
    return Response.json({ error: "تعداد پیام‌های ارسالی زیاد است." }, { status: 429 });
  }

  const body = await request.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "لطفاً تمامی فیلدها را با دقت تکمیل کنید." }, { status: 400 });
  }

  const [created] = await db
    .insert(contactMessages)
    .values({
      name: sanitizePlainText(parsed.data.name, 120),
      email: parsed.data.email.toLowerCase(),
      phone: sanitizePlainText(parsed.data.phone, 24) || null,
      subject: sanitizePlainText(parsed.data.subject, 160),
      message: sanitizePlainText(parsed.data.message, 2000),
    })
    .returning();

  await logTransactionalEmail({
    recipient: "concierge@hastibags.ir",
    subject: `پیام جدید از فرم تماس: ${created.subject}`,
    templateCode: "contact_message",
    payload: { id: created.id, email: created.email, name: created.name },
  });

  return Response.json({ ok: true, id: created.id }, { status: 201 });
}
