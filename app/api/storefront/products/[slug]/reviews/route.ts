import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db, products, productReviews, orders } from "@/db";
import { getCurrentUser } from "@/lib/auth";
import { checkRateLimit, getClientIp, sanitizePlainText } from "@/lib/security";
import { dispatchWebhooks } from "@/lib/webhooks";

export const dynamic = "force-dynamic";

const schema = z.object({
  authorName: z.string().trim().min(2).max(100),
  authorEmail: z.string().trim().email().max(180),
  rating: z.number().int().min(1).max(5),
  title: z.string().trim().max(120).optional().default(""),
  comment: z.string().trim().min(5).max(1500),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const ip = getClientIp(request);
    const rl = checkRateLimit(`review:${ip}`, 8, 60_000);
    if (!rl.allowed) {
      return Response.json({ error: "تعداد ارسال دیدگاه بیش از حد مجاز است." }, { status: 429 });
    }

    const { slug } = await context.params;
    const [product] = await db
      .select({ id: products.id, nameFa: products.nameFa })
      .from(products)
      .where(and(eq(products.slug, slug), eq(products.status, "published")))
      .limit(1);

    if (!product) {
      return Response.json({ error: "محصول یافت نشد." }, { status: 404 });
    }

    const body = await request.json().catch(() => null);
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return Response.json({ error: "لطفاً اطلاعات دیدگاه را کامل و صحیح وارد کنید." }, { status: 400 });
    }

    const user = await getCurrentUser();
    const email = parsed.data.authorEmail.toLowerCase();

    // Check if verified paid purchase exists for this email & product
    const paidOrders = await db
      .select({ lineItems: orders.lineItems })
      .from(orders)
      .where(and(eq(orders.customerEmail, email), eq(orders.paymentStatus, "paid")));

    const isVerifiedPurchase = paidOrders.some((o) =>
      o.lineItems.some((li) => li.productId === product.id)
    );

    const [created] = await db
      .insert(productReviews)
      .values({
        productId: product.id,
        userId: user?.id ?? null,
        authorName: sanitizePlainText(parsed.data.authorName, 100),
        authorEmail: email,
        rating: parsed.data.rating,
        title: sanitizePlainText(parsed.data.title, 120) || null,
        comment: sanitizePlainText(parsed.data.comment, 1500),
        status: "pending", // Requires admin approval
        isVerifiedPurchase,
      })
      .returning();

    void dispatchWebhooks("review.created", {
      reviewId: created.id,
      productId: product.id,
      rating: created.rating,
      status: created.status,
    });

    return Response.json({ ok: true, reviewId: created.id, status: created.status }, { status: 201 });
  } catch (err) {
    console.error("[Review Submit Error]", err);
    return Response.json({ error: "خطا در ثبت دیدگاه" }, { status: 500 });
  }
}
