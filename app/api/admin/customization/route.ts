import { eq } from "drizzle-orm";
import { z } from "zod";
import { db, storeSettings, siteContents } from "@/db";
import { handleAuthRouteError, recordAuditLog, requireAdmin } from "@/lib/auth";
import {
  EDITABLE_TEXT_SECTIONS,
  buildDefaultSiteTexts,
  extractAppearanceFromSettings,
  mergeSiteTexts,
} from "@/lib/site-config";
import { getClientIp, sanitizePlainText } from "@/lib/security";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await requireAdmin();
    const [appearanceRows, contentRows] = await Promise.all([
      db.select().from(storeSettings).where(eq(storeSettings.group, "appearance")),
      db.select().from(siteContents),
    ]);

    return Response.json({
      appearance: extractAppearanceFromSettings(appearanceRows),
      siteTexts: mergeSiteTexts(contentRows),
    });
  } catch (err) {
    return handleAuthRouteError(err);
  }
}

const imageUrlSchema = z
  .string()
  .trim()
  .max(600)
  .refine(
    (v) =>
      v === "" ||
      v.startsWith("/") ||
      v.startsWith("https://") ||
      v.startsWith("http://"),
    "آدرس تصویر باید مسیر نسبی یا URL معتبر http/https باشد."
  );

const patchSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("appearance"),
    themePalette: z.enum(["gold-black", "cobalt-black", "crimson-black", "pink-black"]).optional(),
    imageShape: z.enum(["square", "circle", "arch"]).optional(),
    displayCurrency: z.enum(["TOMAN", "USD"]).optional(),
    usdRateToman: z.number().min(1000).max(50_000_000).optional(),
    heroBgUrl: imageUrlSchema.optional(),
    atelierBgUrl: imageUrlSchema.optional(),
    siteBgImageUrl: imageUrlSchema.optional(),
    siteBgOpacity: z.number().min(0).max(60).optional(),
    shopBannerUrl: imageUrlSchema.optional(),
    newsletterBgUrl: imageUrlSchema.optional(),
  }),
  z.object({
    kind: z.literal("site_texts"),
    sectionKey: z.string().min(2).max(64),
    fa: z.record(z.string(), z.string()),
    en: z.record(z.string(), z.string()),
  }),
  z.object({
    kind: z.literal("reset_texts"),
    sectionKey: z.string().min(2).max(64),
  }),
]);

export async function PATCH(request: Request) {
  try {
    const admin = await requireAdmin();
    const body = await request.json().catch(() => null);
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) {
      return Response.json(
        { error: "ورودی نامعتبر است.", details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const ip = getClientIp(request);

    if (parsed.data.kind === "appearance") {
      const d = parsed.data;
      const entries: Array<[string, unknown]> = [];
      if (d.themePalette !== undefined) entries.push(["theme_palette", d.themePalette]);
      if (d.imageShape !== undefined) entries.push(["image_shape", d.imageShape]);
      if (d.displayCurrency !== undefined) entries.push(["display_currency", d.displayCurrency]);
      if (d.usdRateToman !== undefined) entries.push(["usd_rate_toman", Math.round(d.usdRateToman)]);
      if (d.heroBgUrl !== undefined) entries.push(["hero_bg_url", d.heroBgUrl]);
      if (d.atelierBgUrl !== undefined) entries.push(["atelier_bg_url", d.atelierBgUrl]);
      if (d.siteBgImageUrl !== undefined) entries.push(["site_bg_image_url", d.siteBgImageUrl]);
      if (d.siteBgOpacity !== undefined) entries.push(["site_bg_opacity", Math.round(d.siteBgOpacity)]);
      if (d.shopBannerUrl !== undefined) entries.push(["shop_banner_url", d.shopBannerUrl]);
      if (d.newsletterBgUrl !== undefined) entries.push(["newsletter_bg_url", d.newsletterBgUrl]);

      for (const [key, value] of entries) {
        await db
          .insert(storeSettings)
          .values({ group: "appearance", key, value, updatedAt: new Date() })
          .onConflictDoUpdate({
            target: storeSettings.key,
            set: { group: "appearance", value, updatedAt: new Date() },
          });
      }

      const appearanceRows = await db
        .select()
        .from(storeSettings)
        .where(eq(storeSettings.group, "appearance"));

      await recordAuditLog({
        actorUserId: admin.id,
        actorEmail: admin.email,
        action: "site.appearance_updated",
        entityType: "store_settings",
        entityId: "appearance",
        details: Object.fromEntries(entries),
        ipAddress: ip,
      });

      return Response.json({
        ok: true,
        appearance: extractAppearanceFromSettings(appearanceRows),
      });
    }

    const allowedKeys = new Set(EDITABLE_TEXT_SECTIONS.map((s) => s.sectionKey));
    if (!allowedKeys.has(parsed.data.sectionKey)) {
      return Response.json({ error: "بخش متنی معتبر نیست." }, { status: 400 });
    }

    if (parsed.data.kind === "reset_texts") {
      const defaults = buildDefaultSiteTexts()[parsed.data.sectionKey];
      await db
        .insert(siteContents)
        .values({
          sectionKey: parsed.data.sectionKey,
          localeData: defaults,
          updatedAt: new Date(),
        })
        .onConflictDoUpdate({
          target: siteContents.sectionKey,
          set: { localeData: defaults, updatedAt: new Date() },
        });
      const contentRows = await db.select().from(siteContents);
      return Response.json({ ok: true, siteTexts: mergeSiteTexts(contentRows) });
    }

    const cleanFa: Record<string, string> = {};
    const cleanEn: Record<string, string> = {};
    for (const [k, v] of Object.entries(parsed.data.fa)) {
      cleanFa[sanitizePlainText(k, 64)] = sanitizePlainText(v, 2500);
    }
    for (const [k, v] of Object.entries(parsed.data.en)) {
      cleanEn[sanitizePlainText(k, 64)] = sanitizePlainText(v, 2500);
    }

    await db
      .insert(siteContents)
      .values({
        sectionKey: parsed.data.sectionKey,
        localeData: { fa: cleanFa, en: cleanEn },
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: siteContents.sectionKey,
        set: { localeData: { fa: cleanFa, en: cleanEn }, updatedAt: new Date() },
      });

    await recordAuditLog({
      actorUserId: admin.id,
      actorEmail: admin.email,
      action: "site.texts_updated",
      entityType: "site_contents",
      entityId: parsed.data.sectionKey,
      ipAddress: ip,
    });

    const contentRows = await db.select().from(siteContents);
    return Response.json({ ok: true, siteTexts: mergeSiteTexts(contentRows) });
  } catch (err) {
    return handleAuthRouteError(err);
  }
}
