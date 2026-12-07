import { desc, eq, lte, sql } from "drizzle-orm";
import {
  db,
  orders,
  products,
  customers,
  productReviews,
  contactMessages,
  newsletterSignups,
} from "@/db";
import { handleAuthRouteError, requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await requireAdmin();

    const [
      allOrders,
      [{ totalProducts }],
      [{ sampleProducts }],
      [{ totalCustomers }],
      [{ pendingReviews }],
      [{ newMessages }],
      [{ newsletterCount }],
      lowStockProducts,
    ] = await Promise.all([
      db.select().from(orders).orderBy(desc(orders.createdAt)),
      db.select({ totalProducts: sql<number>`count(*)::int` }).from(products),
      db
        .select({ sampleProducts: sql<number>`count(*)::int` })
        .from(products)
        .where(eq(products.isSampleData, true)),
      db.select({ totalCustomers: sql<number>`count(*)::int` }).from(customers),
      db
        .select({ pendingReviews: sql<number>`count(*)::int` })
        .from(productReviews)
        .where(eq(productReviews.status, "pending")),
      db
        .select({ newMessages: sql<number>`count(*)::int` })
        .from(contactMessages)
        .where(eq(contactMessages.status, "new")),
      db.select({ newsletterCount: sql<number>`count(*)::int` }).from(newsletterSignups),
      db
        .select({
          id: products.id,
          nameFa: products.nameFa,
          nameEn: products.nameEn,
          sku: products.sku,
          stockQuantity: products.stockQuantity,
          lowStockThreshold: products.lowStockThreshold,
          stockStatus: products.stockStatus,
        })
        .from(products)
        .where(lte(products.stockQuantity, 5))
        .orderBy(products.stockQuantity)
        .limit(8),
    ]);

    const paidOrders = allOrders.filter((o) => o.paymentStatus === "paid");
    const grossRevenueRial = paidOrders.reduce((s, o) => s + o.totalRial, 0);
    const pendingRevenueRial = allOrders
      .filter((o) => o.paymentStatus === "pending" || o.paymentStatus === "unpaid")
      .filter((o) => o.status !== "cancelled" && o.status !== "refunded")
      .reduce((s, o) => s + o.totalRial, 0);
    const totalDiscountRial = paidOrders.reduce((s, o) => s + o.discountRial, 0);
    const sampleOrdersCount = allOrders.filter((o) => o.isSampleData).length;
    const avgOrderValueRial =
      paidOrders.length > 0 ? Math.round(grossRevenueRial / paidOrders.length) : 0;

    // 14-day revenue & order chart series (in canonical Rial + display Toman calculated once in UI or helper)
    const today = new Date();
    const chartMap = new Map<string, { date: string; revenueRial: number; ordersCount: number }>();
    for (let i = 13; i >= 0; i--) {
      const d = new Date(today.getTime() - i * 86400000);
      const key = d.toISOString().slice(0, 10);
      chartMap.set(key, { date: key, revenueRial: 0, ordersCount: 0 });
    }
    for (const o of allOrders) {
      if (o.status === "cancelled") continue;
      const key = new Date(o.createdAt).toISOString().slice(0, 10);
      const slot = chartMap.get(key);
      if (slot) {
        slot.ordersCount += 1;
        if (o.paymentStatus === "paid") {
          slot.revenueRial += o.totalRial;
        }
      }
    }

    const statusCounts: Record<string, number> = {};
    for (const o of allOrders) {
      statusCounts[o.status] = (statusCounts[o.status] ?? 0) + 1;
    }

    // Top products from non-cancelled orders
    const productSales = new Map<
      number,
      { productId: number; nameFa: string; nameEn: string; sku: string; units: number; revenueRial: number }
    >();
    for (const o of allOrders) {
      if (o.status === "cancelled" || o.status === "refunded") continue;
      for (const li of o.lineItems) {
        const prev = productSales.get(li.productId) ?? {
          productId: li.productId,
          nameFa: li.nameFa,
          nameEn: li.nameEn,
          sku: li.sku,
          units: 0,
          revenueRial: 0,
        };
        prev.units += li.quantity;
        prev.revenueRial += li.lineTotalRial;
        productSales.set(li.productId, prev);
      }
    }

    return Response.json({
      kpis: {
        grossRevenueRial,
        pendingRevenueRial,
        totalDiscountRial,
        avgOrderValueRial,
        totalOrders: allOrders.length,
        paidOrdersCount: paidOrders.length,
        totalProducts,
        totalCustomers,
        pendingReviews,
        newMessages,
        newsletterCount,
        sampleProducts,
        sampleOrdersCount,
      },
      revenueSeries: Array.from(chartMap.values()),
      statusCounts,
      topProducts: Array.from(productSales.values())
        .sort((a, b) => b.revenueRial - a.revenueRial)
        .slice(0, 6),
      lowStockProducts,
      recentOrders: allOrders.slice(0, 8).map((o) => ({
        id: o.id,
        orderNumber: o.orderNumber,
        customerName: o.customerName,
        customerEmail: o.customerEmail,
        status: o.status,
        paymentStatus: o.paymentStatus,
        paymentGatewayCode: o.paymentGatewayCode,
        totalRial: o.totalRial,
        isSampleData: o.isSampleData,
        createdAt: o.createdAt,
      })),
    });
  } catch (err) {
    return handleAuthRouteError(err);
  }
}
