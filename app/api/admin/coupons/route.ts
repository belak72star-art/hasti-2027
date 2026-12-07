import { desc, eq } from "drizzle-orm";
import { z } from "zod";
import { db, coupons } from "@/db";
import { handleAuthRouteError, requireAdmin } from "@/lib/auth";
import { tomanToRial } from "@/lib/currency";
import { sanitizePlainText } from "@/lib/security";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await requireAdmin();
    const items = await db.select().from(coupons).orderBy(desc(coupons.createdAt));
    return Response.json({ items });
  } catch (err) {
    return handleAuthRouteError(err);
  }
}

const couponSchema = z.object({
  id: z.number().int().positive().optional(),
  code: z.string().trim().min(3).max(40),
  descriptionFa: z.string().max(300).optional().default(""),
  descriptionEn: z.string().max(300).optional().default(""),
  discountType: z.enum(["percent", "fixed_rial"]),
  amountValue: z.number().positive(), // if percent: 1..100, if fixed_rial: entered in TOMAN at input boundary!
  minOrderToman: z.number().min(0).default(0),
  maxDiscountToman: z.number().min(0).nullable().optional(),
  usageLimit: z.number().int().min(1).nullable().optional(),
  expiresAt: z.string().nullable().optional(),
  isActive: z.boolean().default(true),
});

export async function POST(request: Request) {
  try {
    await requireAdmin();
    const body = await request.json().catch(() => null);
    const parsed = couponSchema.safeParse(body);
    if (!parsed.success) return Response.json({ error: "اطلاعات کوپن نامعتبر است." }, { status: 400 });

    const d = parsed.data;
    const amountCanonical =
      d.discountType === "percent"
        ? Math.min(100, Math.max(1, Math.round(d.amountValue)))
        : tomanToRial(d.amountValue);

    const [created] = await db
      .insert(coupons)
      .values({
        code: d.code.toUpperCase().replace(/[^A-Z0-9_-]/g, ""),
        descriptionFa: sanitizePlainText(d.descriptionFa, 300),
        descriptionEn: sanitizePlainText(d.descriptionEn, 300),
        discountType: d.discountType,
        amount: amountCanonical,
        minOrderRial: tomanToRial(d.minOrderToman),
        maxDiscountRial: d.maxDiscountToman ? tomanToRial(d.maxDiscountToman) : null,
        usageLimit: d.usageLimit ?? null,
        expiresAt: d.expiresAt ? new Date(d.expiresAt) : null,
        isActive: d.isActive,
      })
      .returning();
    return Response.json({ item: created }, { status: 201 });
  } catch (err) {
    return handleAuthRouteError(err);
  }
}

export async function PATCH(request: Request) {
  try {
    await requireAdmin();
    const body = await request.json().catch(() => null);
    const id = Number(body?.id);
    if (!Number.isInteger(id) || id <= 0) return Response.json({ error: "Invalid ID" }, { status: 400 });

    const [existing] = await db.select().from(coupons).where(eq(coupons.id, id)).limit(1);
    if (!existing) return Response.json({ error: "Not found" }, { status: 404 });

    const [updated] = await db
      .update(coupons)
      .set({
        isActive: typeof body.isActive === "boolean" ? body.isActive : existing.isActive,
        updatedAt: new Date(),
      })
      .where(eq(coupons.id, id))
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
    if (!Number.isInteger(id) || id <= 0) return Response.json({ error: "Invalid ID" }, { status: 400 });
    await db.delete(coupons).where(eq(coupons.id, id));
    return Response.json({ ok: true });
  } catch (err) {
    return handleAuthRouteError(err);
  }
}
