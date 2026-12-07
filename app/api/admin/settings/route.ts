import { asc, eq } from "drizzle-orm";
import { z } from "zod";
import { db, storeSettings, paymentGateways, shippingTaxLocations } from "@/db";
import { handleAuthRouteError, recordAuditLog, requireAdmin } from "@/lib/auth";
import { getPaymentAdapter, listPaymentAdapterStatuses } from "@/lib/payment-adapters";
import { tomanToRial } from "@/lib/currency";
import { getClientIp, sanitizePlainText } from "@/lib/security";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await requireAdmin();
    const [settingsRows, gateways, locations] = await Promise.all([
      db.select().from(storeSettings).orderBy(asc(storeSettings.group), asc(storeSettings.key)),
      db.select().from(paymentGateways).orderBy(asc(paymentGateways.sortOrder)),
      db.select().from(shippingTaxLocations).orderBy(asc(shippingTaxLocations.priority)),
    ]);

    const adapterStatuses = listPaymentAdapterStatuses();
    const statusMap = new Map(adapterStatuses.map((a) => [a.code, a]));

    return Response.json({
      settings: settingsRows,
      gateways: gateways.map((g) => ({
        ...g,
        serverConfigured: statusMap.get(g.code)?.configured ?? false,
        missingEnvKeys: statusMap.get(g.code)?.missingEnvKeys ?? [],
      })),
      locations,
    });
  } catch (err) {
    return handleAuthRouteError(err);
  }
}

const patchSettingsSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("settings_group"),
    group: z.enum(["general", "inventory", "emails", "shipping", "payments", "security"]),
    entries: z.record(z.string(), z.unknown()),
  }),
  z.object({
    kind: z.literal("payment_gateway"),
    code: z.string().min(2).max(40),
    isEnabled: z.boolean(),
    isSandbox: z.boolean().optional(),
    instructionsFa: z.string().max(1000).optional(),
    instructionsEn: z.string().max(1000).optional(),
  }),
  z.object({
    kind: z.literal("shipping_location"),
    id: z.number().int().positive().optional(),
    countryCode: z.string().default("IR"),
    provinceCode: z.string().min(1).max(6),
    provinceNameFa: z.string().min(1).max(80),
    provinceNameEn: z.string().min(1).max(80),
    taxRatePercent: z.number().min(0).max(50),
    taxLabelFa: z.string().max(80).default("مالیات بر ارزش افزوده"),
    taxLabelEn: z.string().max(80).default("VAT"),
    isActive: z.boolean().default(true),
    priority: z.number().int().default(10),
    methods: z.array(
      z.object({
        id: z.string().min(1).max(64),
        titleFa: z.string().min(1).max(120),
        titleEn: z.string().min(1).max(120),
        costToman: z.number().min(0),
        freeOverToman: z.number().min(0).nullable().optional(),
        estimatedDaysFa: z.string().max(80),
        estimatedDaysEn: z.string().max(80),
        enabled: z.boolean().default(true),
      })
    ),
  }),
]);

