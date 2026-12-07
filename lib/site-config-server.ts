import { eq } from "drizzle-orm";
import { db, storeSettings, siteContents } from "@/db";
import {
  DEFAULT_APPEARANCE,
  buildDefaultSiteTexts,
  extractAppearanceFromSettings,
  mergeSiteTexts,
  type SiteAppearanceConfig,
  type SiteTextsMap,
} from "./site-config";

export async function loadServerSiteConfig(): Promise<{
  appearance: SiteAppearanceConfig;
  siteTexts: SiteTextsMap;
}> {
  try {
    const [appearanceRows, contentRows] = await Promise.all([
      db.select().from(storeSettings).where(eq(storeSettings.group, "appearance")),
      db.select().from(siteContents),
    ]);
    return {
      appearance: extractAppearanceFromSettings(appearanceRows),
      siteTexts: mergeSiteTexts(contentRows),
    };
  } catch {
    return {
      appearance: DEFAULT_APPEARANCE,
      siteTexts: buildDefaultSiteTexts(),
    };
  }
}
