"use client";

import React, { useEffect, useState } from "react";
import {
  Check,
  Coins,
  Image as ImageIcon,
  Palette,
  Save,
  Shapes,
  Trash2,
} from "lucide-react";
import {
  IMAGE_SHAPES,
  THEME_PALETTES,
  type DisplayCurrencyId,
  type ImageShapeId,
  type SiteAppearanceConfig,
  type ThemePaletteId,
} from "@/lib/site-config";
import {
  formatLocalizedNumber,
  formatPriceFromRial,
  tomanToRial,
  type AppLocale,
} from "@/lib/currency";
import { useStorefront } from "@/components/StorefrontProvider";
import { MediaUploader, PageHeader } from "./AdminPrimitives";

export function AdminAppearanceSection({
  locale,
  notify,
}: {
  locale: AppLocale;
  notify: (msg: string, tone?: "gold" | "error" | "success") => void;
}) {
  const { appearance, setAppearanceLocal, refreshSiteConfig } = useStorefront();
  const [draft, setDraft] = useState<SiteAppearanceConfig>(appearance);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setDraft(appearance);
  }, [appearance]);

  const applyAndPreview = (patch: Partial<SiteAppearanceConfig>) => {
    const next = { ...draft, ...patch };
    setDraft(next);
    // Live preview immediately on documentElement
    setAppearanceLocal(next);
  };

  const saveAll = async (override?: SiteAppearanceConfig) => {
    const target = override ?? draft;
    setSaving(true);
    try {
      const res = await fetch("/api/admin/customization", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "appearance",
          themePalette: target.themePalette,
          imageShape: target.imageShape,
          displayCurrency: target.displayCurrency,
          usdRateToman: Math.max(1000, Math.round(Number(target.usdRateToman) || 85000)),
          heroBgUrl: target.heroBgUrl,
          atelierBgUrl: target.atelierBgUrl,
          siteBgImageUrl: target.siteBgImageUrl,
          siteBgOpacity: target.siteBgOpacity,
          shopBannerUrl: target.shopBannerUrl,
          newsletterBgUrl: target.newsletterBgUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error || "خطا در ذخیره تنظیمات ظاهر", "error");
        return;
      }
      if (data.appearance) {
        setDraft(data.appearance);
        setAppearanceLocal(data.appearance);
      } else {
        await refreshSiteConfig();
      }
      notify(
        locale === "fa"
          ? "تغییرات ظاهر، تم، فرم تصاویر و واحد قیمت در کل سایت ذخیره و اعمال شد."
          : "Appearance, palette, image shape & currency saved and applied site-wide.",
        "success"
      );
    } finally {
      setSaving(false);
    }
  };

  const sampleBagRial = tomanToRial(18500000);

  const bgSlots: Array<{
    key: keyof Pick<
      SiteAppearanceConfig,
      "heroBgUrl" | "atelierBgUrl" | "siteBgImageUrl" | "shopBannerUrl" | "newsletterBgUrl"
    >;
    titleFa: string;
    titleEn: string;
    descFa: string;
    descEn: string;
    optional?: boolean;
  }> = [
    {
      key: "heroBgUrl",
      titleFa: "تصویر پس‌زمینه اصلی (Hero صفحه اول)",
      titleEn: "Homepage Hero Background",
      descFa: "تصویر تمام‌صفحه ابتدای سایت (نسبت پیشنهادی ۱۶:۹)",
      descEn: "Full-bleed opening campaign photograph (16:9 recommended)",
    },
    {
      key: "atelierBgUrl",
      titleFa: "تصویر بخش داستان آتلیه و صفحه درباره ما",
      titleEn: "Atelier Story & About Page Banner",
      descFa: "در بخش معرفی هنر ساخت صفحه اصلی و صفحه /about نمایش داده می‌شود",
      descEn: "Displayed in the homepage editorial split and /about page",
    },
    {
      key: "siteBgImageUrl",
      titleFa: "تصویر زمینه کلی کل سایت (اختیاری)",
      titleEn: "Global Site Background Texture (Optional)",
      descFa: "به‌صورت ثابت و با شفافیت قابل کنترل در پس‌زمینه تمام صفحات سایت قرار می‌گیرد",
      descEn: "Subtle fixed overlay applied behind all storefront pages",
      optional: true,
    },
    {
      key: "shopBannerUrl",
      titleFa: "تصویر زمینه بنر صفحه فروشگاه (/shop)",
      titleEn: "Shop Page Header Banner (Optional)",
      descFa: "در صورت انتخاب، بالای لیست محصولات نمایش داده می‌شود",
      descEn: "Optional background behind the /shop collection heading",
      optional: true,
    },
    {
      key: "newsletterBgUrl",
      titleFa: "تصویر زمینه بخش خبرنامه صفحه اول",
      titleEn: "Newsletter Band Background (Optional)",
      descFa: "پس‌زمینه محو پشت فرم عضویت باشگاه مشتریان",
      descEn: "Subtle faded backdrop behind the newsletter signup section",
      optional: true,
    },
  ];

  return (
    <div className="space-y-8">
      <PageHeader
        title={
          locale === "fa"
            ? "طراحی ظاهر، رنگ تم، فرم تصاویر و واحد قیمت"
            : "Theme, Image Shapes, Backgrounds & Currency"
        }
        subtitle={
          locale === "fa"
            ? "هر تغییر به‌صورت زنده پیش‌نمایش داده می‌شود و با کلیک روی «ذخیره در سایت» برای تمامی کاربران اعمال خواهد شد."
            : "Preview changes live and save to apply immediately across the entire storefront."
        }
        action={
          <button
            type="button"
            disabled={saving}
            onClick={() => void saveAll()}
            className="btn-gold-luxury px-6 py-2.5 text-xs font-medium inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5" />
            <span>
              {saving
                ? locale === "fa"
                  ? "در حال ذخیره..."
                  : "Saving..."
                : locale === "fa"
                  ? "ذخیره در کل سایت"
                  : "Save Site-Wide"}
            </span>
          </button>
        }
      />

      {/* 1. THEME COLOR PALETTES */}
      <section className="p-6 hasti-panel space-y-5">
        <div className="flex items-center gap-2.5">
          <Palette className="w-4 h-4 text-[var(--hasti-gold)]" />
          <div>
            <h2 className="text-sm font-medium text-[var(--hasti-fg)]">
              {locale === "fa" ? "۱. رنگ تم و زمینه سایت" : "1. Site Theme Palette"}
            </h2>
            <p className="text-[11px] text-[var(--hasti-fg-muted)]">
              {locale === "fa"
                ? "انتخاب از میان ۴ ترکیب رنگی لوکس اختصاصی"
                : "Choose from 4 signature luxury dark palettes"}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {THEME_PALETTES.map((pal) => {
            const active = draft.themePalette === pal.id;
            return (
              <button
                key={pal.id}
                type="button"
                onClick={() => applyAndPreview({ themePalette: pal.id as ThemePaletteId })}
                className={`text-start p-4 border transition cursor-pointer flex flex-col justify-between gap-4 ${
                  active
                    ? "border-[var(--hasti-gold)] ring-1 ring-[var(--hasti-gold)]"
                    : "border-[var(--hasti-border-subtle)] hover:border-[var(--hasti-border)]"
                }`}
                style={{ backgroundColor: pal.surfaceHex }}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span
                      className="w-6 h-6 rounded-full border border-white/25"
                      style={{ backgroundColor: pal.bgHex }}
                      title="Background"
                    />
                    <span
                      className="w-6 h-6 rounded-full border border-white/25"
                      style={{ backgroundColor: pal.accentHex }}
                      title="Primary Accent"
                    />
                    <span
                      className="w-6 h-6 rounded-full border border-white/25"
                      style={{ backgroundColor: pal.highlightHex }}
                      title="Highlight"
                    />
                  </div>
                  {active && (
                    <span
                      className="w-5 h-5 rounded-full flex items-center justify-center"
                      style={{ backgroundColor: pal.accentHex, color: pal.accentFgHex }}
                    >
                      <Check className="w-3 h-3" />
                    </span>
                  )}
                </div>

                <div>
                  <p className="text-sm font-medium text-[#F5F1E9]">
                    {locale === "fa" ? pal.nameFa : pal.nameEn}
                  </p>
                  <p className="text-[11px] text-[#B5B0A8] mt-1 leading-relaxed">
                    {locale === "fa" ? pal.descFa : pal.descEn}
                  </p>
                </div>

                <div
                  className="h-1.5 w-full"
                  style={{
                    background: `linear-gradient(90deg, ${pal.bgHex}, ${pal.accentHex}, ${pal.highlightHex})`,
                  }}
                />
              </button>
            );
          })}
        </div>
      </section>

      {/* 2. IMAGE FRAME SHAPES (SQUARE / CIRCLE / ARCH گنبدی) */}
      <section className="p-6 hasti-panel space-y-5">
        <div className="flex items-center gap-2.5">
          <Shapes className="w-4 h-4 text-[var(--hasti-gold)]" />
          <div>
            <h2 className="text-sm font-medium text-[var(--hasti-fg)]">
              {locale === "fa"
                ? "۲. حالت فرم تصاویر محصولات و دسته‌بندی‌ها"
                : "2. Image Frame Shape (Square / Circle / Dome)"}
            </h2>
            <p className="text-[11px] text-[var(--hasti-fg-muted)]">
              {locale === "fa"
                ? "تغییر قاب تصاویر در کارت‌های محصول، دسته‌بندی‌های صفحه اصلی و گالری صفحه محصول"
                : "Applies instantly to product cards, homepage categories, and product galleries"}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          {IMAGE_SHAPES.map((shape) => {
            const active = draft.imageShape === shape.id;
            const previewCls =
              shape.id === "circle"
                ? "shape-preview-circle"
                : shape.id === "arch"
                  ? "shape-preview-arch"
                  : "shape-preview-square";

            return (
              <button
                key={shape.id}
                type="button"
                onClick={() => applyAndPreview({ imageShape: shape.id as ImageShapeId })}
                className={`p-5 border text-center space-y-4 transition cursor-pointer ${
                  active
                    ? "border-[var(--hasti-gold)] bg-[color-mix(in_srgb,var(--hasti-gold)_10%,transparent)]"
                    : "border-[var(--hasti-border-subtle)] bg-[var(--hasti-input-bg)] hover:border-[var(--hasti-border)]"
                }`}
              >
                <div className="w-36 mx-auto flex items-center justify-center min-h-[175px]">
                  <div
                    className={`w-full overflow-hidden border border-[var(--hasti-gold)]/60 bg-[#141414] ${previewCls}`}
                  >
                    <img
                      src="/images/bag-aurelia-black.jpg"
                      alt={shape.nameEn}
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <div className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--hasti-fg)]">
                    <span>{locale === "fa" ? shape.nameFa : shape.nameEn}</span>
                    {active && <Check className="w-4 h-4 text-[var(--hasti-gold)]" />}
                  </div>
                  <p className="text-[11px] text-[var(--hasti-fg-muted)] leading-relaxed">
                    {locale === "fa" ? shape.descFa : shape.descEn}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 3. CURRENCY UNIT SWITCH (TOMAN <-> USD) */}
      <section className="p-6 hasti-panel space-y-5">
        <div className="flex items-center gap-2.5">
          <Coins className="w-4 h-4 text-[var(--hasti-gold)]" />
          <div>
            <h2 className="text-sm font-medium text-[var(--hasti-fg)]">
              {locale === "fa" ? "۳. واحد نمایش قیمت سایت (تومان / دلار)" : "3. Storefront Price Currency (Toman / USD)"}
            </h2>
            <p className="text-[11px] text-[var(--hasti-fg-muted)]">
              {locale === "fa"
                ? "قیمت‌های پایه در دیتابیس بدون دستکاری (IRR) حفظ شده و در نمایش به واحد انتخابی شما تبدیل می‌شوند."
                : "Canonical prices stay safely stored in IRR and convert once at display time."}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-end">
          <div className="lg:col-span-6 grid grid-cols-2 gap-3">
            {(
              [
                {
                  id: "TOMAN",
                  titleFa: "تومان (ایران)",
                  titleEn: "Toman (IRT)",
                  sample: formatPriceFromRial(sampleBagRial, locale, { displayCurrency: "TOMAN" }),
                },
                {
                  id: "USD",
                  titleFa: "دلار آمریکا ($)",
                  titleEn: "US Dollar ($ USD)",
                  sample: formatPriceFromRial(sampleBagRial, locale, {
                    displayCurrency: "USD",
                    usdRateToman: draft.usdRateToman,
                  }),
                },
              ] as const
            ).map((opt) => {
              const active = draft.displayCurrency === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() =>
                    applyAndPreview({ displayCurrency: opt.id as DisplayCurrencyId })
                  }
                  className={`p-4 border text-start space-y-2 transition cursor-pointer ${
                    active
                      ? "border-[var(--hasti-gold)] bg-[color-mix(in_srgb,var(--hasti-gold)_12%,transparent)]"
                      : "border-[var(--hasti-border-subtle)] bg-[var(--hasti-input-bg)]"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-[var(--hasti-fg)]">
                      {locale === "fa" ? opt.titleFa : opt.titleEn}
                    </span>
                    {active && <Check className="w-4 h-4 text-[var(--hasti-gold)]" />}
                  </div>
                  <p className="text-sm text-[var(--hasti-gold)] tabular-nums font-medium">
                    {opt.sample}
                  </p>
                </button>
              );
            })}
          </div>

          <div className="lg:col-span-4">
            <label className="hasti-label">
              {locale === "fa"
                ? "نرخ هر ۱ دلار آمریکا به تومان"
                : "Exchange Rate (1 USD in Toman)"}
            </label>
            <input
              type="number"
              min={1000}
              step={500}
              dir="ltr"
              value={draft.usdRateToman}
              onChange={(e) =>
                applyAndPreview({ usdRateToman: Number(e.target.value) || 85000 })
              }
              className="hasti-field tabular-nums"
            />
            <p className="text-[10px] text-[var(--hasti-fg-muted)] mt-1 tabular-nums">
              1 USD = {formatLocalizedNumber(draft.usdRateToman, locale)}{" "}
              {locale === "fa" ? "تومان" : "Toman"}
            </p>
          </div>

          <div className="lg:col-span-2">
            <button
              type="button"
              disabled={saving}
              onClick={() => void saveAll()}
              className="w-full btn-gold-luxury py-2.5 text-xs font-medium cursor-pointer"
            >
              {locale === "fa" ? "اعمال" : "Apply"}
            </button>
          </div>
        </div>
      </section>

      {/* 4. SITE BACKGROUND IMAGES */}
      <section className="p-6 hasti-panel space-y-6">
        <div className="flex items-center gap-2.5">
          <ImageIcon className="w-4 h-4 text-[var(--hasti-gold)]" />
          <div>
            <h2 className="text-sm font-medium text-[var(--hasti-fg)]">
              {locale === "fa" ? "۴. ویرایش و تغییر تصاویر زمینه سایت" : "4. Site Background & Editorial Images"}
            </h2>
            <p className="text-[11px] text-[var(--hasti-fg-muted)]">
              {locale === "fa"
                ? "آپلود مستقیم تصویر جدید، انتخاب از کتابخانه یا وارد کردن نشانی تصویر"
                : "Upload a new image, pick from Media Library, or enter an image URL"}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {bgSlots.map((slot) => {
            const val = draft[slot.key];
            return (
              <div
                key={slot.key}
                className="p-4 border border-[var(--hasti-border-subtle)] bg-[var(--hasti-input-bg)] space-y-3 text-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-medium text-[var(--hasti-fg)]">
                      {locale === "fa" ? slot.titleFa : slot.titleEn}
                    </p>
                    <p className="text-[11px] text-[var(--hasti-fg-muted)] mt-0.5">
                      {locale === "fa" ? slot.descFa : slot.descEn}
                    </p>
                  </div>
                  {slot.optional && val && (
                    <button
                      type="button"
                      onClick={() => applyAndPreview({ [slot.key]: "" })}
                      className="p-1.5 text-red-400 hover:bg-red-950/40 cursor-pointer"
                      title={locale === "fa" ? "حذف تصویر زمینه" : "Clear image"}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {val ? (
                  <div className="aspect-[16/7] w-full overflow-hidden border border-[var(--hasti-border)] bg-[#0c0c0c]">
                    <img src={val} alt={slot.titleEn} className="w-full h-full object-cover" />
                  </div>
                ) : (
                  <div className="aspect-[16/7] w-full border border-dashed border-[var(--hasti-border-subtle)] flex items-center justify-center text-[11px] text-[var(--hasti-fg-muted)]">
                    {locale === "fa" ? "بدون تصویر (رنگ خالص تم)" : "No image set (solid theme bg)"}
                  </div>
                )}

                <input
                  type="text"
                  dir="ltr"
                  value={val}
                  onChange={(e) => applyAndPreview({ [slot.key]: e.target.value })}
                  placeholder="/images/... or https://..."
                  className="hasti-field font-mono text-[11px]"
                />

                {slot.key === "siteBgImageUrl" && (
                  <div className="flex items-center gap-3 pt-1">
                    <span className="text-[11px] text-[var(--hasti-fg-muted)] whitespace-nowrap">
                      {locale === "fa" ? "شفافیت زمینه:" : "Opacity:"}{" "}
                      <strong className="text-[var(--hasti-gold)] tabular-nums">
                        {formatLocalizedNumber(draft.siteBgOpacity, locale)}٪
                      </strong>
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={50}
                      value={draft.siteBgOpacity}
                      onChange={(e) =>
                        applyAndPreview({ siteBgOpacity: Number(e.target.value) || 0 })
                      }
                      className="flex-1 accent-[var(--hasti-gold)]"
                    />
                  </div>
                )}

                <MediaUploader
                  compact
                  locale={locale}
                  selectedUrls={val ? [val] : []}
                  onSelectUrl={(url) => applyAndPreview({ [slot.key]: url })}
                />
              </div>
            );
          })}
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="button"
            disabled={saving}
            onClick={() => void saveAll()}
            className="btn-gold-luxury px-8 py-3 text-xs font-medium inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>
              {saving
                ? locale === "fa"
                  ? "در حال ذخیره..."
                  : "Saving..."
                : locale === "fa"
                  ? "ذخیره نهایی تمام تنظیمات ظاهری"
                  : "Save All Appearance Changes"}
            </span>
          </button>
        </div>
      </section>
    </div>
  );
}
