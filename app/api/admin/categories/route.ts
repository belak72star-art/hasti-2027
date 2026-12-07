import { asc, eq } from "drizzle-orm";
import { z } from "zod";
import { db, productCategories } from "@/db";
import { handleAuthRouteError, recordAuditLog, requireAdmin } from "@/lib/auth";
import { getClientIp, sanitizePlainText } from "@/lib/security";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await requireAdmin();
    const items = await db
      .select()
      .from(productCategories)
      .orderBy(asc(productCategories.sortOrder), asc(productCategories.id));
    return Response.json({ items });
  } catch (err) {
    return handleAuthRouteError(err);
  }
}

const catSchema = z.object({
  id: z.number().int().positive().optional(),
  slug: z.string().trim().min(2).max(80).regex(/^[a-z0-9-]+$/),
  nameFa: z.string().trim().min(2).max(120),
  nameEn: z.string().trim().min(2).max(120),
  descriptionFa: z.string().max(400).optional().default(""),
  descriptionEn: z.string().max(400).optional().default(""),
  imageUrl: z.string().max(500).nullable().optional(),
  sortOrder: z.number().int().default(0),
  isActive: z.boolean().default(true),
});

export async function POST(request: Request) {
  try {
    const admin = await requireAdmin();
    const body = await request.json().catch(() => null);
    const parsed = catSchema.safeParse(body);
    if (!parsed.success) {
      return Response.json({ error: "اطلاعات دسته‌بندی نامعتبر است." }, { status: 400 });
    }
    const d = parsed.data;
    const [created] = await db
      .insert(productCategories)
      .values({
        slug: d.slug.toLowerCase(),
        nameFa: sanitizePlainText(d.nameFa, 120),
        nameEn: sanitizePlainText(d.nameEn, 120),
        descriptionFa: sanitizePlainText(d.descriptionFa, 400),
        descriptionEn: sanitizePlainText(d.descriptionEn, 400),
        imageUrl: d.imageUrl || null,
        sortOrder: d.sortOrder,
        isActive: d.isActive,
      })
      .returning();

    await recordAuditLog({
      actorUserId: admin.id,
      actorEmail: admin.email,
      action: "category.created",
      entityType: "category",
      entityId: created.id,
      ipAddress: getClientIp(request),
    });

    return Response.json({ item: created }, { status: 201 });
  } catch (err) {
    return handleAuthRouteError(err);
  }
}

export async function PATCH(request: Request) {
  try {
    await requireAdmin();
    const body = await request.json().catch(() => null);
    const parsed = catSchema.extend({ id: z.number().int().positive() }).safeParse(body);
    if (!parsed.success) {
      return Response.json({ error: "اطلاعات نامعتبر است." }, { status: 400 });
    }
    const d = parsed.data;
    const [updated] = await db
      .update(productCategories)
      .set({
        slug: d.slug.toLowerCase(),
        nameFa: sanitizePlainText(d.nameFa, 120),
        nameEn: sanitizePlainText(d.nameEn, 120),
        descriptionFa: sanitizePlainText(d.descriptionFa, 400),
        descriptionEn: sanitizePlainText(d.descriptionEn, 400),
        imageUrl: d.imageUrl || null,
        sortOrder: d.sortOrder,
        isActive: d.isActive,
        updatedAt: new Date(),
      })
      .where(eq(productCategories.id, d.id))
      .returning();
    return Response.json({ item: updated });
  } catch (err) {
    return handleAuthRouteError(err);
  }
}

export async function DELETE(request: Request) {
  try {
    await requireAdmin();
    const id = Number(new URL(request.url).searchParams.get("id"));
    if (!Number.isInteger(id) || id <= 0) {
      return Response.json({ error: "Invalid ID" }, { status: 400 });
    }
    await db.delete(productCategories).where(eq(productCategories.id, id));
    return Response.json({ ok: true });
  } catch (err) {
    return handleAuthRouteError(err);
  }
}
