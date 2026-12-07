import { and, asc, desc, eq, ne } from "drizzle-orm";
import {
  db,
  products,
  productCategories,
  productRibbons,
  productVariations,
  productReviews,
  productAttributes,
  productAttributeTerms,
} from "@/db";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const [product] = await db
      .select()
      .from(products)
      .where(and(eq(products.slug, slug), eq(products.status, "published")))
      .limit(1);

    if (!product) {
      return Response.json({ error: "Product not found" }, { status: 404 });
    }

    const [variations, reviews, categoryRows, ribbonRows, attrRows, termRows] =
      await Promise.all([
        db
          .select()
          .from(productVariations)
          .where(
            and(
              eq(productVariations.productId, product.id),
              eq(productVariations.isActive, true)
            )
          )
          .orderBy(asc(productVariations.id)),
        db
          .select({
            id: productReviews.id,
            authorName: productReviews.authorName,
            rating: productReviews.rating,
            title: productReviews.title,
            comment: productReviews.comment,
            isVerifiedPurchase: productReviews.isVerifiedPurchase,
            adminReply: productReviews.adminReply,
            createdAt: productReviews.createdAt,
          })
          .from(productReviews)
          .where(
            and(
              eq(productReviews.productId, product.id),
              eq(productReviews.status, "approved")
            )
          )
          .orderBy(desc(productReviews.createdAt)),
        product.categoryId
          ? db
              .select()
              .from(productCategories)
              .where(eq(productCategories.id, product.categoryId))
              .limit(1)
          : Promise.resolve([]),
        product.ribbonCode
          ? db
              .select()
              .from(productRibbons)
              .where(eq(productRibbons.code, product.ribbonCode))
              .limit(1)
          : Promise.resolve([]),
        db
          .select()
          .from(productAttributes)
          .orderBy(asc(productAttributes.sortOrder)),
        db
          .select()
          .from(productAttributeTerms)
          .orderBy(asc(productAttributeTerms.sortOrder)),
      ]);

    const attributesMeta = attrRows.map((a) => ({
      slug: a.slug,
      nameFa: a.nameFa,
      nameEn: a.nameEn,
      type: a.type as "color" | "select" | "text",
      terms: termRows
        .filter((t) => t.attributeId === a.id)
        .map((t) => ({
          slug: t.slug,
          nameFa: t.nameFa,
          nameEn: t.nameEn,
          swatchHex: t.swatchHex,
        })),
    }));

    const relatedRows = await db
      .select()
      .from(products)
      .where(and(eq(products.status, "published"), ne(products.id, product.id)))
      .orderBy(desc(products.isFeatured), desc(products.createdAt))
      .limit(4);

    const allCats = await db.select().from(productCategories);
    const allRibbons = await db.select().from(productRibbons);
    const catMap = new Map(allCats.map((c) => [c.id, c]));
    const ribbonMap = new Map(allRibbons.map((r) => [r.code, r]));

    const related = relatedRows.map((p) => ({
      ...p,
      category: p.categoryId ? catMap.get(p.categoryId) ?? null : null,
      ribbon: p.ribbonCode ? ribbonMap.get(p.ribbonCode) ?? null : null,
    }));

    return Response.json({
      product: {
        ...product,
        category: categoryRows[0] ?? null,
        ribbon: ribbonRows[0] ?? null,
        variations,
      },
      attributesMeta,
      reviews,
      related,
    });
  } catch (err) {
    console.error("[Product Detail Error]", err);
    return Response.json({ error: "Failed to load product" }, { status: 500 });
  }
}
