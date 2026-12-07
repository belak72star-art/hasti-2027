import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { db, productReviews, products } from "@/db";
import { handleAuthRouteError, requireAdmin } from "@/lib/auth";
import { sanitizePlainText } from "@/lib/security";

export const dynamic = "force-dynamic";

async function recomputeProductRating(productId: number) {
  const approved = await db
    .select({ rating: productReviews.rating })
    .from(productReviews)
    .where(and(eq(productReviews.productId, productId), eq(productReviews.status, "approved")));

  const count = approved.length;
  const avg = count > 0 ? Number((approved.reduce((s, r) => s + r.rating, 0) / count).toFixed(2)) : 0;
  await db
    .update(products)
    .set({ averageRating: avg, reviewCount: count, updatedAt: new Date() })
    .where(eq(products.id, productId));
}

export async function GET() {
  try {
    await requireAdmin();
    const rows = await db
      .select({
        id: productReviews.id,
        productId: productReviews.productId,
        productNameFa: products.nameFa,
        productNameEn: products.nameEn,
        productSlug: products.slug,
        authorName: productReviews.authorName,
        authorEmail: productReviews.authorEmail,
        rating: productReviews.rating,
        title: productReviews.title,
        comment: productReviews.comment,
        status: productReviews.status,
        isVerifiedPurchase: productReviews.isVerifiedPurchase,
        adminReply: productReviews.adminReply,
        createdAt: productReviews.createdAt,
      })
      .from(productReviews)
      .innerJoin(products, eq(productReviews.productId, products.id))
      .orderBy(desc(productReviews.createdAt));

    return Response.json({ items: rows });
  } catch (err) {
    return handleAuthRouteError(err);
  }
}

const patchSchema = z.object({
  id: z.number().int().positive(),
  status: z.enum(["pending", "approved", "rejected"]).optional(),
  adminReply: z.string().max(1000).nullable().optional(),
});

export async function PATCH(request: Request) {
  try {
    await requireAdmin();
    const body = await request.json().catch(() => null);
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) return Response.json({ error: "ورودی نامعتبر است." }, { status: 400 });

    const updates: Partial<typeof productReviews.$inferInsert> = {};
    if (parsed.data.status !== undefined) updates.status = parsed.data.status;
    if (parsed.data.adminReply !== undefined) {
      updates.adminReply = sanitizePlainText(parsed.data.adminReply, 1000) || null;
    }

    const [updated] = await db
      .update(productReviews)
      .set(updates)
      .where(eq(productReviews.id, parsed.data.id))
      .returning();

    if (updated) {
      await recomputeProductRating(updated.productId);
    }

    return Response.json({ item: updated });
  } catch (err) {
    return handleAuthRouteError(err);
  }
}

export async function DELETE(request: Request) {
  try {
    await requireAdmin();
    const id = Number(new URL(request.url).searchParams.get("id"));
    if (!Number.isInteger(id) || id <= 0) return Response.json({ error: "Invalid ID" }, { status: 400 });

    const [deleted] = await db
      .delete(productReviews)
      .where(eq(productReviews.id, id))
      .returning({ productId: productReviews.productId });

    if (deleted) {
      await recomputeProductRating(deleted.productId);
    }
    return Response.json({ ok: true });
  } catch (err) {
    return handleAuthRouteError(err);
  }
}
