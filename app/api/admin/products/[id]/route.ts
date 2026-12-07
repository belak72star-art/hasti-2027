import { eq } from "drizzle-orm";
import { z } from "zod";
import { db, products, productVariations } from "@/db";
import { handleAuthRouteError, recordAuditLog, requireAdmin } from "@/lib/auth";
import { tomanToRial } from "@/lib/currency";
import { getClientIp, sanitizePlainText } from "@/lib/security";
import { dispatchWebhooks } from "@/lib/webhooks";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const numericId = Number(id);
    if (!Number.isInteger(numericId) || numericId <= 0) {
      return Response.json({ error: "Invalid product ID" }, { status: 400 });
    }

    const [product] = await db.select().from(products).where(eq(products.id, numericId)).limit(1);
    if (!product) return Response.json({ error: "Product not found" }, { status: 404 });

    const variations = await db
      .select()
      .from(productVariations)
      .where(eq(productVariations.productId, numericId));

    return Response.json({ product: { ...product, variations } });
  } catch (err) {
    return handleAuthRouteError(err);
  }
}

const patchVariationSchema = z.object({
  id: z.number().int().positive().optional(),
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

const patchProductSchema = z.object({
  slug: z.string().trim().min(2).max(120).regex(/^[a-z0-9-]+$/).optional(),
  sku: z.string().trim().min(2).max(80).optional(),
  nameFa: z.string().trim().min(2).max(160).optional(),
  nameEn: z.string().trim().min(2).max(160).optional(),
  shortDescriptionFa: z.string().max(600).optional(),
  shortDescriptionEn: z.string().max(600).optional(),
  descriptionFa: z.string().max(4000).optional(),
  descriptionEn: z.string().max(4000).optional(),
  status: z.enum(["published", "draft", "archived"]).optional(),
  productType: z.enum(["simple", "variable"]).optional(),
  regularPriceToman: z.number().positive().optional(),
  salePriceToman: z.number().min(0).nullable().optional(),
  stockStatus: z.enum(["instock", "outofstock", "backorder"]).optional(),
  manageStock: z.boolean().optional(),
  stockQuantity: z.number().int().min(0).optional(),
  lowStockThreshold: z.number().int().min(0).optional(),
  weightGrams: z.number().int().min(0).optional(),
  dimensionsCm: z
    .object({
      width: z.number().min(0),
      height: z.number().min(0),
      depth: z.number().min(0),
      strapDrop: z.number().min(0).optional(),
    })
    .nullable()
    .optional(),
  materialFa: z.string().max(200).optional(),
  materialEn: z.string().max(200).optional(),
  liningFa: z.string().max(200).optional(),
  liningEn: z.string().max(200).optional(),
  hardwareFa: z.string().max(200).optional(),
  hardwareEn: z.string().max(200).optional(),
  originFa: z.string().max(200).optional(),
  originEn: z.string().max(200).optional(),
  categoryId: z.number().int().positive().nullable().optional(),
  ribbonCode: z.string().max(32).nullable().optional(),
  isFeatured: z.boolean().optional(),
  isNew: z.boolean().optional(),
  isSampleData: z.boolean().optional(),
  gallery: z
    .array(
      z.object({
        url: z.string().min(1).max(500),
        altFa: z.string().max(180).optional().default(""),
        altEn: z.string().max(180).optional().default(""),
        isPrimary: z.boolean().optional().default(false),
      })
    )
    .min(3, "هر محصول باید حداقل ۳ تصویر داشته باشد.")
    .optional(),
  metadata: z.record(z.string(), z.string()).optional(),
  variations: z.array(patchVariationSchema).optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdmin();
    const { id } = await context.params;
    const numericId = Number(id);
    if (!Number.isInteger(numericId) || numericId <= 0) {
      return Response.json({ error: "Invalid product ID" }, { status: 400 });
    }

    const [existing] = await db.select().from(products).where(eq(products.id, numericId)).limit(1);
    if (!existing) return Response.json({ error: "Product not found" }, { status: 404 });

    const body = await request.json().catch(() => null);
    const parsed = patchProductSchema.safeParse(body);
    if (!parsed.success) {
      const errs = parsed.error.flatten().fieldErrors;
      const galleryErr = errs.gallery?.[0];
      return Response.json(
        { error: galleryErr || "ورودی نامعتبر است.", details: errs },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const regularPriceRial =
      d.regularPriceToman !== undefined ? tomanToRial(d.regularPriceToman) : existing.regularPriceRial;

    let salePriceRial = existing.salePriceRial;
    if (d.salePriceToman !== undefined) {
      if (d.salePriceToman === null || d.salePriceToman <= 0) {
        salePriceRial = null;
      } else {
        const candidate = tomanToRial(d.salePriceToman);
        salePriceRial = candidate < regularPriceRial ? candidate : null;
      }
    }

    const updates: Partial<typeof products.$inferInsert> = {
      updatedAt: new Date(),
      regularPriceRial,
      salePriceRial,
      isOnSale: salePriceRial !== null && salePriceRial < regularPriceRial,
    };

    if (d.slug !== undefined) updates.slug = d.slug.toLowerCase();
    if (d.sku !== undefined) updates.sku = sanitizePlainText(d.sku, 80);
    if (d.nameFa !== undefined) updates.nameFa = sanitizePlainText(d.nameFa, 160);
    if (d.nameEn !== undefined) updates.nameEn = sanitizePlainText(d.nameEn, 160);
    if (d.shortDescriptionFa !== undefined) updates.shortDescriptionFa = sanitizePlainText(d.shortDescriptionFa, 600);
    if (d.shortDescriptionEn !== undefined) updates.shortDescriptionEn = sanitizePlainText(d.shortDescriptionEn, 600);
    if (d.descriptionFa !== undefined) updates.descriptionFa = sanitizePlainText(d.descriptionFa, 4000);
    if (d.descriptionEn !== undefined) updates.descriptionEn = sanitizePlainText(d.descriptionEn, 4000);
    if (d.status !== undefined) updates.status = d.status;
    if (d.productType !== undefined) updates.productType = d.productType;
    if (d.manageStock !== undefined) updates.manageStock = d.manageStock;
    if (d.stockQuantity !== undefined) updates.stockQuantity = d.stockQuantity;
    if (d.stockStatus !== undefined) updates.stockStatus = d.stockStatus;
    if (d.lowStockThreshold !== undefined) updates.lowStockThreshold = d.lowStockThreshold;
    if (d.weightGrams !== undefined) updates.weightGrams = d.weightGrams;
    if (d.dimensionsCm !== undefined) updates.dimensionsCm = d.dimensionsCm;
    if (d.materialFa !== undefined) updates.materialFa = sanitizePlainText(d.materialFa, 200);
    if (d.materialEn !== undefined) updates.materialEn = sanitizePlainText(d.materialEn, 200);
    if (d.liningFa !== undefined) updates.liningFa = sanitizePlainText(d.liningFa, 200);
    if (d.liningEn !== undefined) updates.liningEn = sanitizePlainText(d.liningEn, 200);
    if (d.hardwareFa !== undefined) updates.hardwareFa = sanitizePlainText(d.hardwareFa, 200);
    if (d.hardwareEn !== undefined) updates.hardwareEn = sanitizePlainText(d.hardwareEn, 200);
    if (d.originFa !== undefined) updates.originFa = sanitizePlainText(d.originFa, 200);
    if (d.originEn !== undefined) updates.originEn = sanitizePlainText(d.originEn, 200);
    if (d.categoryId !== undefined) updates.categoryId = d.categoryId;
    if (d.ribbonCode !== undefined) updates.ribbonCode = d.ribbonCode || null;
    if (d.isFeatured !== undefined) updates.isFeatured = d.isFeatured;
    if (d.isNew !== undefined) updates.isNew = d.isNew;
    if (d.isSampleData !== undefined) updates.isSampleData = d.isSampleData;
    if (d.gallery !== undefined) updates.gallery = d.gallery;
    if (d.metadata !== undefined) updates.metadata = d.metadata;

    if (d.variations !== undefined) {
      await db.delete(productVariations).where(eq(productVariations.productId, numericId));
      let varSum = 0;
      for (const v of d.variations) {
        varSum += v.stockQuantity;
        const vReg = tomanToRial(v.regularPriceToman);
        const vSale =
          v.salePriceToman && v.salePriceToman > 0 && v.salePriceToman < v.regularPriceToman
            ? tomanToRial(v.salePriceToman)
            : null;
        await db.insert(productVariations).values({
          productId: numericId,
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
      if ((d.productType ?? existing.productType) === "variable") {
        updates.stockQuantity = varSum;
        updates.stockStatus = varSum > 0 ? "instock" : "outofstock";
      }
    }

    const [updated] = await db
      .update(products)
      .set(updates)
      .where(eq(products.id, numericId))
      .returning();

    await recordAuditLog({
      actorUserId: admin.id,
      actorEmail: admin.email,
      action: "product.updated",
      entityType: "product",
      entityId: numericId,
      details: { sku: updated.sku, status: updated.status },
      ipAddress: getClientIp(request),
    });

    void dispatchWebhooks("product.updated", { action: "updated", productId: numericId, sku: updated.sku });

    return Response.json({ product: updated });
  } catch (err) {
    return handleAuthRouteError(err);
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdmin();
    const { id } = await context.params;
    const numericId = Number(id);
    if (!Number.isInteger(numericId) || numericId <= 0) {
      return Response.json({ error: "Invalid product ID" }, { status: 400 });
    }

    const [deleted] = await db
      .delete(products)
      .where(eq(products.id, numericId))
      .returning({ id: products.id, sku: products.sku });

    if (!deleted) return Response.json({ error: "Product not found" }, { status: 404 });

    await recordAuditLog({
      actorUserId: admin.id,
      actorEmail: admin.email,
      action: "product.deleted",
      entityType: "product",
      entityId: numericId,
      details: { sku: deleted.sku },
      ipAddress: getClientIp(request),
    });

    return Response.json({ ok: true });
  } catch (err) {
    return handleAuthRouteError(err);
  }
}
