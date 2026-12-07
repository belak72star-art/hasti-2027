import { and, desc, eq } from "drizzle-orm";
import { db, orders, orderNotes, paymentGateways } from "@/db";
import { getCurrentUser } from "@/lib/auth";
import { checkRateLimit, getClientIp, timingSafeStringEqual } from "@/lib/security";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const ip = getClientIp(request);
    const rl = checkRateLimit(`track:${ip}`, 25, 60_000);
    if (!rl.allowed) {
      return Response.json({ error: "تعداد درخواست‌ها زیاد است." }, { status: 429 });
    }

    const { searchParams } = new URL(request.url);
    const orderNumber = searchParams.get("orderNumber")?.trim() || "";
    const orderKey = searchParams.get("orderKey")?.trim() || "";
    const email = searchParams.get("email")?.trim().toLowerCase() || "";

    if (!orderNumber) {
      return Response.json({ error: "شماره سفارش الزامی است." }, { status: 400 });
    }

    const [order] = await db
      .select()
      .from(orders)
      .where(eq(orders.orderNumber, orderNumber))
      .limit(1);

    if (!order) {
      return Response.json({ error: "سفارش با مشخصات واردشده یافت نشد." }, { status: 404 });
    }

    const user = await getCurrentUser();
    const isAdmin = user?.role === "admin";
    const isOwner = Boolean(
      user && (order.userId === user.id || order.customerEmail.toLowerCase() === user.email.toLowerCase())
    );
    const hasValidKey = Boolean(orderKey && timingSafeStringEqual(order.orderKey, orderKey));
    const hasValidEmail = Boolean(email && timingSafeStringEqual(order.customerEmail.toLowerCase(), email));

    if (!isAdmin && !isOwner && !hasValidKey && !hasValidEmail) {
      return Response.json(
        { error: "برای مشاهده این سفارش، کلید امن پیگیری (Order Key) یا ایمیل ثبت‌شده الزامی است." },
        { status: 403 }
      );
    }

    const [notes, [gateway]] = await Promise.all([
      db
        .select({
          id: orderNotes.id,
          authorName: orderNotes.authorName,
          content: orderNotes.content,
          createdAt: orderNotes.createdAt,
        })
        .from(orderNotes)
        .where(and(eq(orderNotes.orderId, order.id), eq(orderNotes.isCustomerNote, true)))
        .orderBy(desc(orderNotes.createdAt)),
      db
        .select({
          titleFa: paymentGateways.titleFa,
          titleEn: paymentGateways.titleEn,
          instructionsFa: paymentGateways.instructionsFa,
          instructionsEn: paymentGateways.instructionsEn,
        })
        .from(paymentGateways)
        .where(eq(paymentGateways.code, order.paymentGatewayCode))
        .limit(1),
    ]);

    // Full PII only for admin, authenticated owner, or holder of exact high-entropy orderKey
    const fullAccess = isAdmin || isOwner || hasValidKey;

    return Response.json({
      order: {
        orderNumber: order.orderNumber,
        orderKey: fullAccess ? order.orderKey : undefined,
        status: order.status,
        paymentStatus: order.paymentStatus,
        paymentGatewayCode: order.paymentGatewayCode,
        paymentReference: fullAccess ? order.paymentReference : undefined,
        gatewayTitleFa: gateway?.titleFa ?? order.paymentGatewayCode,
        gatewayTitleEn: gateway?.titleEn ?? order.paymentGatewayCode,
        gatewayInstructionsFa: gateway?.instructionsFa ?? null,
        gatewayInstructionsEn: gateway?.instructionsEn ?? null,
        currency: order.currency,
        lineItems: order.lineItems,
        subtotalRial: order.subtotalRial,
        discountRial: order.discountRial,
        shippingRial: order.shippingRial,
        taxRial: order.taxRial,
        totalRial: order.totalRial,
        couponCode: order.couponCode,
        shippingMethodTitleFa: order.shippingMethodTitleFa,
        shippingMethodTitleEn: order.shippingMethodTitleEn,
        trackingCode: order.trackingCode,
        customerName: fullAccess ? order.customerName : `${order.customerName.slice(0, 2)}***`,
        customerEmail: fullAccess ? order.customerEmail : "***",
        customerPhone: fullAccess ? order.customerPhone : "***",
        shippingAddress: fullAccess
          ? order.shippingAddress
          : {
              provinceName: order.shippingAddress.provinceName,
              city: order.shippingAddress.city,
              countryCode: order.shippingAddress.countryCode,
            },
        customerNote: fullAccess ? order.customerNote : null,
        isSampleData: order.isSampleData,
        paidAt: order.paidAt,
        createdAt: order.createdAt,
        updatedAt: order.updatedAt,
      },
      notes,
      masked: !fullAccess,
    });
  } catch (err) {
    console.error("[Order Track Error]", err);
    return Response.json({ error: "خطا در بازیابی سفارش" }, { status: 500 });
  }
}
