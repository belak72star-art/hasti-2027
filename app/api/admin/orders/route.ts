import { and, desc, eq, ilike, or, type SQL } from "drizzle-orm";
import { db, orders } from "@/db";
import { handleAuthRouteError, requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    await requireAdmin();
    const { searchParams } = new URL(request.url);
    const q = searchParams.get("q")?.trim() || "";
    const status = searchParams.get("status")?.trim() || "all";

    const conditions: SQL[] = [];
    if (status !== "all") conditions.push(eq(orders.status, status));
    if (q) {
      const pattern = `%${q}%`;
      conditions.push(
        or(
          ilike(orders.orderNumber, pattern),
          ilike(orders.customerName, pattern),
          ilike(orders.customerEmail, pattern),
          ilike(orders.customerPhone, pattern)
        )!
      );
    }

    const items = await db
      .select()
      .from(orders)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(orders.createdAt));

    return Response.json({ items });
  } catch (err) {
    return handleAuthRouteError(err);
  }
}
