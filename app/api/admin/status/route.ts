import { desc, eq, lt, sql } from "drizzle-orm";
import {
  db,
  sessions,
  carts,
  emailLogs,
  auditLogs,
  contactMessages,
  newsletterSignups,
  products,
  orders,
  customers,
  users,
} from "@/db";
import { handleAuthRouteError, requireAdmin } from "@/lib/auth";
import { listPaymentAdapterStatuses } from "@/lib/payment-adapters";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await requireAdmin();
    const [
      dbCheck,
      [prodCount],
      [ordCount],
      [custCount],
      [userCount],
      [sessCount],
      [cartCount],
      recentEmails,
      recentAudits,
      messages,
      subscribers,
    ] = await Promise.all([
      db.execute(sql`SELECT version() AS version`),
      db.select({ c: sql<number>`count(*)::int` }).from(products),
      db.select({ c: sql<number>`count(*)::int` }).from(orders),
      db.select({ c: sql<number>`count(*)::int` }).from(customers),
      db.select({ c: sql<number>`count(*)::int` }).from(users),
      db.select({ c: sql<number>`count(*)::int` }).from(sessions),
      db.select({ c: sql<number>`count(*)::int` }).from(carts),
      db.select().from(emailLogs).orderBy(desc(emailLogs.createdAt)).limit(30),
      db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(40),
      db.select().from(contactMessages).orderBy(desc(contactMessages.createdAt)).limit(50),
      db.select().from(newsletterSignups).orderBy(desc(newsletterSignups.createdAt)).limit(100),
    ]);

    return Response.json({
      health: {
        databaseConnected: true,
        databaseEngine: String((dbCheck.rows?.[0] as { version?: string } | undefined)?.version ?? "PostgreSQL").slice(0, 60),
        runtime: "Next.js 16 (App Router) + React 19 + Drizzle ORM + PostgreSQL",
        canonicalCurrency: "IRR (Single-boundary 10 Rial = 1 Toman)",
        smtpConfigured: Boolean(process.env.SMTP_HOST && process.env.SMTP_USER),
        externalZipAttached: false,
        paymentAdapters: listPaymentAdapterStatuses(),
        counts: {
          products: prodCount.c,
          orders: ordCount.c,
          customers: custCount.c,
          users: userCount.c,
          activeSessions: sessCount.c,
          carts: cartCount.c,
        },
      },
      emailLogs: recentEmails,
      auditLogs: recentAudits,
      contactMessages: messages,
      newsletterSignups: subscribers,
    });
  } catch (err) {
    return handleAuthRouteError(err);
  }
}

export async function POST(request: Request) {
  try {
    await requireAdmin();
    const body = await request.json().catch(() => null);
    const now = new Date();

    if (body?.action === "prune_expired") {
      await db.delete(sessions).where(lt(sessions.expiresAt, now));
      await db.delete(carts).where(lt(carts.expiresAt, now));
      return Response.json({ ok: true, message: "نشست‌ها و سبدهای منقضی‌شده پاک‌سازی شدند." });
    }

    if (body?.action === "update_message_status" && Number.isInteger(Number(body?.id))) {
      const status = ["new", "read", "replied"].includes(body.status) ? body.status : "read";
      await db
        .update(contactMessages)
        .set({ status })
        .where(eq(contactMessages.id, Number(body.id)));
      return Response.json({ ok: true });
    }

    return Response.json({ error: "Unknown action" }, { status: 400 });
  } catch (err) {
    return handleAuthRouteError(err);
  }
}
