import { asc, eq } from "drizzle-orm";
import { db, storeSettings, siteContents, paymentGateways } from "@/db";
import { getPaymentAdapter } from "@/lib/payment-adapters";
import { IRAN_PROVINCES, SUPPORTED_COUNTRIES } from "@/lib/iran-provinces";
import { CANONICAL_CURRENCY_ISO, RIAL_PER_TOMAN } from "@/lib/currency";
import { extractAppearanceFromSettings, mergeSiteTexts } from "@/lib/site-config";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const [generalRows, appearanceRows, contentRows, gatewayRows] = await Promise.all([
      db.select().from(storeSettings).where(eq(storeSettings.group, "general")),
      db.select().from(storeSettings).where(eq(storeSettings.group, "appearance")),
      db.select().from(siteContents),
      db.select().from(paymentGateways).orderBy(asc(paymentGateways.sortOrder)),
    ]);

    const settings: Record<string, unknown> = {};
    for (const row of generalRows) {
      settings[row.key] = row.value;
    }

    const appearance = extractAppearanceFromSettings(appearanceRows);
    const siteTexts = mergeSiteTexts(contentRows);

    const content: Record<string, unknown> = {};
    for (const row of contentRows) {
      content[row.sectionKey] = {
        localeData: row.localeData,
        mediaUrls: row.mediaUrls,
      };
    }

    const enrichedGateways = gatewayRows.map((g) => {
      const adapter = getPaymentAdapter(g.code);
      const serverConfigured = adapter ? adapter.isConfigured() : false;
      return {
        code: g.code,
        titleFa: g.titleFa,
        titleEn: g.titleEn,
        descriptionFa: g.descriptionFa,
        descriptionEn: g.descriptionEn,
        instructionsFa: g.instructionsFa,
        instructionsEn: g.instructionsEn,
        isEnabled: g.isEnabled && serverConfigured,
        dbEnabled: g.isEnabled,
        serverConfigured,
        missingEnvKeys: adapter ? adapter.missingEnvKeys() : [],
      };
    });

    return Response.json({
      settings,
      appearance,
      siteTexts,
      content,
      currency: {
        iso: CANONICAL_CURRENCY_ISO,
        displayCode: appearance.displayCurrency,
        displayFa: appearance.displayCurrency === "USD" ? "دلار" : "تومان",
        displayEn: appearance.displayCurrency === "USD" ? "USD" : "Toman",
        rialPerToman: RIAL_PER_TOMAN,
        usdRateToman: appearance.usdRateToman,
        decimals: 0,
      },
      countries: SUPPORTED_COUNTRIES.map((c) => ({
        ...c,
        provinces: c.code === "IR" ? IRAN_PROVINCES : [],
      })),
      paymentGateways: enrichedGateways,
    });
  } catch (err) {
    console.error("[Public Settings Error]", err);
    return Response.json({ error: "Failed to load settings" }, { status: 500 });
  }
}
