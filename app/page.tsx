import React from "react";
import { and, asc, desc, eq, sql } from "drizzle-orm";
import {
  db,
  products,
  productCategories,
  productRibbons,
  productVariations,
} from "@/db";
import { HomeView } from "@/components/HomeView";
import type { ProductCardData } from "@/components/ProductCard";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  let categoriesData: Array<{
    id: number;
    slug: string;
    nameFa: string;
    nameEn: string;
    descriptionFa: string | null;
    descriptionEn: string | null;
    imageUrl: string | null;
    productCount: number;
  }> = [];
  let featuredProducts: ProductCardData[] = [];
  let newProducts: ProductCardData[] = [];
  let saleProducts: ProductCardData[] = [];

  try {
    const [cats, counts, ribbons, allVars, published] = await Promise.all([
      db
        .select()
        .from(productCategories)
        .where(eq(productCategories.isActive, true))
        .orderBy(asc(productCategories.sortOrder)),
      db
        .select({
          categoryId: products.categoryId,
          count: sql<number>`count(*)::int`,
        })
        .from(products)
        .where(eq(products.status, "published"))
        .groupBy(products.categoryId),
      db.select().from(productRibbons),
      db.select().from(productVariations).where(eq(productVariations.isActive, true)),
      db
        .select()
        .from(products)
        .where(and(eq(products.status, "published")))
        .orderBy(desc(products.isFeatured), desc(products.createdAt)),
    ]);

    const countMap = new Map(counts.map((c) => [c.categoryId, c.count]));
    const catMap = new Map(cats.map((c) => [c.id, c]));
    const ribbonMap = new Map(ribbons.map((r) => [r.code, r]));
    const varMap = new Map<number, typeof allVars>();
    for (const v of allVars) {
      const list = varMap.get(v.productId) ?? [];
      list.push(v);
      varMap.set(v.productId, list);
    }

    categoriesData = cats.slice(0, 4).map((c) => ({
      ...c,
      productCount: countMap.get(c.id) ?? 0,
    }));

    const hydrate = (p: typeof products.$inferSelect): ProductCardData => ({
      ...p,
      category: p.categoryId ? catMap.get(p.categoryId) ?? null : null,
      ribbon: p.ribbonCode ? ribbonMap.get(p.ribbonCode) ?? null : null,
      variations: varMap.get(p.id) ?? [],
    });

    const hydratedAll = published.map(hydrate);
    featuredProducts = hydratedAll.filter((p) => p.isFeatured).slice(0, 4);
    if (featuredProducts.length < 4) {
      featuredProducts = hydratedAll.slice(0, 4);
    }
    newProducts = hydratedAll.filter((p) => p.isNew).slice(0, 4);
    if (newProducts.length === 0) newProducts = hydratedAll.slice(0, 4);
    saleProducts = hydratedAll.filter((p) => p.isOnSale).slice(0, 4);
    if (saleProducts.length === 0) saleProducts = hydratedAll.slice(0, 4);
  } catch (err) {
    console.error("[HomePage DB Notice]", err);
  }

  return (
    <HomeView
      categories={categoriesData}
      featuredProducts={featuredProducts}
      newProducts={newProducts}
      saleProducts={saleProducts}
    />
  );
}
