import { asc, eq } from "drizzle-orm";
import { z } from "zod";
import { db, productAttributes, productAttributeTerms } from "@/db";
import { handleAuthRouteError, requireAdmin } from "@/lib/auth";
import { sanitizePlainText } from "@/lib/security";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await requireAdmin();
    const [attrs, terms] = await Promise.all([
      db.select().from(productAttributes).orderBy(asc(productAttributes.sortOrder)),
      db.select().from(productAttributeTerms).orderBy(asc(productAttributeTerms.sortOrder)),
    ]);

    return Response.json({
      items: attrs.map((a) => ({
        ...a,
        terms: terms.filter((t) => t.attributeId === a.id),
      })),
    });
  } catch (err) {
    return handleAuthRouteError(err);
  }
}

const createAttrSchema = z.object({
  kind: z.literal("attribute"),
  slug: z.string().trim().min(2).max(60).regex(/^[a-z0-9-]+$/),
  nameFa: z.string().trim().min(1).max(100),
  nameEn: z.string().trim().min(1).max(100),
  type: z.enum(["color", "select", "text"]).default("select"),
});

const createTermSchema = z.object({
  kind: z.literal("term"),
  attributeId: z.number().int().positive(),
  slug: z.string().trim().min(1).max(60).regex(/^[a-z0-9-]+$/),
  nameFa: z.string().trim().min(1).max(100),
  nameEn: z.string().trim().min(1).max(100),
  swatchHex: z.string().trim().max(16).nullable().optional(),
});

export async function POST(request: Request) {
  try {
    await requireAdmin();
    const body = await request.json().catch(() => null);
    if (body?.kind === "term") {
      const parsed = createTermSchema.safeParse(body);
      if (!parsed.success) return Response.json({ error: "ورودی مقدار نامعتبر است." }, { status: 400 });
      const [created] = await db
        .insert(productAttributeTerms)
        .values({
          attributeId: parsed.data.attributeId,
          slug: parsed.data.slug.toLowerCase(),
          nameFa: sanitizePlainText(parsed.data.nameFa, 100),
          nameEn: sanitizePlainText(parsed.data.nameEn, 100),
          swatchHex: parsed.data.swatchHex || null,
        })
        .returning();
      return Response.json({ item: created }, { status: 201 });
    }

    const parsed = createAttrSchema.safeParse(body);
    if (!parsed.success) return Response.json({ error: "ورودی ویژگی نامعتبر است." }, { status: 400 });
    const [created] = await db
      .insert(productAttributes)
      .values({
        slug: parsed.data.slug.toLowerCase(),
        nameFa: sanitizePlainText(parsed.data.nameFa, 100),
        nameEn: sanitizePlainText(parsed.data.nameEn, 100),
        type: parsed.data.type,
      })
      .returning();
    return Response.json({ item: created }, { status: 201 });
  } catch (err) {
    return handleAuthRouteError(err);
  }
}

export async function DELETE(request: Request) {
  try {
    await requireAdmin();
    const url = new URL(request.url);
    const kind = url.searchParams.get("kind") || "attribute";
    const id = Number(url.searchParams.get("id"));
    if (!Number.isInteger(id) || id <= 0) return Response.json({ error: "Invalid ID" }, { status: 400 });

    if (kind === "term") {
      await db.delete(productAttributeTerms).where(eq(productAttributeTerms.id, id));
    } else {
      await db.delete(productAttributes).where(eq(productAttributes.id, id));
    }
    return Response.json({ ok: true });
  } catch (err) {
    return handleAuthRouteError(err);
  }
}
