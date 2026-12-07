"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  AlertCircle,
  Check,
  ChevronLeft,
  ChevronRight,
  Compass,
  Fingerprint,
  Layers,
  Minus,
  Plus,
  RefreshCw,
  Ruler,
  Scale,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  Truck,
} from "lucide-react";
import { StorefrontShell } from "@/components/StorefrontShell";
import { ProductCard } from "@/components/ProductCard";
import {
  imageIndex,
  useAddToCart,
  useFormatMoney,
  useProduct,
  useStorefront,
  type BuyButtonState,
  type ProductSpecRow,
} from "@/commerce/storefront";
import {
  formatDateLocalized,
  formatIsoRial,
  formatLocalizedNumber,
  type AppLocale,
} from "@/lib/currency";

const BUY_STATE_COPY: Record<BuyButtonState, { fa: string; en: string }> = {
  loading: { fa: "در حال آماده‌سازی...", en: "Preparing Piece..." },
  select_variant: { fa: "ابتدا رنگ و سایز را انتخاب کنید", en: "Select Color & Size" },
  unavailable: { fa: "این ترکیب موجود نیست", en: "Combination Unavailable" },
  sold_out: { fa: "اتمام موجودی آتلیه", en: "Sold Out in Atelier" },
  max_in_cart: { fa: "حداکثر موجودی در سبد خرید شماست", en: "Maximum Stock in Bag" },
  adding: { fa: "در حال افزودن به سبد...", en: "Adding to Bag..." },
  ready: { fa: "افزودن به سبد خرید", en: "Add to Shopping Bag" },
};

