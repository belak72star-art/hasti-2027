import { and, asc, eq, sql } from "drizzle-orm";
import { db, productCategories, products } from "@/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const cats = await db
      .select()
      .from(productCategories)
      .where(eq(productCategories.isActive, true))
      .orderBy(asc(productCategories.sortOrder), asc(productCategories.id));

    const counts = await db
      .select({
        categoryId: products.categoryId,
        count: sql<number>`count(*)::int`,
      })
      .from(products)
      .where(and(eq(products.status, "published")))
      .groupBy(products.categoryId);

    const countMap = new Map(counts.map((c) => [c.categoryId, c.count]));

    return Response.json({
      categories: cats.map((c) => ({
        ...c,
        productCount: countMap.get(c.id) ?? 0,
      })),
    });
  } catch (err) {
    console.error("[Categories Error]", err);
    return Response.json({ error: "Failed to load categories" }, { status: 500 });
  }
}