export async function PATCH(request: Request) {
  try {
    const admin = await requireAdmin();
    const body = await request.json().catch(() => null);
    const parsed = patchSettingsSchema.safeParse(body);
    if (!parsed.success) {
      return Response.json({ error: "ورودی نامعتبر است." }, { status: 400 });
    }

    const ip = getClientIp(request);

    if (parsed.data.kind === "settings_group") {
      for (const [key, value] of Object.entries(parsed.data.entries)) {
        await db
          .insert(storeSettings)
          .values({ group: parsed.data.group, key, value, updatedAt: new Date() })
          .onConflictDoUpdate({
            target: storeSettings.key,
            set: { value, group: parsed.data.group, updatedAt: new Date() },
          });
      }
      await recordAuditLog({
        actorUserId: admin.id,
        actorEmail: admin.email,
        action: "settings.updated",
        entityType: "store_settings",
        entityId: parsed.data.group,
        ipAddress: ip,
      });
      return Response.json({ ok: true });
    }

    if (parsed.data.kind === "payment_gateway") {
      const adapter = getPaymentAdapter(parsed.data.code);
      if (parsed.data.isEnabled && adapter && !adapter.isConfigured()) {
        return Response.json(
          {
            error: `امکان فعال‌سازی درگاه ${parsed.data.code} بدون تنظیم متغیرهای محیطی (${adapter
              .missingEnvKeys()
              .join(", ")}) روی سرور وجود ندارد.`,
          },
          { status: 400 }
        );
      }
      const [updated] = await db
        .update(paymentGateways)
        .set({
          isEnabled: parsed.data.isEnabled,
          isSandbox: parsed.data.isSandbox ?? undefined,
          instructionsFa:
            parsed.data.instructionsFa !== undefined
              ? sanitizePlainText(parsed.data.instructionsFa, 1000)
              : undefined,
          instructionsEn:
            parsed.data.instructionsEn !== undefined
              ? sanitizePlainText(parsed.data.instructionsEn, 1000)
              : undefined,
          updatedAt: new Date(),
        })
        .where(eq(paymentGateways.code, parsed.data.code))
        .returning();

      return Response.json({ gateway: updated });
    }

    // shipping_location (Toman converted ONCE to canonical Rial)
    const d = parsed.data;
    const mappedMethods = d.methods.map((m) => ({
      id: sanitizePlainText(m.id, 64),
      titleFa: sanitizePlainText(m.titleFa, 120),
      titleEn: sanitizePlainText(m.titleEn, 120),
      costRial: tomanToRial(m.costToman),
      freeOverRial: m.freeOverToman && m.freeOverToman > 0 ? tomanToRial(m.freeOverToman) : null,
      estimatedDaysFa: sanitizePlainText(m.estimatedDaysFa, 80),
      estimatedDaysEn: sanitizePlainText(m.estimatedDaysEn, 80),
      enabled: m.enabled,
    }));

    if (d.id) {
      const [updated] = await db
        .update(shippingTaxLocations)
        .set({
          provinceNameFa: sanitizePlainText(d.provinceNameFa, 80),
          provinceNameEn: sanitizePlainText(d.provinceNameEn, 80),
          taxRatePercent: d.taxRatePercent,
          taxLabelFa: sanitizePlainText(d.taxLabelFa, 80),
          taxLabelEn: sanitizePlainText(d.taxLabelEn, 80),
          isActive: d.isActive,
          priority: d.priority,
          methods: mappedMethods,
          updatedAt: new Date(),
        })
        .where(eq(shippingTaxLocations.id, d.id))
        .returning();
      return Response.json({ location: updated });
    }

    const [created] = await db
      .insert(shippingTaxLocations)
      .values({
        countryCode: d.countryCode.toUpperCase(),
        provinceCode: d.provinceCode.toUpperCase(),
        provinceNameFa: sanitizePlainText(d.provinceNameFa, 80),
        provinceNameEn: sanitizePlainText(d.provinceNameEn, 80),
        taxRatePercent: d.taxRatePercent,
        taxLabelFa: sanitizePlainText(d.taxLabelFa, 80),
        taxLabelEn: sanitizePlainText(d.taxLabelEn, 80),
        isActive: d.isActive,
        priority: d.priority,
        methods: mappedMethods,
      })
      .returning();
    return Response.json({ location: created }, { status: 201 });
  } catch (err) {
    return handleAuthRouteError(err);
  }
}

export async function DELETE(request: Request) {
  try {
    await requireAdmin();
    const id = Number(new URL(request.url).searchParams.get("locationId"));
    if (!Number.isInteger(id) || id <= 0) return Response.json({ error: "Invalid ID" }, { status: 400 });
    await db.delete(shippingTaxLocations).where(eq(shippingTaxLocations.id, id));
    return Response.json({ ok: true });
  } catch (err) {
    return handleAuthRouteError(err);
  }
}
