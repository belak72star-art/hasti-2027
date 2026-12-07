import { NextResponse } from "next/server";
import { eq, sql } from "drizzle-orm";
import { db, orders, orderNotes, customers } from "@/db";
import { getPaymentAdapter } from "@/lib/payment-adapters";
import { timingSafeStringEqual } from "@/lib/security";
import { dispatchWebhooks, logTransactionalEmail } from "@/lib/webhooks";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const orderNumber = url.searchParams.get("orderNumber") || "";
  const orderKey = url.searchParams.get("orderKey") || "";
  const authority = url.searchParams.get("Authority") || "";
  const statusParam = url.searchParams.get("Status") || "";

  const origin = url.origin;
  const redirectBase = `${origin}/order-received?orderNumber=${encodeURIComponent(
    orderNumber
  )}&orderKey=${encodeURIComponent(orderKey)}`;

  if (!orderNumber || !orderKey || !authority) {
    return NextResponse.redirect(`${redirectBase}&payment=invalid`);
  }

  const [order] = await db
    .select()
    .from(orders)
    .where(eq(orders.orderNumber, orderNumber))
    .limit(1);

  if (!order || !timingSafeStringEqual(order.orderKey, orderKey)) {
    return NextResponse.redirect(`${origin}/track-order?error=unauthorized`);
  }

  // Prevent duplicate verification / replay
  if (order.paymentStatus === "paid") {
    return NextResponse.redirect(`${redirectBase}&payment=already_paid`);
  }

  if (order.paymentAuthority && !timingSafeStringEqual(order.paymentAuthority, authority)) {
    return NextResponse.redirect(`${redirectBase}&payment=authority_mismatch`);
  }

  const adapter = getPaymentAdapter("zarinpal");
  if (!adapter || !adapter.isConfigured()) {
    return NextResponse.redirect(`${redirectBase}&payment=gateway_disabled`);
  }

  const verified = await adapter.verify({
    orderId: order.id,
    expectedAmountRial: order.totalRial,
    authority,
    statusParam,
  });

  if (!verified.verified || !verified.referenceId) {
    await db
      .update(orders)
      .set({ paymentStatus: "failed", updatedAt: new Date() })
      .where(eq(orders.id, order.id));
    await db.insert(orderNotes).values({
      orderId: order.id,
      authorName: "درگاه زرین‌پال",
      content: `تأیید پرداخت ناموفق بود: ${verified.error || "لغو توسط کاربر"}`,
      isCustomerNote: true,
    });
    return NextResponse.redirect(`${redirectBase}&payment=failed`);
  }

  await db.transaction(async (tx) => {
    await tx
      .update(orders)
      .set({
        paymentStatus: "paid",
        status: "processing",
        paymentReference: verified.referenceId,
        paidAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(orders.id, order.id));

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
      orderId: order.id,
      authorName: "درگاه زرین‌پال",
      content: `پرداخت آنلاین با موفقیت در سرور تأیید شد. کد رهگیری: ${verified.referenceId}`,
      isCustomerNote: true,
    });
  });

  await logTransactionalEmail({
    recipient: order.customerEmail,
    subject: `تأیید پرداخت سفارش ${order.orderNumber} — کیف هستی`,
    templateCode: "order_paid",
    payload: { orderNumber: order.orderNumber, refId: verified.referenceId, totalRial: order.totalRial },
  });

  void dispatchWebhooks("order.paid", {
    orderId: order.id,
    orderNumber: order.orderNumber,
    referenceId: verified.referenceId,
    totalRial: order.totalRial,
  });

  return NextResponse.redirect(`${redirectBase}&payment=verified`);
}
