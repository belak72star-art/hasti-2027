import { asc, eq, sql } from "drizzle-orm";
import { z } from "zod";
import {
  db,
  carts,
  orders,
  orderNotes,
  products,
  productVariations,
  coupons,
  customers,
  paymentGateways,
  type AddressRecord,
} from "@/db";
import { getCurrentUser, readCartTokenHash, recordAuditLog } from "@/lib/auth";
import { hydrateAndCalculateCart } from "@/lib/totals";
import { getPaymentAdapter } from "@/lib/payment-adapters";
import {
  checkRateLimit,
  generateOrderKey,
  getClientIp,
  sanitizePlainText,
} from "@/lib/security";
import { getProvinceByCode, validateIranPhone, validateIranPostalCode } from "@/lib/iran-provinces";
import { toLatinDigits } from "@/lib/currency";
import { dispatchWebhooks, logTransactionalEmail } from "@/lib/webhooks";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const cartHash = await readCartTokenHash();
    const [cartRow] = cartHash
      ? await db.select().from(carts).where(eq(carts.cartTokenHash, cartHash)).limit(1)
      : [];

    const [summary, gateways] = await Promise.all([
      hydrateAndCalculateCart({
        rawItems: cartRow?.items ?? [],
        couponCode: cartRow?.couponCode,
        shippingProvince: cartRow?.shippingProvince,
        shippingMethodId: cartRow?.shippingMethodId,
      }),
      db.select().from(paymentGateways).orderBy(asc(paymentGateways.sortOrder)),
    ]);

    const enrichedGateways = gateways.map((g) => {
      const adapter = getPaymentAdapter(g.code);
      const serverConfigured = adapter ? adapter.isConfigured() : false;
      return {
        code: g.code,
        titleFa: g.titleFa,
        titleEn: g.titleEn,
        descriptionFa: g.descriptionFa,
        descriptionEn: g.descriptionEn,
        instructionsFa: g.instructionsFa,
        instructionsEn: g.instructionsEn,
        isEnabled: g.isEnabled && serverConfigured,
        dbEnabled: g.isEnabled,
        serverConfigured,
        missingEnvKeys: adapter ? adapter.missingEnvKeys() : [],
      };
    });

    return Response.json({ cart: summary, gateways: enrichedGateways });
  } catch (err) {
    console.error("[Checkout GET Error]", err);
    return Response.json({ error: "Failed to initialize checkout" }, { status: 500 });
  }
}

const addressInputSchema = z.object({
  firstName: z.string().trim().min(2).max(60),
  lastName: z.string().trim().min(2).max(60),
  phone: z.string().trim().min(9).max(24),
  countryCode: z.literal("IR").default("IR"),
  provinceCode: z.string().trim().min(2).max(6),
  city: z.string().trim().min(2).max(80),
  addressLine1: z.string().trim().min(6).max(300),
  addressLine2: z.string().trim().max(200).optional().default(""),
  postalCode: z.string().trim().min(10).max(16),
});

