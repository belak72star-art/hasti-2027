import { and, asc, desc, eq, gte, ilike, lte, or, sql, type SQL } from "drizzle-orm";
import { db, products, productCategories, productRibbons, productVariations } from "@/db";
import { tomanToRial } from "@/lib/currency";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const q = searchParams.get("q")?.trim() || "";
    const categorySlug = searchParams.get("category")?.trim() || "";
    const isNew = searchParams.get("isNew") === "true";
    const isFeatured = searchParams.get("isFeatured") === "true";
    const isOnSale = searchParams.get("isOnSale") === "true";
    const inStock = searchParams.get("inStock") === "true";
    const minTomanRaw = Number(searchParams.get("minToman"));
    const maxTomanRaw = Number(searchParams.get("maxToman"));
    const sort = searchParams.get("sort") || "featured";
    const page = Math.max(1, Number(searchParams.get("page")) || 1);
    const limit = Math.min(48, Math.max(1, Number(searchParams.get("limit")) || 24));

    const conditions: SQL[] = [eq(products.status, "published")];

    if (q) {
      const pattern = `%${q}%`;
      conditions.push(
        or(
          ilike(products.nameFa, pattern),
          ilike(products.nameEn, pattern),
          ilike(products.sku, pattern),
          ilike(products.materialFa, pattern),
          ilike(products.materialEn, pattern),
          ilike(products.shortDescriptionFa, pattern),
          ilike(products.shortDescriptionEn, pattern)
        )!
      );
    }

    if (categorySlug && categorySlug !== "all") {
      const [cat] = await db
        .select({ id: productCategories.id })
        .from(productCategories)
        .where(eq(productCategories.slug, categorySlug))
        .limit(1);
      if (cat) {
        conditions.push(eq(products.categoryId, cat.id));
      } else {
        return Response.json({ items: [], total: 0, page, limit });
      }
    }

    if (isNew) conditions.push(eq(products.isNew, true));
    if (isFeatured) conditions.push(eq(products.isFeatured, true));
    if (isOnSale) conditions.push(eq(products.isOnSale, true));
    if (inStock) conditions.push(eq(products.stockStatus, "instock"));

    // Input boundary: minToman/maxToman converted ONCE to canonical Rial
    const effectivePriceExpr = sql<number>`COALESCE(${products.salePriceRial}, ${products.regularPriceRial})`;
    if (Number.isFinite(minTomanRaw) && minTomanRaw > 0) {
      conditions.push(gte(effectivePriceExpr, tomanToRial(minTomanRaw)));
    }
    if (Number.isFinite(maxTomanRaw) && maxTomanRaw > 0) {
      conditions.push(lte(effectivePriceExpr, tomanToRial(maxTomanRaw)));
    }

    let orderByClause = [desc(products.isFeatured), desc(products.createdAt)];
    if (sort === "newest") orderByClause = [desc(products.isNew), desc(products.createdAt)];
    else if (sort === "price_asc") orderByClause = [asc(effectivePriceExpr)];
    else if (sort === "price_desc") orderByClause = [desc(effectivePriceExpr)];
    else if (sort === "rating") orderByClause = [desc(products.averageRating), desc(products.reviewCount)];

    const whereClause = and(...conditions);

    const [{ count }] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(products)
      .where(whereClause);

    const rows = await db
      .select()
      .from(products)
      .where(whereClause)
      .orderBy(...orderByClause)
      .limit(limit)
      .offset((page - 1) * limit);

    const allCats = await db.select().from(productCategories);
    const allRibbons = await db.select().from(productRibbons);
    const allVars = await db.select().from(productVariations).where(eq(productVariations.isActive, true));

    const catMap = new Map(allCats.map((c) => [c.id, c]));
    const ribbonMap = new Map(allRibbons.map((r) => [r.code, r]));
    const varMap = new Map<number, typeof allVars>();
    for (const v of allVars) {
      const list = varMap.get(v.productId) ?? [];
      list.push(v);
      varMap.set(v.productId, list);
    }

    const items = rows.map((p) => ({
      ...p,
      category: p.categoryId ? catMap.get(p.categoryId) ?? null : null,
      ribbon: p.ribbonCode ? ribbonMap.get(p.ribbonCode) ?? null : null,
      variations: varMap.get(p.id) ?? [],
    }));

    return Response.json({ items, total: count, page, limit });
  } catch (err) {
    console.error("[Storefront Products Error]", err);
    return Response.json({ error: "Failed to load products" }, { status: 500 });
  }
}
