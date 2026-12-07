import { desc, eq, or } from "drizzle-orm";
import { db, orders } from "@/db";
import { handleAuthRouteError, requireAuth } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await requireAuth();
    const list = await db
      .select({
        id: orders.id,
        orderNumber: orders.orderNumber,
        orderKey: orders.orderKey,
        status: orders.status,
        paymentStatus: orders.paymentStatus,
        paymentGatewayCode: orders.paymentGatewayCode,
        totalRial: orders.totalRial,
        lineItems: orders.lineItems,
        trackingCode: orders.trackingCode,
        isSampleData: orders.isSampleData,
        createdAt: orders.createdAt,
      })
      .from(orders)
      .where(or(eq(orders.userId, user.id), eq(orders.customerEmail, user.email.toLowerCase())))
      .orderBy(desc(orders.createdAt));

    return Response.json({ orders: list });
  } catch (err) {
    return handleAuthRouteError(err);
  }
}
