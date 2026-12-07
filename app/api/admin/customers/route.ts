import { desc, eq } from "drizzle-orm";
import { z } from "zod";
import { db, customers } from "@/db";
import { handleAuthRouteError, requireAdmin } from "@/lib/auth";
import { sanitizePlainText } from "@/lib/security";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await requireAdmin();
    const items = await db.select().from(customers).orderBy(desc(customers.createdAt));
    return Response.json({ items });
  } catch (err) {
    return handleAuthRouteError(err);
  }
}

const patchSchema = z.object({
  id: z.number().int().positive(),
  fullName: z.string().trim().min(2).max(120).optional(),
  phone: z.string().trim().max(24).nullable().optional(),
  notes: z.string().max(1500).nullable().optional(),
});

export async function PATCH(request: Request) {
  try {
    await requireAdmin();
    const body = await request.json().catch(() => null);
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) return Response.json({ error: "ورودی نامعتبر است." }, { status: 400 });

    const d = parsed.data;
    const updates: Partial<typeof customers.$inferInsert> = { updatedAt: new Date() };
    if (d.fullName !== undefined) updates.fullName = sanitizePlainText(d.fullName, 120);
    if (d.phone !== undefined) updates.phone = sanitizePlainText(d.phone, 24) || null;
    if (d.notes !== undefined) updates.notes = sanitizePlainText(d.notes, 1500) || null;

    const [updated] = await db
      .update(customers)
      .set(updates)
      .where(eq(customers.id, d.id))
      .returning();

    return Response.json({ item: updated });
  } catch (err) {
    return handleAuthRouteError(err);
  }
}