const checkoutSchema = z.object({
  idempotencyKey: z.string().trim().min(8).max(96),
  customerEmail: z.string().trim().email().max(180),
  shippingAddress: addressInputSchema,
  billingAddress: addressInputSchema.optional(),
  sameAsBilling: z.boolean().optional().default(true),
  shippingMethodId: z.string().trim().min(1).max(80),
  paymentGatewayCode: z.string().trim().min(2).max(40),
  couponCode: z.string().trim().max(48).nullable().optional(),
  customerNote: z.string().trim().max(600).optional().default(""),
  locale: z.enum(["fa", "en"]).optional().default("fa"),
});

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const rl = checkRateLimit(`checkout:${ip}`, 10, 60_000);
    if (!rl.allowed) {
      return Response.json(
        { error: "تعداد درخواست‌های ثبت سفارش زیاد است. لطفاً کمی صبر کنید." },
        { status: 429 }
      );
    }

    const body = await request.json().catch(() => null);
    const parsed = checkoutSchema.safeParse(body);
    if (!parsed.success) {
      return Response.json(
        {
          error: "لطفاً تمامی فیلدهای الزامی ارسال و تماس را با دقت تکمیل کنید.",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const input = parsed.data;

    // 1. Idempotency check to prevent duplicate orders
    const [existingIdempotent] = await db
      .select()
      .from(orders)
      .where(eq(orders.idempotencyKey, input.idempotencyKey))
      .limit(1);

    if (existingIdempotent) {
      return Response.json({
        orderNumber: existingIdempotent.orderNumber,
        orderKey: existingIdempotent.orderKey,
        status: existingIdempotent.status,
        paymentStatus: existingIdempotent.paymentStatus,
        duplicate: true,
      });
    }

    // 2. Validate Iran phone, postal code, and province
    if (!validateIranPhone(input.shippingAddress.phone)) {
      return Response.json(
        { error: "شماره موبایل معتبر ایران (مثلاً 09121234567) وارد کنید." },
        { status: 400 }
      );
    }
    if (!validateIranPostalCode(input.shippingAddress.postalCode)) {
      return Response.json(
        { error: "کد پستی باید دقیقاً ۱۰ رقم باشد." },
        { status: 400 }
      );
    }
    const provinceObj = getProvinceByCode(input.shippingAddress.provinceCode);
    if (!provinceObj) {
      return Response.json({ error: "استان انتخابی معتبر نیست." }, { status: 400 });
    }

    // 3. Load and verify cart ownership
    const user = await getCurrentUser();
    const cartHash = await readCartTokenHash();
    if (!cartHash) {
      return Response.json({ error: "سبد خرید شما خالی است." }, { status: 400 });
    }
    const [cartRow] = await db
      .select()
      .from(carts)
      .where(eq(carts.cartTokenHash, cartHash))
      .limit(1);

    if (!cartRow || (cartRow.items ?? []).length === 0) {
      return Response.json({ error: "سبد خرید شما خالی است." }, { status: 400 });
    }
    if (cartRow.userId && user && cartRow.userId !== user.id) {
      return Response.json({ error: "دسترسی غیرمجاز به سبد خرید." }, { status: 403 });
    }

    // 4. Verify Payment Gateway exists, is enabled in DB, and server adapter is configured
    const [gateway] = await db
      .select()
      .from(paymentGateways)
      .where(eq(paymentGateways.code, input.paymentGatewayCode))
      .limit(1);
    const adapter = getPaymentAdapter(input.paymentGatewayCode);
    if (!gateway || !gateway.isEnabled || !adapter || !adapter.isConfigured()) {
      return Response.json(
        { error: "روش پرداخت انتخاب‌شده غیرفعال یا پیکربندی‌نشده است." },
        { status: 400 }
      );
    }

    // 5. Strict server-side price, coupon, shipping, and tax computation (NEVER trust client totals!)
    const activeCoupon = input.couponCode !== undefined ? input.couponCode : cartRow.couponCode;
    const summary = await hydrateAndCalculateCart({
      rawItems: cartRow.items,
      couponCode: activeCoupon,
      shippingProvince: provinceObj.code,
      shippingMethodId: input.shippingMethodId,
      countryCode: "IR",
    });

    if (summary.items.length === 0) {
      return Response.json({ error: "هیچ کالای معتبری در سبد خرید وجود ندارد." }, { status: 400 });
    }
    if (summary.hasStockIssue) {
      return Response.json(
        { error: "موجودی برخی اقلام کافی نیست. لطفاً سبد خرید را بررسی کنید." },
        { status: 409 }
      );
    }
    if (!summary.selectedShippingMethod || summary.selectedShippingMethod.id !== input.shippingMethodId) {
      return Response.json({ error: "روش ارسال انتخابی برای این استان معتبر نیست." }, { status: 400 });
    }

    const cleanShipping: AddressRecord = {
      firstName: sanitizePlainText(input.shippingAddress.firstName, 60),
      lastName: sanitizePlainText(input.shippingAddress.lastName, 60),
      phone: toLatinDigits(sanitizePlainText(input.shippingAddress.phone, 24)).replace(/[\s-]/g, ""),
      countryCode: "IR",
      provinceCode: provinceObj.code,
      provinceName: provinceObj.nameFa,
      city: sanitizePlainText(input.shippingAddress.city, 80),
      addressLine1: sanitizePlainText(input.shippingAddress.addressLine1, 300),
      addressLine2: sanitizePlainText(input.shippingAddress.addressLine2, 200),
      postalCode: toLatinDigits(sanitizePlainText(input.shippingAddress.postalCode, 16)).replace(/[\s-]/g, ""),
    };

    const billProvince = input.billingAddress
      ? getProvinceByCode(input.billingAddress.provinceCode) ?? provinceObj
      : provinceObj;
    const cleanBilling: AddressRecord =
      input.sameAsBilling || !input.billingAddress
        ? cleanShipping
        : {
            firstName: sanitizePlainText(input.billingAddress.firstName, 60),
            lastName: sanitizePlainText(input.billingAddress.lastName, 60),
            phone: toLatinDigits(sanitizePlainText(input.billingAddress.phone, 24)).replace(/[\s-]/g, ""),
            countryCode: "IR",
            provinceCode: billProvince.code,
            provinceName: billProvince.nameFa,
            city: sanitizePlainText(input.billingAddress.city, 80),
            addressLine1: sanitizePlainText(input.billingAddress.addressLine1, 300),
            addressLine2: sanitizePlainText(input.billingAddress.addressLine2, 200),
            postalCode: toLatinDigits(sanitizePlainText(input.billingAddress.postalCode, 16)).replace(/[\s-]/g, ""),
          };

    const customerEmail = input.customerEmail.toLowerCase();
    const customerName = `${cleanShipping.firstName} ${cleanShipping.lastName}`.trim();
    const orderKey = generateOrderKey();
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    const orderNumber = `HB-1404-${Date.now().toString().slice(-4)}${randomSuffix.toString().slice(-2)}`;

    const initialStatus =
      gateway.code === "bank_transfer"
        ? "awaiting_verification"
        : gateway.code === "cod"
          ? "processing"
          : "pending_payment";
    const initialPaymentStatus = gateway.code === "bank_transfer" ? "pending" : "unpaid";

    // 6. Atomic transaction: decrement stock, create/update customer, insert order, increment coupon, clear cart
    const createdOrder = await db.transaction(async (tx) => {
      for (const line of summary.items) {
        if (!line.manageStock) continue;
        if (line.variationId) {
          const updatedVar = await tx
            .update(productVariations)
            .set({
              stockQuantity: sql`${productVariations.stockQuantity} - ${line.quantity}`,
              updatedAt: new Date(),
            })
            .where(
              sql`${productVariations.id} = ${line.variationId} AND ${productVariations.stockQuantity} >= ${line.quantity}`
            )
            .returning({ id: productVariations.id, stockQuantity: productVariations.stockQuantity });

          if (updatedVar.length === 0) {
            throw new Error(`INSUFFICIENT_STOCK:${line.nameFa}`);
          }
          if (updatedVar[0].stockQuantity <= 0) {
            await tx
              .update(productVariations)
              .set({ stockStatus: "outofstock" })
              .where(eq(productVariations.id, line.variationId));
          }
          // Sync parent aggregate stock
          await tx
            .update(products)
            .set({
              stockQuantity: sql`GREATEST(0, ${products.stockQuantity} - ${line.quantity})`,
              updatedAt: new Date(),
            })
            .where(eq(products.id, line.productId));
        } else {
          const updatedProd = await tx
            .update(products)
            .set({
              stockQuantity: sql`${products.stockQuantity} - ${line.quantity}`,
              updatedAt: new Date(),
            })
            .where(
              sql`${products.id} = ${line.productId} AND ${products.stockQuantity} >= ${line.quantity}`
            )
            .returning({ id: products.id, stockQuantity: products.stockQuantity });

          if (updatedProd.length === 0) {
            throw new Error(`INSUFFICIENT_STOCK:${line.nameFa}`);
          }
          if (updatedProd[0].stockQuantity <= 0) {
            await tx
              .update(products)
              .set({ stockStatus: "outofstock" })
              .where(eq(products.id, line.productId));
          }
        }
      }

      // Customer upsert
      let [cust] = await tx
        .select()
        .from(customers)
        .where(eq(customers.email, customerEmail))
        .limit(1);

      if (cust) {
        await tx
          .update(customers)
          .set({
            fullName: customerName,
            phone: cleanShipping.phone,
            defaultShippingAddress: cleanShipping,
            defaultBillingAddress: cleanBilling,
            totalOrders: sql`${customers.totalOrders} + 1`,
            updatedAt: new Date(),
          })
          .where(eq(customers.id, cust.id));
      } else {
        [cust] = await tx
          .insert(customers)
          .values({
            userId: user?.id ?? null,
            email: customerEmail,
            fullName: customerName,
            phone: cleanShipping.phone,
            defaultShippingAddress: cleanShipping,
            defaultBillingAddress: cleanBilling,
            savedAddresses: [{ ...cleanShipping, id: `addr-${Date.now()}`, label: cleanShipping.city }],
            totalOrders: 1,
            totalSpentRial: 0,
          })
          .returning();
      }

      if (summary.coupon?.valid && summary.coupon.code) {
        await tx
          .update(coupons)
          .set({ usageCount: sql`${coupons.usageCount} + 1`, updatedAt: new Date() })
          .where(eq(coupons.code, summary.coupon.code));
      }

      const [newOrder] = await tx
        .insert(orders)
        .values({
          orderNumber,
          orderKey,
          idempotencyKey: input.idempotencyKey,
          userId: user?.id ?? null,
          customerId: cust.id,
          customerEmail,
          customerPhone: cleanShipping.phone,
          customerName,
          status: initialStatus,
          paymentStatus: initialPaymentStatus,
          paymentGatewayCode: gateway.code,
          currency: "IRR",
          lineItems: summary.items.map((l) => ({
            lineId: l.lineId,
            productId: l.productId,
            variationId: l.variationId,
            sku: l.sku,
            slug: l.slug,
            nameFa: l.nameFa,
            nameEn: l.nameEn,
            variationLabelFa: l.variationLabelFa,
            variationLabelEn: l.variationLabelEn,
            imageUrl: l.imageUrl,
            unitPriceRial: l.unitPriceRial,
            regularUnitPriceRial: l.regularUnitPriceRial,
            quantity: l.quantity,
            lineTotalRial: l.lineTotalRial,
          })),
          subtotalRial: summary.subtotalRial,
          discountRial: summary.discountRial,
          shippingRial: summary.shippingRial,
          taxRial: summary.taxRial,
          totalRial: summary.totalRial,
          couponCode: summary.coupon?.valid ? summary.coupon.code : null,
          shippingMethodId: summary.selectedShippingMethod!.id,
          shippingMethodTitleFa: summary.selectedShippingMethod!.titleFa,
          shippingMethodTitleEn: summary.selectedShippingMethod!.titleEn,
          billingAddress: cleanBilling,
          shippingAddress: cleanShipping,
          customerNote: sanitizePlainText(input.customerNote, 600) || null,
          isSampleData: false,
        })
        .returning();

      await tx.insert(orderNotes).values({
        orderId: newOrder.id,
        authorId: user?.id ?? null,
        authorName: "سیستم فروش کیف هستی",
        content: `سفارش با روش پرداخت «${gateway.titleFa}» و واحد پایه IRR ثبت شد.`,
        isCustomerNote: true,
      });

      // Clear cart
      await tx
        .update(carts)
        .set({ items: [], couponCode: null, updatedAt: new Date() })
        .where(eq(carts.id, cartRow.id));

      return newOrder;
    });

    // 7. Initiate payment adapter
    const origin = request.headers.get("origin") || process.env.APP_ORIGIN || "http://127.0.0.1:3000";
    const callbackUrl = `${origin}/api/storefront/payments/${gateway.code}/callback?orderNumber=${encodeURIComponent(
      createdOrder.orderNumber
    )}&orderKey=${encodeURIComponent(createdOrder.orderKey)}`;

    const paymentInit = await adapter.initiate({
      orderId: createdOrder.id,
      orderNumber: createdOrder.orderNumber,
      orderKey: createdOrder.orderKey,
      amountRial: createdOrder.totalRial,
      currency: "IRR",
      customerEmail,
      customerPhone: cleanShipping.phone,
      description: `سفارش ${createdOrder.orderNumber} — کیف هستی`,
      callbackUrl,
    });

    if (paymentInit.authority) {
      await db
        .update(orders)
        .set({ paymentAuthority: paymentInit.authority })
        .where(eq(orders.id, createdOrder.id));
    }

    await logTransactionalEmail({
      recipient: customerEmail,
      subject:
        input.locale === "fa"
          ? `تأیید ثبت سفارش ${createdOrder.orderNumber} — کیف هستی`
          : `Order Confirmation ${createdOrder.orderNumber} — HASTI BAGS`,
      templateCode: "order_confirmation",
      payload: {
        orderNumber: createdOrder.orderNumber,
        totalRial: createdOrder.totalRial,
        paymentGateway: gateway.code,
        status: createdOrder.status,
      },
    });

    await recordAuditLog({
      actorUserId: user?.id ?? null,
      actorEmail: customerEmail,
      action: "order.created",
      entityType: "order",
      entityId: createdOrder.id,
      details: { orderNumber: createdOrder.orderNumber, totalRial: createdOrder.totalRial, gateway: gateway.code },
      ipAddress: ip,
    });

    void dispatchWebhooks("order.created", {
      orderId: createdOrder.id,
      orderNumber: createdOrder.orderNumber,
      status: createdOrder.status,
      paymentStatus: createdOrder.paymentStatus,
      totalRial: createdOrder.totalRial,
      currency: "IRR",
    });

    return Response.json(
      {
        orderNumber: createdOrder.orderNumber,
        orderKey: createdOrder.orderKey,
        status: createdOrder.status,
        paymentStatus: createdOrder.paymentStatus,
        paymentMode: paymentInit.mode,
        redirectUrl: paymentInit.redirectUrl ?? null,
        instructionsFa: paymentInit.instructionsFa ?? gateway.instructionsFa,
        instructionsEn: paymentInit.instructionsEn ?? gateway.instructionsEn,
      },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof Error && err.message.startsWith("INSUFFICIENT_STOCK:")) {
      const name = err.message.split(":")[1] || "";
      return Response.json(
        { error: `موجودی کالای «${name}» برای تکمیل سفارش کافی نیست.` },
        { status: 409 }
      );
    }
    console.error("[Checkout POST Error]", err);
    return Response.json({ error: "خطا در ثبت سفارش" }, { status: 500 });
  }
}
