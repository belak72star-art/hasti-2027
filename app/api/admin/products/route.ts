import { and, desc, eq, ilike, or, type SQL } from "drizzle-orm";
import { z } from "zod";
import { db, products, productCategories, productVariations } from "@/db";
import { handleAuthRouteError, recordAuditLog, requireAdmin } from "@/lib/auth";
import { tomanToRial } from "@/lib/currency";
import { getClientIp, sanitizePlainText } from "@/lib/security";
import { dispatchWebhooks } from "@/lib/webhooks";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    await requireAdmin();
    const { searchParams } = new URL(request.url);
    const q = searchParams.get("q")?.trim() || "";
    const status = searchParams.get("status")?.trim() || "all";

    const conditions: SQL[] = [];
    if (status !== "all") conditions.push(eq(products.status, status));
    if (q) {
      const pattern = `%${q}%`;
      conditions.push(
        or(
          ilike(products.nameFa, pattern),
          ilike(products.nameEn, pattern),
          ilike(products.sku, pattern),
          ilike(products.slug, pattern)
        )!
      );
    }

    const rows = await db
      .select()
      .from(products)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(products.updatedAt));

    const [cats, vars] = await Promise.all([
      db.select().from(productCategories),
      db.select().from(productVariations),
    ]);

    const catMap = new Map(cats.map((c) => [c.id, c]));
    const varMap = new Map<number, typeof vars>();
    for (const v of vars) {
      const list = varMap.get(v.productId) ?? [];
      list.push(v);
      varMap.set(v.productId, list);
    }

    return Response.json({
      items: rows.map((p) => ({
        ...p,
        category: p.categoryId ? catMap.get(p.categoryId) ?? null : null,
        variations: varMap.get(p.id) ?? [],
      })),
    });
  } catch (err) {
    return handleAuthRouteError(err);
  }
}

const variationInputSchema = z.object({
  sku: z.string().trim().min(2).max(80),
  labelFa: z.string().trim().min(1).max(120),
  labelEn: z.string().trim().min(1).max(120),
  swatchHex: z.string().trim().max(16).nullable().optional(),
  attributes: z.record(z.string(), z.string()).optional().default({}),
  regularPriceToman: z.number().min(0),
  salePriceToman: z.number().min(0).nullable().optional(),
  stockQuantity: z.number().int().min(0).default(0),
  imageUrl: z.string().trim().max(500).nullable().optional(),
  isActive: z.boolean().optional().default(true),
});

const galleryItemSchema = z.object({
  url: z.string().trim().min(1).max(500),
  altFa: z.string().trim().max(180).optional().default(""),
  altEn: z.string().trim().max(180).optional().default(""),
  isPrimary: z.boolean().optional().default(false),
});

const createProductSchema = z.object({
  slug: z.string().trim().min(2).max(120).regex(/^[a-z0-9-]+$/),
  sku: z.string().trim().min(2).max(80),
  nameFa: z.string().trim().min(2).max(160),
  nameEn: z.string().trim().min(2).max(160),
  shortDescriptionFa: z.string().max(600).optional().default(""),
  shortDescriptionEn: z.string().max(600).optional().default(""),
  descriptionFa: z.string().max(4000).optional().default(""),
  descriptionEn: z.string().max(4000).optional().default(""),
  status: z.enum(["published", "draft", "archived"]).default("draft"),
  productType: z.enum(["simple", "variable"]).default("simple"),
  regularPriceToman: z.number().positive(),
  salePriceToman: z.number().min(0).nullable().optional(),
  stockStatus: z.enum(["instock", "outofstock", "backorder"]).default("instock"),
  manageStock: z.boolean().default(true),
  stockQuantity: z.number().int().min(0).default(0),
  lowStockThreshold: z.number().int().min(0).default(3),
  weightGrams: z.number().int().min(0).optional().default(600),
  dimensionsCm: z
    .object({
      width: z.number().min(0),
      height: z.number().min(0),
      depth: z.number().min(0),
      strapDrop: z.number().min(0).optional(),
    })
    .nullable()
    .optional(),
  materialFa: z.string().max(200).optional().default(""),
  materialEn: z.string().max(200).optional().default(""),
  liningFa: z.string().max(200).optional().default(""),
  liningEn: z.string().max(200).optional().default(""),
  hardwareFa: z.string().max(200).optional().default(""),
  hardwareEn: z.string().max(200).optional().default(""),
  originFa: z.string().max(200).optional().default(""),
  originEn: z.string().max(200).optional().default(""),
  categoryId: z.number().int().positive().nullable().optional(),
  ribbonCode: z.string().max(32).nullable().optional(),
  isFeatured: z.boolean().optional().default(false),
  isNew: z.boolean().optional().default(false),
  gallery: z.array(galleryItemSchema).min(3, "هر محصول باید حداقل ۳ تصویر داشته باشد."),
  metadata: z.record(z.string(), z.string()).optional().default({}),
  variations: z.array(variationInputSchema).optional().default([]),
});

