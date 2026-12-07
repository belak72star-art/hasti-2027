import { desc, eq, sql } from "drizzle-orm";
import { z } from "zod";
import {
  db,
  orders,
  orderNotes,
  orderRefunds,
  downloadPermissions,
  customers,
} from "@/db";
import { handleAuthRouteError, recordAuditLog, requireAdmin } from "@/lib/auth";
import { tomanToRial } from "@/lib/currency";
import { getClientIp, sanitizePlainText } from "@/lib/security";
import { dispatchWebhooks, logTransactionalEmail } from "@/lib/webhooks";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const numericId = Number((await context.params).id);
    if (!Number.isInteger(numericId) || numericId <= 0) {
      return Response.json({ error: "Invalid order ID" }, { status: 400 });
    }

    const [order] = await db.select().from(orders).where(eq(orders.id, numericId)).limit(1);
    if (!order) return Response.json({ error: "Order not found" }, { status: 404 });

    const [notes, refunds, downloads] = await Promise.all([
      db.select().from(orderNotes).where(eq(orderNotes.orderId, numericId)).orderBy(desc(orderNotes.createdAt)),
      db.select().from(orderRefunds).where(eq(orderRefunds.orderId, numericId)).orderBy(desc(orderRefunds.createdAt)),
      db.select().from(downloadPermissions).where(eq(downloadPermissions.orderId, numericId)),
    ]);

    return Response.json({ order, notes, refunds, downloads });
  } catch (err) {
    return handleAuthRouteError(err);
  }
}

const patchSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("update_status"),
    status: z.enum([
      "pending_payment",
      "awaiting_verification",
      "processing",
      "shipped",
      "delivered",
      "cancelled",
      "refunded",
    ]),
    trackingCode: z.string().max(120).nullable().optional(),
  }),
  z.object({
    action: z.literal("verify_payment"),
    paymentReference: z.string().trim().min(3).max(120),
  }),
  z.object({
    action: z.literal("add_note"),
    content: z.string().trim().min(2).max(1200),
    isCustomerNote: z.boolean().default(false),
  }),
  z.object({
    action: z.literal("create_refund"),
    amountToman: z.number().positive(),
    reason: z.string().trim().min(3).max(400),
  }),
]);

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdmin();
    const numericId = Number((await context.params).id);
    if (!Number.isInteger(numericId) || numericId <= 0) {
      return Response.json({ error: "Invalid order ID" }, { status: 400 });
    }

    const [order] = await db.select().from(orders).where(eq(orders.id, numericId)).limit(1);
    if (!order) return Response.json({ error: "Order not found" }, { status: 404 });

    const body = await request.json().catch(() => null);
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) {
      return Response.json({ error: "درخواست نامعتبر است." }, { status: 400 });
    }

    const ip = getClientIp(request);

    if (parsed.data.action === "update_status") {
      const nextTracking =
        parsed.data.trackingCode !== undefined
          ? sanitizePlainText(parsed.data.trackingCode, 120) || null
          : order.trackingCode;

      const [updated] = await db
        .update(orders)
        .set({
          status: parsed.data.status,
          trackingCode: nextTracking,
          updatedAt: new Date(),
        })
        .where(eq(orders.id, numericId))
        .returning();

      await db.insert(orderNotes).values({
        orderId: numericId,
        authorId: admin.id,
        authorName: admin.fullName,
        content: `وضعیت سفارش به «${parsed.data.status}» تغییر یافت.${
          nextTracking ? ` کد رهگیری: ${nextTracking}` : ""
        }`,
        isCustomerNote: true,
      });

      await logTransactionalEmail({
        recipient: order.customerEmail,
        subject: `به‌روزرسانی سفارش ${order.orderNumber} — کیف هستی`,
        templateCode: "order_status_updated",
        payload: { orderNumber: order.orderNumber, status: parsed.data.status, trackingCode: nextTracking },
      });

      await recordAuditLog({
        actorUserId: admin.id,
        actorEmail: admin.email,
        action: "order.status_updated",
        entityType: "order",
        entityId: numericId,
        details: { from: order.status, to: parsed.data.status },
        ipAddress: ip,
      });

      void dispatchWebhooks("order.updated", {
        orderId: numericId,
        orderNumber: order.orderNumber,
        status: parsed.data.status,
        trackingCode: nextTracking,
      });

      return Response.json({ order: updated });
    }

    if (parsed.data.action === "verify_payment") {
      if (order.paymentStatus === "paid") {
        return Response.json({ error: "پرداخت این سفارش قبلاً تأیید شده است." }, { status: 409 });
      }
      const ref = sanitizePlainText(parsed.data.paymentReference, 120);

      const updated = await db.transaction(async (tx) => {
        const [u] = await tx
          .update(orders)
          .set({
            paymentStatus: "paid",
            paymentReference: ref,
            paidAt: new Date(),
            status: order.status === "pending_payment" || order.status === "awaiting_verification" ? "processing" : order.status,
            updatedAt: new Date(),
          })
          .where(eq(orders.id, numericId))
          .returning();

        if (order.customerId) {
          await tx
            .update(customers)
            .set({
              totalSpentRial: sql`${customers.totalSpentRial} + ${order.totalRial}`,
              updatedAt: new Date(),
            })
            .where(eq(customers.id, order.customerId));
        }

        await tx.insert(orderNotes).values({
          orderId: numericId,
          authorId: admin.id,
          authorName: admin.fullName,
          content: `پرداخت توسط مدیر تأیید شد. کد مرجع: ${ref}`,
          isCustomerNote: true,
        });

        return u;
      });

      await recordAuditLog({
        actorUserId: admin.id,
        actorEmail: admin.email,
        action: "order.payment_verified",
        entityType: "order",
        entityId: numericId,
        details: { paymentReference: ref, totalRial: order.totalRial },
        ipAddress: ip,
      });

      void dispatchWebhooks("order.paid", {
        orderId: numericId,
        orderNumber: order.orderNumber,
        paymentReference: ref,
        totalRial: order.totalRial,
      });

      return Response.json({ order: updated });
    }

    if (parsed.data.action === "add_note") {
      const [note] = await db
        .insert(orderNotes)
        .values({
          orderId: numericId,
          authorId: admin.id,
          authorName: admin.fullName,
          content: sanitizePlainText(parsed.data.content, 1200),
          isCustomerNote: parsed.data.isCustomerNote,
        })
        .returning();
      return Response.json({ note });
    }

    // create_refund
    const amountRial = tomanToRial(parsed.data.amountToman);
    const existingRefunds = await db
      .select()
      .from(orderRefunds)
      .where(eq(orderRefunds.orderId, numericId));
    const alreadyRefunded = existingRefunds.reduce((s, r) => s + r.amountRial, 0);
    if (alreadyRefunded + amountRial > order.totalRial) {
      return Response.json({ error: "مبلغ استرداد بیش از مبلغ کل سفارش است." }, { status: 400 });
    }

    const [refund] = await db
      .insert(orderRefunds)
      .values({
        orderId: numericId,
        amountRial,
        reason: sanitizePlainText(parsed.data.reason, 400),
        status: "completed",
        createdByUserId: admin.id,
      })
      .returning();

    const isFull = alreadyRefunded + amountRial >= order.totalRial;
    await db
      .update(orders)
      .set({
        paymentStatus: isFull ? "refunded" : "partially_refunded",
        status: isFull ? "refunded" : order.status,
        updatedAt: new Date(),
      })
      .where(eq(orders.id, numericId));

    await db.insert(orderNotes).values({
      orderId: numericId,
      authorId: admin.id,
      authorName: admin.fullName,
      content: `استرداد وجه به مبلغ ${parsed.data.amountToman.toLocaleString("en-US")} تومان ثبت شد. دلیل: ${sanitizePlainText(
        parsed.data.reason,
        400
      )}`,
      isCustomerNote: true,
    });

    return Response.json({ refund });
  } catch (err) {
    return handleAuthRouteError(err);
  }
}