function SpecTile({ spec, locale }: { spec: ProductSpecRow; locale: AppLocale }) {
  switch (spec.type) {
    case "dimensions":
      return (
        <div className="hasti-spec-tile sm:col-span-2 flex flex-col sm:flex-row items-start sm:items-center gap-6">
          {/* Minimal architectural bag proportion schematic */}
          <div className="w-28 h-24 shrink-0 border border-[var(--hasti-border)] bg-[var(--hasti-input-bg)] flex items-center justify-center p-2">
            <svg viewBox="0 0 110 88" className="w-full h-full" fill="none" aria-hidden="true">
              <path
                d="M36 28 C36 14, 74 14, 74 28"
                stroke="#C6A15B"
                strokeWidth="1.5"
              />
              <polygon
                points="22,28 88,28 96,72 14,72"
                stroke="#E5D0A0"
                strokeWidth="1.4"
                fill="rgba(198,161,91,0.08)"
              />
              <rect x="49" y="42" width="12" height="7" stroke="#C6A15B" strokeWidth="1.2" />
              <line x1="14" y1="80" x2="96" y2="80" stroke="#C6A15B" strokeOpacity="0.65" strokeDasharray="2 2" />
              <line x1="6" y1="28" x2="6" y2="72" stroke="#C6A15B" strokeOpacity="0.65" strokeDasharray="2 2" />
            </svg>
          </div>

          <div className="flex-1 w-full space-y-3">
            <div className="flex items-center gap-2 hasti-eyebrow">
              <Ruler className="w-3.5 h-3.5" />
              <span>{spec.label}</span>
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-3 text-center">
              <div className="p-2.5 bg-[var(--hasti-input-bg)] border border-[var(--hasti-border-subtle)]">
                <p className="text-base font-medium text-[var(--hasti-gold)] tabular-nums">
                  {formatLocalizedNumber(spec.width, locale)}
                </p>
                <p className="text-[10px] text-[var(--hasti-fg-muted)] mt-0.5">
                  {locale === "fa" ? "عرض (cm)" : "Width (cm)"}
                </p>
              </div>
              <div className="p-2.5 bg-[var(--hasti-input-bg)] border border-[var(--hasti-border-subtle)]">
                <p className="text-base font-medium text-[var(--hasti-gold)] tabular-nums">
                  {formatLocalizedNumber(spec.height, locale)}
                </p>
                <p className="text-[10px] text-[var(--hasti-fg-muted)] mt-0.5">
                  {locale === "fa" ? "ارتفاع (cm)" : "Height (cm)"}
                </p>
              </div>
              <div className="p-2.5 bg-[var(--hasti-input-bg)] border border-[var(--hasti-border-subtle)]">
                <p className="text-base font-medium text-[var(--hasti-gold)] tabular-nums">
                  {formatLocalizedNumber(spec.depth, locale)}
                </p>
                <p className="text-[10px] text-[var(--hasti-fg-muted)] mt-0.5">
                  {locale === "fa" ? "عمق (cm)" : "Depth (cm)"}
                </p>
              </div>
              {spec.strapDrop ? (
                <div className="p-2.5 bg-[var(--hasti-input-bg)] border border-[var(--hasti-border-subtle)]">
                  <p className="text-base font-medium text-[var(--hasti-fg)] tabular-nums">
                    {formatLocalizedNumber(spec.strapDrop, locale)}
                  </p>
                  <p className="text-[10px] text-[var(--hasti-fg-muted)] mt-0.5">
                    {locale === "fa" ? "ارتفاع بند" : "Strap Drop"}
                  </p>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      );

    case "material":
      return (
        <div className="hasti-spec-tile flex items-start gap-4">
          <div
            className="w-10 h-10 shrink-0 border border-[var(--hasti-border)] flex items-center justify-center"
            style={{
              background:
                spec.tone === "exterior"
                  ? "radial-gradient(circle at 30% 30%, #2b2926, #0d0d0d)"
                  : "radial-gradient(circle at 30% 30%, #dfd6c7, #a99f90)",
            }}
          >
            <Layers
              className="w-4 h-4"
              style={{ color: spec.tone === "exterior" ? "#E5D0A0" : "#171717" }}
            />
          </div>
          <div className="space-y-1">
            <p className="text-[10px] uppercase tracking-[0.18em] text-[var(--hasti-gold)]">
              {spec.label}
            </p>
            <p className="text-sm text-[var(--hasti-fg)] leading-relaxed">{spec.value}</p>
          </div>
        </div>
      );

    case "hardware":
      return (
        <div className="hasti-spec-tile flex items-start gap-4">
          <div
            className="w-10 h-10 shrink-0 border border-[var(--hasti-gold)]"
            style={{
              background:
                "linear-gradient(135deg, #987532 0%, #e5d0a0 48%, #c6a15b 75%, #8b6928 100%)",
            }}
            aria-hidden="true"
          />
          <div className="space-y-1">
            <p className="text-[10px] uppercase tracking-[0.18em] text-[var(--hasti-gold)]">
              {spec.label}
            </p>
            <p className="text-sm text-[var(--hasti-fg)] leading-relaxed">{spec.value}</p>
          </div>
        </div>
      );

    case "metric":
      return (
        <div className="hasti-spec-tile flex items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-[10px] uppercase tracking-[0.18em] text-[var(--hasti-gold)] flex items-center gap-1.5">
              <Scale className="w-3.5 h-3.5" />
              <span>{spec.label}</span>
            </p>
            <p className="text-xs text-[var(--hasti-fg-muted)]">
              {locale === "fa" ? "وزن متعادل برای استفاده روزانه" : "Balanced everyday carry"}
            </p>
          </div>
          <div className="text-end">
            <span className="text-2xl font-serif-luxury text-[var(--hasti-gold)] tabular-nums">
              {spec.formattedValue}
            </span>
            <span className="text-[11px] text-[var(--hasti-fg-muted)] ms-1">{spec.unitLabel}</span>
          </div>
        </div>
      );

    case "provenance":
      return (
        <div className="hasti-spec-tile flex items-start gap-4">
          <div className="w-10 h-10 shrink-0 border border-[var(--hasti-border)] flex items-center justify-center text-[var(--hasti-gold)]">
            <Compass className="w-4 h-4" strokeWidth={1.4} />
          </div>
          <div className="space-y-1">
            <p className="text-[10px] uppercase tracking-[0.18em] text-[var(--hasti-gold)]">
              {spec.label}
            </p>
            <p className="text-sm text-[var(--hasti-fg)]">{spec.value}</p>
          </div>
        </div>
      );

    case "code":
      return (
        <div className="hasti-spec-tile flex items-center justify-between gap-3">
          <span className="text-[10px] uppercase tracking-[0.18em] text-[var(--hasti-fg-muted)] flex items-center gap-1.5">
            <Fingerprint className="w-3.5 h-3.5 text-[var(--hasti-gold)]" />
            <span>{spec.label}</span>
          </span>
          <code className="text-xs font-mono text-[var(--hasti-gold)] tracking-wider" dir="ltr">
            {spec.value}
          </code>
        </div>
      );

    case "badge":
    default:
      return (
        <div className="px-3.5 py-2 border border-[var(--hasti-border)] bg-[var(--hasti-surface)] inline-flex items-center gap-2 text-xs">
          <span className="text-[var(--hasti-fg-muted)] uppercase text-[10px] tracking-wider">
            {spec.label}:
          </span>
          <span className="text-[var(--hasti-fg)]">{spec.value}</span>
        </div>
      );
  }
}

export default function ProductDetailPage() {
  // Every hook strictly declared above ALL status guards
  const params = useParams<{ slug: string }>();
  const slug = params?.slug;
  const router = useRouter();
  const client = useStorefront();
  const { locale, dict, user, showToast } = client;
  const formatMoney = useFormatMoney();

  const {
    status,
    error,
    product,
    axes,
    setAxis,
    variation,
    price,
    images,
    ribbons,
    specs,
    reviews,
    related,
    reload,
  } = useProduct(slug);

  const [activeImageUrl, setActiveImageUrl] = useState<string>("");
  const [quantity, setQuantity] = useState(1);
  const [activeTab, setActiveTab] = useState<"description" | "specs" | "care" | "reviews">("specs");

  // Review form state
  const [revName, setRevName] = useState("");
  const [revEmail, setRevEmail] = useState("");
  const [revRating, setRevRating] = useState(5);
  const [revTitle, setRevTitle] = useState("");
  const [revComment, setRevComment] = useState("");
  const [revSubmitting, setRevSubmitting] = useState(false);

  const buy = useAddToCart(product, variation, quantity);

  useEffect(() => {
    if (user) {
      setRevName((v) => v || user.fullName);
      setRevEmail((v) => v || user.email);
    }
  }, [user]);

  // Sync primary image when product or selected variation changes
  useEffect(() => {
    if (variation?.imageUrl) {
      setActiveImageUrl(variation.imageUrl);
    } else if (images.length > 0) {
      const primary = images.find((i) => i.isPrimary) ?? images[0];
      setActiveImageUrl(primary.url);
    }
    setQuantity(1);
  }, [variation?.id, variation?.imageUrl, product?.id, images]);

  const CrumbArrow = locale === "fa" ? ChevronLeft : ChevronRight;
  const currentImgIdx = imageIndex(images, activeImageUrl);
  const currentImg = images[currentImgIdx]?.url || "/images/bag-aurelia-black.jpg";

  const handleBuy = async (goCheckout = false) => {
    const ok = await buy.submit();
    if (ok && goCheckout) {
      router.push("/checkout");
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!slug) return;
    setRevSubmitting(true);
    try {
      await client.submitReview(slug, {
        authorName: revName,
        authorEmail: revEmail,
        rating: revRating,
        title: revTitle,
        comment: revComment,
      });
      setRevTitle("");
      setRevComment("");
      showToast(dict.product.reviewSubmitted, "success");
    } catch (err) {
      showToast(err instanceof Error ? err.message : dict.common.errorGeneric, "error");
    } finally {
      setRevSubmitting(false);
    }
  };

  // Explicit status branching (never branch on nullable data before checking status)
  if (status === "loading") {
    return (
      <StorefrontShell>
        <div className="max-w-[1440px] mx-auto px-6 lg:px-12 py-16 grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-7 aspect-[4/5] bg-[var(--hasti-surface)] animate-pulse" />
          <div className="lg:col-span-5 space-y-5">
            <div className="h-4 w-28 bg-[var(--hasti-surface)] animate-pulse" />
            <div className="h-10 w-3/4 bg-[var(--hasti-surface)] animate-pulse" />
            <div className="h-8 w-1/2 bg-[var(--hasti-surface)] animate-pulse" />
            <div className="h-32 bg-[var(--hasti-surface)] animate-pulse" />
            <div className="h-12 bg-[var(--hasti-surface)] animate-pulse" />
          </div>
        </div>
      </StorefrontShell>
    );
  }

  if (status === "error") {
    return (
      <StorefrontShell>
        <div className="max-w-lg mx-auto px-6 py-28 text-center space-y-4">
          <AlertCircle className="w-9 h-9 mx-auto text-red-400" strokeWidth={1.3} />
          <h1 className="text-xl font-light">
            {locale === "fa" ? "خطا در بارگذاری اطلاعات محصول" : "Unable to Load Piece"}
          </h1>
          <p className="text-xs text-[var(--hasti-fg-muted)]">{error}</p>
          <button
            type="button"
            onClick={() => void reload()}
            className="btn-gold-luxury px-6 py-2.5 text-xs font-medium inline-flex items-center gap-2 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>{locale === "fa" ? "تلاش مجدد" : "Retry"}</span>
          </button>
        </div>
      </StorefrontShell>
    );
  }

  if (status === "not_found" || !product) {
    return (
      <StorefrontShell>
        <div className="max-w-xl mx-auto px-6 py-28 text-center space-y-5">
          <p className="hasti-eyebrow">404 — HASTI ATELIER</p>
          <h1 className="text-2xl font-light text-[var(--hasti-fg)]">
            {locale === "fa" ? "محصول مورد نظر یافت نشد" : "Product Not Found"}
          </h1>
          <Link href="/shop" className="btn-gold-luxury inline-block px-8 py-3 text-xs font-medium">
            {dict.cart.continueShopping}
          </Link>
        </div>
      </StorefrontShell>
    );
  }

  const primarySpecs = specs.filter((s) => s.type !== "badge");
  const badgeSpecs = specs.filter((s) => s.type === "badge");
  const buyLabel = locale === "fa" ? BUY_STATE_COPY[buy.state].fa : BUY_STATE_COPY[buy.state].en;

  return (
    <StorefrontShell>
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-12 py-8 md:py-14">
        {/* Breadcrumbs */}
        <nav className="flex items-center gap-2 text-xs text-[var(--hasti-fg-muted)] mb-8 flex-wrap">
          <Link href="/" className="hover:text-[var(--hasti-gold)] transition">
            {dict.nav.home}
          </Link>
          <CrumbArrow className="w-3 h-3 opacity-50" />
          <Link href="/shop" className="hover:text-[var(--hasti-gold)] transition">
            {dict.nav.shop}
          </Link>
          {product.category && (
            <>
              <CrumbArrow className="w-3 h-3 opacity-50" />
              <Link
                href={`/shop?category=${product.category.slug}`}
                className="hover:text-[var(--hasti-gold)] transition"
              >
                {locale === "fa" ? product.category.nameFa : product.category.nameEn}
              </Link>
            </>
          )}
          <CrumbArrow className="w-3 h-3 opacity-50" />
          <span className="text-[var(--hasti-fg)]">
            {locale === "fa" ? product.nameFa : product.nameEn}
          </span>
        </nav>

        {/* Two-Column Editorial Showcase */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 xl:gap-16">
          {/* Gallery */}
          <div className="lg:col-span-7 flex flex-col-reverse sm:flex-row gap-4">
            {images.length > 1 && (
              <div className="flex sm:flex-col gap-3 overflow-x-auto sm:w-20 shrink-0">
                {images.map((g, idx) => {
                  const active = idx === currentImgIdx;
                  return (
                    <button
                      key={`${g.url}-${idx}`}
                      type="button"
                      onClick={() => setActiveImageUrl(g.url)}
                      className={`aspect-[4/5] w-16 sm:w-full shrink-0 border hasti-img-frame-thumb bg-[#141414] cursor-pointer transition ${
                        active
                          ? "border-[var(--hasti-gold)]"
                          : "border-[var(--hasti-border-subtle)] opacity-65 hover:opacity-100"
                      }`}
                    >
                      <img
                        src={g.url}
                        alt={locale === "fa" ? g.altFa || product.nameFa : g.altEn || product.nameEn}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  );
                })}
              </div>
            )}

            <div className="flex-1 hasti-img-frame bg-[#141414] border border-[var(--hasti-border-subtle)] relative group">
              <img
                src={currentImg}
                alt={locale === "fa" ? product.nameFa : product.nameEn}
                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
              />
              {ribbons.length > 0 && (
                <div className="absolute top-4 start-4 flex flex-col gap-1.5">
                  {ribbons.map((rb) => (
                    <span
                      key={rb.code}
                      className="px-3 py-1 text-[10px] uppercase tracking-[0.18em] font-medium"
                      style={{ backgroundColor: rb.bgColor, color: rb.textColor }}
                    >
                      {locale === "fa" ? rb.labelFa : rb.labelEn}
                    </span>
                  ))}
                </div>
              )}
              <span className="absolute bottom-4 end-4 px-2.5 py-1 text-[10px] bg-black/70 text-[#E5D0A0] tabular-nums tracking-widest">
                {formatLocalizedNumber(currentImgIdx + 1, locale)} /{" "}
                {formatLocalizedNumber(images.length, locale)}
              </span>
            </div>
          </div>

          {/* Purchase & Axis Picker Column */}
          <div className="lg:col-span-5 space-y-6">
            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="hasti-eyebrow">
                  {product.category
                    ? locale === "fa"
                      ? product.category.nameFa
                      : product.category.nameEn
                    : "HASTI ATELIER"}
                </span>
                <span className="text-[11px] font-mono text-[var(--hasti-fg-muted)]" dir="ltr">
                  {variation ? variation.sku : product.sku}
                </span>
              </div>

              <h1
                className={`text-2xl sm:text-3xl lg:text-4xl font-light text-[var(--hasti-fg)] leading-snug ${
                  locale === "en" ? "font-serif-luxury text-4xl lg:text-5xl" : ""
                }`}
              >
                {locale === "fa" ? product.nameFa : product.nameEn}
              </h1>
              <p className="font-serif-luxury italic text-base text-[var(--hasti-fg-muted)] mt-1">
                {locale === "fa" ? product.nameEn : product.nameFa}
              </p>

              {product.reviewCount > 0 && (
                <button
                  type="button"
                  onClick={() => setActiveTab("reviews")}
                  className="mt-3 inline-flex items-center gap-2 text-xs text-[var(--hasti-gold)] cursor-pointer"
                >
                  <span className="flex items-center gap-0.5">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className={`w-3.5 h-3.5 ${
                          i < Math.round(product.averageRating) ? "fill-current" : "opacity-25"
                        }`}
                      />
                    ))}
                  </span>
                  <span className="text-[var(--hasti-fg-muted)] tabular-nums">
                    ({formatLocalizedNumber(product.reviewCount, locale)} {dict.product.reviews})
                  </span>
                </button>
              )}
            </div>

            {/* Price block — single-boundary IRR -> Toman via useFormatMoney */}
            <div className="py-5 border-y border-[var(--hasti-border)] space-y-1.5">
              <div className="flex items-baseline gap-3 flex-wrap">
                <span className="text-2xl sm:text-3xl font-medium text-[var(--hasti-gold)] tabular-nums">
                  {price.hasRange
                    ? `${formatMoney(price.rangeMinRial, { includeUnit: false })} – ${formatMoney(
                        price.rangeMaxRial
                      )}`
                    : formatMoney(price.effectiveRial)}
                </span>
                {price.isOnSale && (
                  <>
                    <span className="text-sm text-[var(--hasti-fg-muted)] line-through tabular-nums">
                      {formatMoney(price.regularRial)}
                    </span>
                    <span className="px-2 py-0.5 text-[11px] bg-[#7F1D1D]/80 text-[#F5F1E9] tabular-nums">
                      −{formatLocalizedNumber(price.discountPercent, locale)}٪
                    </span>
                  </>
                )}
              </div>
              <p className="text-[11px] text-[var(--hasti-fg-muted)] tabular-nums opacity-75">
                {formatIsoRial(price.effectiveRial, locale)}
              </p>
            </div>

            <p className="text-sm text-[var(--hasti-fg-muted)] leading-relaxed">
              {locale === "fa" ? product.shortDescriptionFa : product.shortDescriptionEn}
            </p>

            {/* Per-Axis Variant Controls (ONE control per axis; unbuyable options rendered DISABLED, never hidden) */}
            {axes.length > 0 && (
              <div className="space-y-5 pt-1">
                {axes.map((axis) => {
                  const selectedOpt = axis.options.find((o) => o.selected);
                  const axisLabel = locale === "fa" ? axis.labelFa : axis.labelEn;
                  return (
                    <div key={axis.key} className="space-y-2.5">
                      <div className="flex items-center justify-between text-xs">
                        <span>
                          <span className="text-[var(--hasti-fg-muted)]">{axisLabel}: </span>
                          <strong className="font-medium text-[var(--hasti-gold)]">
                            {selectedOpt
                              ? locale === "fa"
                                ? selectedOpt.labelFa
                                : selectedOpt.labelEn
                              : locale === "fa"
                                ? "انتخاب کنید"
                                : "Choose"}
                          </strong>
                        </span>
                        {axis.options.some((o) => !o.buyable) && (
                          <span className="text-[10px] text-[var(--hasti-fg-muted)]">
                            {locale === "fa"
                              ? "گزینه‌های خط‌خورده برای این ترکیب موجود نیستند"
                              : "Crossed options unavailable for selection"}
                          </span>
                        )}
                      </div>

                      {axis.controlType === "color" ? (
                        <div className="flex flex-wrap items-center gap-3" role="radiogroup" aria-label={axisLabel}>
                          {axis.options.map((opt) => {
                            // Color is primary: keep clickable if ANY stock exists in that color (auto-switches size if needed),
                            // and strictly disable if completely out of stock across all sizes!
                            const disabled = !opt.hasAnyStock;
                            const label = locale === "fa" ? opt.labelFa : opt.labelEn;
                            return (
                              <button
                                key={opt.value}
                                type="button"
                                role="radio"
                                aria-checked={opt.selected}
                                aria-label={label}
                                disabled={disabled}
                                data-selected={opt.selected}
                                onClick={() => setAxis(axis.key, opt.value)}
                                title={
                                  disabled
                                    ? `${label} — ${dict.shop.outOfStock}`
                                    : label
                                }
                                className="hasti-swatch-btn"
                              >
                                <span
                                  className="block w-full h-full rounded-full border border-white/25"
                                  style={{ backgroundColor: opt.swatchHex || "#171717" }}
                                />
                              </button>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={axisLabel}>
                          {axis.options.map((opt) => {
                            // Secondary axes (e.g. Size): strictly disabled when combination is not buyable, NEVER hidden!
                            const disabled = !opt.buyable;
                            const label = locale === "fa" ? opt.labelFa : opt.labelEn;
                            return (
                              <button
                                key={opt.value}
                                type="button"
                                role="radio"
                                aria-checked={opt.selected}
                                disabled={disabled}
                                data-selected={opt.selected}
                                onClick={() => setAxis(axis.key, opt.value)}
                                title={
                                  !opt.exists
                                    ? locale === "fa"
                                      ? `${label} برای رنگ انتخابی تولید نشده`
                                      : `${label} not offered in selected color`
                                    : disabled
                                      ? `${label} — ${dict.shop.outOfStock}`
                                      : label
                                }
                                className="hasti-axis-pill"
                              >
                                <span>{label}</span>
                                {opt.selected && !disabled && (
                                  <Check className="w-3 h-3 text-[var(--hasti-gold)]" />
                                )}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* Live Stock Status Line */}
            <div className="flex items-center justify-between text-xs pt-1">
              <div className="flex items-center gap-2">
                <span
                  className={`w-2 h-2 rounded-full ${
                    buy.state === "sold_out" || buy.state === "unavailable"
                      ? "bg-red-500"
                      : buy.availableStock <= (product.lowStockThreshold ?? 3)
                        ? "bg-amber-400"
                        : "bg-emerald-400"
                  }`}
                />
                <span className="text-[var(--hasti-fg-muted)] tabular-nums">
                  {buy.state === "sold_out"
                    ? dict.shop.outOfStock
                    : buy.state === "unavailable"
                      ? locale === "fa"
                        ? "این ترکیب در دسترس نیست"
                        : "Unavailable combination"
                      : product.manageStock
                        ? `${dict.shop.inStock} (${formatLocalizedNumber(buy.availableStock, locale)} ${
                            dict.shop.remaining
                          })`
                        : dict.shop.inStock}
                </span>
              </div>
              {buy.inCartQty > 0 && (
                <span className="text-[11px] text-[var(--hasti-gold)] tabular-nums">
                  {formatLocalizedNumber(buy.inCartQty, locale)}{" "}
                  {locale === "fa" ? "عدد در سبد شما" : "in your bag"}
                </span>
              )}
            </div>

            {/* Quantity & buy.state CTA */}
            <div className="space-y-3 pt-2">
              <div className="flex items-stretch gap-3">
                <div className="inline-flex items-center border border-[var(--hasti-border)] bg-[var(--hasti-surface)]">
                  <button
                    type="button"
                    disabled={!buy.canBuy || quantity <= 1}
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="w-11 h-12 flex items-center justify-center text-[var(--hasti-fg-muted)] hover:text-[var(--hasti-gold)] disabled:opacity-30 cursor-pointer"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-10 text-center text-sm tabular-nums">
                    {formatLocalizedNumber(quantity, locale)}
                  </span>
                  <button
                    type="button"
                    disabled={!buy.canBuy || quantity >= buy.maxSelectableQty}
                    onClick={() => setQuantity((q) => Math.min(buy.maxSelectableQty, q + 1))}
                    className="w-11 h-12 flex items-center justify-center text-[var(--hasti-fg-muted)] hover:text-[var(--hasti-gold)] disabled:opacity-30 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>

                <button
                  type="button"
                  disabled={!buy.canBuy}
                  onClick={() => void handleBuy(false)}
                  className="flex-1 btn-gold-luxury h-12 px-6 text-xs sm:text-sm font-medium uppercase tracking-[0.12em] inline-flex items-center justify-center gap-2.5 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
                >
                  <ShoppingBag className="w-4 h-4 shrink-0" />
                  <span>{buyLabel}</span>
                </button>
              </div>

              {buy.canBuy && (
                <button
                  type="button"
                  onClick={() => void handleBuy(true)}
                  className="w-full py-3 text-xs uppercase tracking-[0.16em] hasti-btn-outline cursor-pointer"
                >
                  {dict.product.buyNow}
                </button>
              )}
            </div>

            {/* Assurance Highlights */}
            <div className="pt-4 space-y-2.5 text-xs text-[var(--hasti-fg-muted)] border-t border-[var(--hasti-border-subtle)]">
              <div className="flex items-center gap-2.5">
                <Sparkles className="w-4 h-4 text-[var(--hasti-gold)] shrink-0" />
                <span>{locale === "fa" ? product.originFa : product.originEn}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Truck className="w-4 h-4 text-[var(--hasti-gold)] shrink-0" />
                <span>{dict.home.pillar3Desc}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-4 h-4 text-[var(--hasti-gold)] shrink-0" />
                <span>{dict.product.isoNote}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Rich Editorial Tabs (Typed Spec Tiles, Story, Care & Reviews) */}
        <div className="mt-20 border-t border-[var(--hasti-border)]">
          <div className="flex gap-6 sm:gap-10 overflow-x-auto border-b border-[var(--hasti-border-subtle)]">
            {(
              [
                { id: "specs", label: dict.product.specs },
                { id: "description", label: dict.product.description },
                { id: "care", label: dict.product.care },
                {
                  id: "reviews",
                  label: `${dict.product.reviews} (${formatLocalizedNumber(reviews.length, locale)})`,
                },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`py-4 text-xs sm:text-sm whitespace-nowrap border-b-2 transition cursor-pointer ${
                  activeTab === tab.id
                    ? "border-[var(--hasti-gold)] text-[var(--hasti-gold)]"
                    : "border-transparent text-[var(--hasti-fg-muted)] hover:text-[var(--hasti-fg)]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="py-10">
            {activeTab === "specs" && (
              <div className="space-y-5 max-w-5xl">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {primarySpecs.map((spec) => (
                    <SpecTile key={spec.key} spec={spec} locale={locale} />
                  ))}
                </div>
                {badgeSpecs.length > 0 && (
                  <div className="flex flex-wrap gap-2.5 pt-2">
                    {badgeSpecs.map((spec) => (
                      <SpecTile key={spec.key} spec={spec} locale={locale} />
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === "description" && (
              <div className="max-w-3xl space-y-5">
                <p className="text-sm sm:text-base text-[var(--hasti-fg-muted)] leading-9 font-light">
                  {locale === "fa" ? product.descriptionFa : product.descriptionEn}
                </p>
              </div>
            )}

            {activeTab === "care" && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5 max-w-5xl text-xs leading-7">
                <div className="hasti-spec-tile space-y-2">
                  <p className="hasti-eyebrow">01 — {locale === "fa" ? "محافظت از چرم" : "Leather Care"}</p>
                  <p className="text-[var(--hasti-fg-muted)]">{dict.product.careText}</p>
                </div>
                <div className="hasti-spec-tile space-y-2">
                  <p className="hasti-eyebrow">02 — {locale === "fa" ? "بسته‌بندی کلکسیونی" : "Signature Box"}</p>
                  <p className="text-[var(--hasti-fg-muted)]">{dict.home.pillar2Desc}</p>
                </div>
                <div className="hasti-spec-tile space-y-2">
                  <p className="hasti-eyebrow">03 — {locale === "fa" ? "پشتیبانی آتلیه" : "Atelier Care"}</p>
                  <p className="text-[var(--hasti-fg-muted)]">{dict.home.pillar4Desc}</p>
                </div>
              </div>
            )}

            {activeTab === "reviews" && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 max-w-5xl">
                <div className="lg:col-span-7 space-y-5">
                  {reviews.length === 0 ? (
                    <p className="text-sm text-[var(--hasti-fg-muted)]">{dict.product.noReviews}</p>
                  ) : (
                    reviews.map((rev) => (
                      <div key={rev.id} className="p-5 hasti-panel space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-medium text-[var(--hasti-fg)]">
                              {rev.authorName}
                            </span>
                            {rev.isVerifiedPurchase && (
                              <span className="px-2 py-0.5 text-[10px] border border-[var(--hasti-border)] text-[var(--hasti-champagne)]">
                                {dict.product.verifiedPurchase}
                              </span>
                            )}
                          </div>
                          <span className="text-[11px] text-[var(--hasti-fg-muted)]">
                            {formatDateLocalized(rev.createdAt, locale)}
                          </span>
                        </div>
                        <div className="flex items-center gap-0.5 text-[var(--hasti-gold)]">
                          {Array.from({ length: 5 }).map((_, i) => (
                            <Star
                              key={i}
                              className={`w-3.5 h-3.5 ${i < rev.rating ? "fill-current" : "opacity-20"}`}
                            />
                          ))}
                        </div>
                        {rev.title && (
                          <p className="text-xs font-medium text-[var(--hasti-fg)]">{rev.title}</p>
                        )}
                        <p className="text-xs text-[var(--hasti-fg-muted)] leading-relaxed">
                          {rev.comment}
                        </p>
                        {rev.adminReply && (
                          <div className="mt-3 pt-3 border-t border-[var(--hasti-border-subtle)] text-xs text-[var(--hasti-gold)]">
                            <strong>
                              {locale === "fa" ? "پاسخ آتلیه هستی:" : "Hasti Atelier Reply:"}
                            </strong>{" "}
                            <span className="text-[var(--hasti-fg-muted)]">{rev.adminReply}</span>
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>

                {/* Write Review Form */}
                <form
                  onSubmit={handleSubmitReview}
                  className="lg:col-span-5 p-6 hasti-panel-gold space-y-4 h-fit"
                >
                  <h3 className="text-sm font-medium text-[var(--hasti-gold)]">
                    {dict.product.writeReview}
                  </h3>
                  <div>
                    <label className="hasti-label">{dict.product.rating}</label>
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setRevRating(star)}
                          className="p-1 text-[var(--hasti-gold)] cursor-pointer"
                        >
                          <Star
                            className={`w-5 h-5 ${star <= revRating ? "fill-current" : "opacity-25"}`}
                          />
                        </button>
                      ))}
                    </div>
                  </div>
                  <input
                    type="text"
                    required
                    value={revName}
                    onChange={(e) => setRevName(e.target.value)}
                    placeholder={dict.product.yourName}
                    className="hasti-field"
                  />
                  <input
                    type="email"
                    required
                    value={revEmail}
                    onChange={(e) => setRevEmail(e.target.value)}
                    placeholder={dict.product.yourEmail}
                    className="hasti-field"
                  />
                  <input
                    type="text"
                    value={revTitle}
                    onChange={(e) => setRevTitle(e.target.value)}
                    placeholder={dict.product.reviewTitle}
                    className="hasti-field"
                  />
                  <textarea
                    rows={4}
                    required
                    minLength={5}
                    value={revComment}
                    onChange={(e) => setRevComment(e.target.value)}
                    placeholder={dict.product.reviewComment}
                    className="hasti-field"
                  />
                  <button
                    type="submit"
                    disabled={revSubmitting}
                    className="w-full btn-gold-luxury py-3 text-xs font-medium cursor-pointer disabled:opacity-50"
                  >
                    {dict.product.submitReview}
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>

        {/* Related Products */}
        {related.length > 0 && (
          <section className="mt-16 pt-16 border-t border-[var(--hasti-border-subtle)]">
            <h2
              className={`text-2xl sm:text-3xl font-light text-[var(--hasti-fg)] mb-10 ${
                locale === "en" ? "font-serif-luxury" : ""
              }`}
            >
              {dict.product.relatedTitle}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {related.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </section>
        )}
      </div>
    </StorefrontShell>
  );
}