export async function POST(request: Request) {
  try {
    const admin = await requireAdmin();
    const body = await request.json().catch(() => null);
    const parsed = createProductSchema.safeParse(body);
    if (!parsed.success) {
      const errs = parsed.error.flatten().fieldErrors;
      const galleryErr = errs.gallery?.[0];
      return Response.json(
        { error: galleryErr || "اطلاعات محصول نامعتبر است.", details: errs },
        { status: 400 }
      );
    }

    const d = parsed.data;
    // SINGLE input boundary: convert Toman -> canonical Rial (IRR) ONCE
    const regularPriceRial = tomanToRial(d.regularPriceToman);
    const salePriceRial =
      d.salePriceToman && d.salePriceToman > 0 && d.salePriceToman < d.regularPriceToman
        ? tomanToRial(d.salePriceToman)
        : null;
    const isOnSale = salePriceRial !== null;

    const totalStock =
      d.productType === "variable" && d.variations.length > 0
        ? d.variations.reduce((s, v) => s + v.stockQuantity, 0)
        : d.stockQuantity;

    const [created] = await db
      .insert(products)
      .values({
        slug: d.slug.toLowerCase(),
        sku: sanitizePlainText(d.sku, 80),
        nameFa: sanitizePlainText(d.nameFa, 160),
        nameEn: sanitizePlainText(d.nameEn, 160),
        shortDescriptionFa: sanitizePlainText(d.shortDescriptionFa, 600),
        shortDescriptionEn: sanitizePlainText(d.shortDescriptionEn, 600),
        descriptionFa: sanitizePlainText(d.descriptionFa, 4000),
        descriptionEn: sanitizePlainText(d.descriptionEn, 4000),
        status: d.status,
        productType: d.productType,
        regularPriceRial,
        salePriceRial,
        stockStatus: d.manageStock && totalStock <= 0 ? "outofstock" : d.stockStatus,
        manageStock: d.manageStock,
        stockQuantity: totalStock,
        lowStockThreshold: d.lowStockThreshold,
        weightGrams: d.weightGrams,
        dimensionsCm: d.dimensionsCm ?? null,
        materialFa: sanitizePlainText(d.materialFa, 200),
        materialEn: sanitizePlainText(d.materialEn, 200),
        liningFa: sanitizePlainText(d.liningFa, 200),
        liningEn: sanitizePlainText(d.liningEn, 200),
        hardwareFa: sanitizePlainText(d.hardwareFa, 200),
        hardwareEn: sanitizePlainText(d.hardwareEn, 200),
        originFa: sanitizePlainText(d.originFa, 200),
        originEn: sanitizePlainText(d.originEn, 200),
        categoryId: d.categoryId ?? null,
        ribbonCode: d.ribbonCode || null,
        isFeatured: d.isFeatured,
        isNew: d.isNew,
        isOnSale,
        gallery: d.gallery.map((g, idx) => ({
          url: g.url,
          altFa: sanitizePlainText(g.altFa || d.nameFa, 180),
          altEn: sanitizePlainText(g.altEn || d.nameEn, 180),
          isPrimary: idx === 0 || Boolean(g.isPrimary),
        })),
        metadata: d.metadata,
        isSampleData: false,
      })
      .returning();

    if (d.productType === "variable" && d.variations.length > 0) {
      for (const v of d.variations) {
        const vReg = tomanToRial(v.regularPriceToman);
        const vSale =
          v.salePriceToman && v.salePriceToman > 0 && v.salePriceToman < v.regularPriceToman
            ? tomanToRial(v.salePriceToman)
            : null;
        await db.insert(productVariations).values({
          productId: created.id,
          sku: sanitizePlainText(v.sku, 80),
          labelFa: sanitizePlainText(v.labelFa, 120),
          labelEn: sanitizePlainText(v.labelEn, 120),
          swatchHex: v.swatchHex || null,
          attributes: v.attributes,
          regularPriceRial: vReg,
          salePriceRial: vSale,
          stockQuantity: v.stockQuantity,
          stockStatus: v.stockQuantity > 0 ? "instock" : "outofstock",
          imageUrl: v.imageUrl || null,
          isActive: v.isActive,
        });
      }
    }

    await recordAuditLog({
      actorUserId: admin.id,
      actorEmail: admin.email,
      action: "product.created",
      entityType: "product",
      entityId: created.id,
      details: { sku: created.sku, slug: created.slug, regularPriceRial },
      ipAddress: getClientIp(request),
    });

    void dispatchWebhooks("product.updated", { action: "created", productId: created.id, sku: created.sku });

    return Response.json({ product: created }, { status: 201 });
  } catch (err: unknown) {
    if (err && typeof err === "object" && "code" in err && (err as { code?: string }).code === "23505") {
      return Response.json({ error: "نامک (Slug) یا کد کالا (SKU) تکراری است." }, { status: 409 });
    }
    return handleAuthRouteError(err);
  }
}
