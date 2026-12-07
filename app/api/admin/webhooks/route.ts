import { desc, eq } from "drizzle-orm";
import { z } from "zod";
import { db, webhooks, webhookDeliveries } from "@/db";
import { handleAuthRouteError, requireAdmin } from "@/lib/auth";
import {
  encryptSecret,
  generateOpaqueToken,
  sanitizePlainText,
  validateSafeExternalUrl,
} from "@/lib/security";
import { deliverSingleWebhook } from "@/lib/webhooks";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await requireAdmin();
    const [hooks, deliveries] = await Promise.all([
      db
        .select({
          id: webhooks.id,
          name: webhooks.name,
          topic: webhooks.topic,
          deliveryUrl: webhooks.deliveryUrl,
          secretHint: webhooks.secretHint,
          isActive: webhooks.isActive,
          createdAt: webhooks.createdAt,
        })
        .from(webhooks)
        .orderBy(desc(webhooks.createdAt)),
      db.select().from(webhookDeliveries).orderBy(desc(webhookDeliveries.createdAt)).limit(30),
    ]);
    return Response.json({ webhooks: hooks, deliveries });
  } catch (err) {
    return handleAuthRouteError(err);
  }
}

const createSchema = z.object({
  name: z.string().trim().min(2).max(100),
  topic: z.enum(["order.created", "order.updated", "order.paid", "product.updated", "review.created"]),
  deliveryUrl: z.string().trim().url().max(400),
  secret: z.string().trim().min(12).max(128).optional(),
  isActive: z.boolean().default(true),
});

export async function POST(request: Request) {
  try {
    await requireAdmin();
    const body = await request.json().catch(() => null);

    if (body?.action === "test" && Number.isInteger(Number(body?.id))) {
      const [hook] = await db
        .select()
        .from(webhooks)
        .where(eq(webhooks.id, Number(body.id)))
        .limit(1);
      if (!hook) return Response.json({ error: "Webhook not found" }, { status: 404 });
      const result = await deliverSingleWebhook(hook, hook.topic, {
        test: true,
        message: "HASTI BAGS HMAC-SHA256 verification ping",
      });
      return Response.json({ result });
    }

    const parsed = createSchema.safeParse(body);
    if (!parsed.success) {
      return Response.json({ error: "اطلاعات وب‌هوک نامعتبر است." }, { status: 400 });
    }

    const safety = validateSafeExternalUrl(parsed.data.deliveryUrl);
    if (!safety.valid) {
      return Response.json(
        { error: `نشانی وب‌هوک به دلیل محافظت ضد SSRF رد شد: ${safety.reason}` },
        { status: 400 }
      );
    }

    const plainSecret = parsed.data.secret || `whsec_${generateOpaqueToken(16)}`;
    const [created] = await db
      .insert(webhooks)
      .values({
        name: sanitizePlainText(parsed.data.name, 100),
        topic: parsed.data.topic,
        deliveryUrl: parsed.data.deliveryUrl,
        secretEncrypted: encryptSecret(plainSecret),
        secretHint: `${plainSecret.slice(0, 6)}••••${plainSecret.slice(-4)}`,
        isActive: parsed.data.isActive,
      })
      .returning();

    return Response.json(
      {
        webhook: {
          id: created.id,
          name: created.name,
          topic: created.topic,
          deliveryUrl: created.deliveryUrl,
          secretHint: created.secretHint,
          isActive: created.isActive,
        },
        revealedSecretOnce: plainSecret,
      },
      { status: 201 }
    );
  } catch (err) {
    return handleAuthRouteError(err);
  }
}

export async function PATCH(request: Request) {
  try {
    await requireAdmin();
    const body = await request.json().catch(() => null);
    const id = Number(body?.id);
    if (!Number.isInteger(id) || id <= 0) return Response.json({ error: "Invalid ID" }, { status: 400 });
    const [updated] = await db
      .update(webhooks)
      .set({ isActive: Boolean(body.isActive), updatedAt: new Date() })
      .where(eq(webhooks.id, id))
      .returning();
    return Response.json({ webhook: updated });
  } catch (err) {
    return handleAuthRouteError(err);
  }
}

export async function DELETE(request: Request) {
  try {
    await requireAdmin();
    const id = Number(new URL(request.url).searchParams.get("id"));
    if (!Number.isInteger(id) || id <= 0) return Response.json({ error: "Invalid ID" }, { status: 400 });
    await db.delete(webhooks).where(eq(webhooks.id, id));
    return Response.json({ ok: true });
  } catch (err) {
    return handleAuthRouteError(err);
  }
}
