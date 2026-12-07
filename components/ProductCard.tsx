"use client";

import React from "react";
import Link from "next/link";
import { ShoppingBag, Star } from "lucide-react";
import { useStorefront } from "./StorefrontProvider";
import { computeDiscountPercent, formatLocalizedNumber } from "@/lib/currency";

export interface ProductCardData {
  id: number;
  slug: string;
  sku: string;
  nameFa: string;
  nameEn: string;
  productType: string;
  regularPriceRial: number;
  salePriceRial: number | null;
  stockStatus: string;
  stockQuantity: number;
  manageStock: boolean;
  lowStockThreshold?: number;
  isFeatured?: boolean;
  isNew?: boolean;
  isOnSale?: boolean;
  ribbonCode?: string | null;
  averageRating?: number;
  reviewCount?: number;
  gallery: Array<{ url: string; altFa?: string; altEn?: string; isPrimary?: boolean }>;
  category?: { slug: string; nameFa: string; nameEn: string } | null;
  ribbon?: {
    code: string;
    labelFa: string;
    labelEn: string;
    bgColor: string;
    textColor: string;
  } | null;
  variations?: Array<{ id: number; swatchHex?: string | null; labelFa: string; labelEn: string }>;
}

export function ProductCard({ product }: { product: ProductCardData }) {
  const { locale, dict, formatPrice, addToCart, cartLoading, appearance } = useStorefront();

  const primaryImg =
    product.gallery?.find((g) => g.isPrimary)?.url ||
    product.gallery?.[0]?.url ||
    "/images/bag-aurelia-black.jpg";
  const secondaryImg = product.gallery?.[1]?.url;

  const isOnSale =
    product.salePriceRial !== null &&
    product.salePriceRial > 0 &&
    product.salePriceRial < product.regularPriceRial;
  const effectivePrice = isOnSale ? product.salePriceRial! : product.regularPriceRial;
  const discountPct = isOnSale
    ? computeDiscountPercent(product.regularPriceRial, product.salePriceRial)
    : 0;

  const isSoldOut =
    product.stockStatus === "outofstock" ||
    (product.manageStock && product.stockQuantity <= 0);
  const isVariable =
    product.productType === "variable" && (product.variations?.length ?? 0) > 0;
  const isLowStock =
    !isSoldOut &&
    product.manageStock &&
    product.stockQuantity <= (product.lowStockThreshold ?? 3);

  const title = locale === "fa" ? product.nameFa : product.nameEn;
  const altTitle = locale === "fa" ? product.nameEn : product.nameFa;
  const isShaped = appearance.imageShape === "circle" || appearance.imageShape === "arch";

  return (
    <article className="hasti-product-card group">
      {/* Studio Image Container — dynamically switches between square, circle & arch (گنبدی) */}
      <div className="relative hasti-img-frame-wrap">
        <div className="relative hasti-img-frame w-full bg-[#141414]">
          <Link href={`/product/${product.slug}`} className="block w-full h-full">
            <img
              src={primaryImg}
              alt={title}
              loading="lazy"
              className={`w-full h-full object-cover transition-all duration-700 ease-out ${
                secondaryImg
                  ? "group-hover:scale-105 group-hover:opacity-0"
                  : "group-hover:scale-105"
              } ${isSoldOut ? "opacity-55 grayscale-[30%]" : ""}`}
            />
            {secondaryImg && (
              <img
                src={secondaryImg}
                alt={title}
                loading="lazy"
                className="absolute inset-0 w-full h-full object-cover opacity-0 scale-105 group-hover:opacity-100 group-hover:scale-100 transition-all duration-700 ease-out"
              />
            )}
          </Link>

          {/* Quick Action Slide-Up Bar inside square frame */}
          {!isSoldOut && !isShaped && (
            <div className="absolute inset-x-3 bottom-3 translate-y-2 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-300">
              {isVariable ? (
                <Link
                  href={`/product/${product.slug}`}
                  className="w-full py-2.5 px-4 bg-[#080808]/92 backdrop-blur-md border border-[var(--hasti-gold)] text-[var(--hasti-champagne)] hover:bg-[var(--hasti-gold)] hover:text-[var(--hasti-accent-fg)] text-[11px] tracking-wider uppercase flex items-center justify-center gap-2 transition"
                >
                  <span>{dict.shop.selectOptions}</span>
                </Link>
              ) : (
                <button
                  type="button"
                  disabled={cartLoading}
                  onClick={() => void addToCart(product.id, null, 1)}
                  className="w-full py-2.5 px-4 bg-[#080808]/92 backdrop-blur-md border border-[var(--hasti-gold)] text-[var(--hasti-champagne)] hover:bg-[var(--hasti-gold)] hover:text-[var(--hasti-accent-fg)] text-[11px] tracking-wider uppercase flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-50"
                >
                  <ShoppingBag className="w-3.5 h-3.5" strokeWidth={1.6} />
                  <span>{dict.shop.quickAdd}</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Minimal Top Corner Ribbons positioned cleanly on outer wrapper so circle/arch never clip them */}
        <div className="absolute top-3 start-3 flex flex-col gap-1.5 pointer-events-none z-10">
          {isSoldOut ? (
            <span className="px-2.5 py-1 text-[10px] tracking-widest uppercase bg-[#080808]/90 text-[#A39E93] border border-white/15">
              {dict.shop.outOfStock}
            </span>
          ) : (
            <>
              {product.ribbon && (
                <span className="px-2.5 py-1 text-[10px] tracking-[0.14em] uppercase font-medium bg-[var(--hasti-gold)] text-[var(--hasti-accent-fg)]">
                  {locale === "fa" ? product.ribbon.labelFa : product.ribbon.labelEn}
                </span>
              )}
              {discountPct > 0 && (
                <span className="px-2 py-0.5 text-[10px] tabular-nums bg-[#080808]/88 text-[var(--hasti-champagne)] border border-[var(--hasti-border)] w-fit">
                  −{formatLocalizedNumber(discountPct, locale)}٪
                </span>
              )}
            </>
          )}
        </div>

        {isLowStock && (
          <span className="absolute top-3 end-3 px-2 py-0.5 text-[10px] bg-[#080808]/82 text-[var(--hasti-champagne)] border border-[var(--hasti-border)] z-10">
            {formatLocalizedNumber(product.stockQuantity, locale)} {dict.shop.remaining}
          </span>
        )}
      </div>

      {/* Product Meta */}
      <div
        className={`p-4 sm:p-5 flex-1 flex flex-col justify-between gap-3 ${
          appearance.imageShape === "circle" ? "text-center" : ""
        }`}
      >
        <div>
          <div
            className={`flex items-center gap-2 mb-1.5 ${
              appearance.imageShape === "circle" ? "justify-center" : "justify-between"
            }`}
          >
            <span className="text-[10px] uppercase tracking-[0.16em] text-[var(--hasti-fg-muted)] truncate">
              {product.category
                ? locale === "fa"
                  ? product.category.nameFa
                  : product.category.nameEn
                : product.sku}
            </span>
            {(product.reviewCount ?? 0) > 0 && (
              <span className="inline-flex items-center gap-1 text-[10px] text-[var(--hasti-gold)] tabular-nums shrink-0">
                <Star className="w-2.5 h-2.5 fill-current" />
                {formatLocalizedNumber(Math.round((product.averageRating ?? 5) * 10) / 10, locale)}
              </span>
            )}
          </div>

          <Link href={`/product/${product.slug}`} className="block">
            <h3 className="text-sm sm:text-[15px] font-medium text-[var(--hasti-fg)] group-hover:text-[var(--hasti-gold)] transition-colors leading-snug">
              {title}
            </h3>
            <p className="text-[11px] text-[var(--hasti-fg-muted)]/75 mt-0.5 truncate font-serif-luxury italic">
              {altTitle}
            </p>
          </Link>
        </div>

        <div className="space-y-3 pt-2 border-t border-[var(--hasti-border-subtle)]">
          <div
            className={`flex items-end gap-2 ${
              appearance.imageShape === "circle" ? "justify-center flex-col items-center" : "justify-between"
            }`}
          >
            <div className="flex flex-col">
              {isOnSale && (
                <span className="text-[11px] text-[var(--hasti-fg-muted)] line-through tabular-nums">
                  {formatPrice(product.regularPriceRial)}
                </span>
              )}
              <span className="text-xs sm:text-sm font-medium text-[var(--hasti-gold)] tabular-nums">
                {formatPrice(effectivePrice)}
              </span>
            </div>

            {product.variations && product.variations.length > 0 && (
              <div className="flex items-center gap-1.5">
                {product.variations.slice(0, 4).map((v) => (
                  <span
                    key={v.id}
                    title={locale === "fa" ? v.labelFa : v.labelEn}
                    className="w-3 h-3 rounded-full border border-[var(--hasti-gold)]/55"
                    style={{ backgroundColor: v.swatchHex || "#171717" }}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Clean button when image is circle or arch so button doesn't clip curved rim */}
          {!isSoldOut && isShaped && (
            isVariable ? (
              <Link
                href={`/product/${product.slug}`}
                className="w-full py-2 px-3 hasti-btn-outline text-[11px] tracking-wider uppercase flex items-center justify-center gap-1.5"
              >
                <span>{dict.shop.selectOptions}</span>
              </Link>
            ) : (
              <button
                type="button"
                disabled={cartLoading}
                onClick={() => void addToCart(product.id, null, 1)}
                className="w-full py-2 px-3 hasti-btn-outline text-[11px] tracking-wider uppercase flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <ShoppingBag className="w-3.5 h-3.5" strokeWidth={1.6} />
                <span>{dict.shop.quickAdd}</span>
              </button>
            )
          )}
        </div>
      </div>
    </article>
  );
}
