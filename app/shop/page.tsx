"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  RefreshCw,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { StorefrontShell } from "@/components/StorefrontShell";
import { ProductCard } from "@/components/ProductCard";
import {
  useCategories,
  useProductList,
  useStorefrontState,
} from "@/commerce/storefront";
import { formatLocalizedNumber } from "@/lib/currency";

function ShopContent() {
  const { locale, dict, tText, appearance } = useStorefrontState();
  const router = useRouter();
  const searchParams = useSearchParams();

  const [mobileFilters, setMobileFilters] = useState(false);

  const [q, setQ] = useState(searchParams.get("q") || "");
  const [category, setCategory] = useState(searchParams.get("category") || "all");
  const [isNew, setIsNew] = useState(searchParams.get("isNew") === "true");
  const [isFeatured, setIsFeatured] = useState(searchParams.get("isFeatured") === "true");
  const [isOnSale, setIsOnSale] = useState(searchParams.get("isOnSale") === "true");
  const [inStock, setInStock] = useState(searchParams.get("inStock") === "true");
  const [minToman, setMinToman] = useState(searchParams.get("minToman") || "");
  const [maxToman, setMaxToman] = useState(searchParams.get("maxToman") || "");
  const [sort, setSort] = useState(searchParams.get("sort") || "featured");

  // Sync URL query params when navigating between Shop / New Arrivals / Private Sale
  useEffect(() => {
    setQ(searchParams.get("q") || "");
    setCategory(searchParams.get("category") || "all");
    setIsNew(searchParams.get("isNew") === "true");
    setIsFeatured(searchParams.get("isFeatured") === "true");
    setIsOnSale(searchParams.get("isOnSale") === "true");
    setInStock(searchParams.get("inStock") === "true");
    setSort(searchParams.get("sort") || "featured");
  }, [searchParams]);

  const { categories } = useCategories();
  const list = useProductList({
    q,
    category,
    isNew,
    isFeatured,
    isOnSale,
    inStock,
    minToman,
    maxToman,
    sort,
    limit: 36,
  });

  const clearFilters = () => {
    setQ("");
    setCategory("all");
    setIsNew(false);
    setIsFeatured(false);
    setIsOnSale(false);
    setInStock(false);
    setMinToman("");
    setMaxToman("");
    setSort("featured");
    router.replace("/shop");
  };

  const hasActiveFilter = Boolean(
    q || category !== "all" || isNew || isFeatured || isOnSale || inStock || minToman || maxToman
  );

  const filterPanel = (
    <div className="space-y-7">
      <div>
        <label className="block hasti-eyebrow mb-2.5">{dict.nav.search}</label>
        <div className="relative">
          <input
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={dict.nav.searchPlaceholder}
            className="hasti-field pe-9"
          />
          <Search className="w-3.5 h-3.5 text-[var(--hasti-fg-muted)] absolute top-1/2 -translate-y-1/2 end-3" />
        </div>
      </div>

      <div>
        <p className="hasti-eyebrow mb-3">{dict.shop.category}</p>
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => setCategory("all")}
            className={`w-full flex items-center justify-between px-3 py-2 text-xs transition cursor-pointer ${
              category === "all"
                ? "bg-[color-mix(in_srgb,var(--hasti-gold)_15%,transparent)] text-[var(--hasti-gold)] border-s-2 border-[var(--hasti-gold)]"
                : "text-[var(--hasti-fg-muted)] hover:text-[var(--hasti-fg)]"
            }`}
          >
            <span>{dict.shop.allCategories}</span>
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategory(cat.slug)}
              className={`w-full flex items-center justify-between px-3 py-2 text-xs transition cursor-pointer ${
                category === cat.slug
                  ? "bg-[color-mix(in_srgb,var(--hasti-gold)_15%,transparent)] text-[var(--hasti-gold)] border-s-2 border-[var(--hasti-gold)]"
                  : "text-[var(--hasti-fg-muted)] hover:text-[var(--hasti-fg)]"
              }`}
            >
              <span>{locale === "fa" ? cat.nameFa : cat.nameEn}</span>
              <span className="text-[10px] opacity-65 tabular-nums">
                {formatLocalizedNumber(cat.productCount, locale)}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className="hasti-eyebrow mb-3">{dict.shop.collection}</p>
        <div className="space-y-2.5 text-xs text-[var(--hasti-fg)]">
          <label className="flex items-center gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={isNew}
              onChange={(e) => setIsNew(e.target.checked)}
              className="accent-[#C6A15B]"
            />
            <span>{dict.shop.onlyNew}</span>
          </label>
          <label className="flex items-center gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={isFeatured}
              onChange={(e) => setIsFeatured(e.target.checked)}
              className="accent-[#C6A15B]"
            />
            <span>{dict.shop.onlyFeatured}</span>
          </label>
          <label className="flex items-center gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={isOnSale}
              onChange={(e) => setIsOnSale(e.target.checked)}
              className="accent-[#C6A15B]"
            />
            <span>{dict.shop.onlySale}</span>
          </label>
          <label className="flex items-center gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={inStock}
              onChange={(e) => setInStock(e.target.checked)}
              className="accent-[#C6A15B]"
            />
            <span>{dict.shop.onlyInStock}</span>
          </label>
        </div>
      </div>

      <div>
        <p className="hasti-eyebrow mb-3">{dict.shop.priceRange}</p>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            min={0}
            step={500000}
            value={minToman}
            onChange={(e) => setMinToman(e.target.value)}
            placeholder={dict.shop.minPrice}
            className="hasti-field tabular-nums"
          />
          <input
            type="number"
            min={0}
            step={500000}
            value={maxToman}
            onChange={(e) => setMaxToman(e.target.value)}
            placeholder={dict.shop.maxPrice}
            className="hasti-field tabular-nums"
          />
        </div>
      </div>

      {hasActiveFilter && (
        <button
          type="button"
          onClick={clearFilters}
          className="w-full py-2.5 text-xs hasti-btn-outline inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>{dict.shop.clearFilters}</span>
        </button>
      )}
    </div>
  );

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-12 py-10 md:py-16">
      <div
        className={`relative border-b border-[var(--hasti-border)] mb-10 flex flex-col md:flex-row md:items-end justify-between gap-4 overflow-hidden ${
          appearance.shopBannerUrl ? "p-8 sm:p-10 border" : "pb-8"
        }`}
      >
        {appearance.shopBannerUrl && (
          <>
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-cover bg-center"
              style={{ backgroundImage: `url(${appearance.shopBannerUrl})` }}
            />
            <div className="absolute inset-0 bg-black/68" />
          </>
        )}
        <div className="relative z-10">
          <p className="hasti-eyebrow mb-2">HASTI BAGS — {dict.nav.shop}</p>
          <h1
            className={`text-3xl sm:text-4xl font-light ${
              appearance.shopBannerUrl ? "text-[#F5F1E9]" : "text-[var(--hasti-fg)]"
            } ${locale === "en" ? "font-serif-luxury text-5xl" : ""}`}
          >
            {tText("shop_page", "title", dict.shop.title)}
          </h1>
          <p
            className={`text-xs sm:text-sm mt-2 ${
              appearance.shopBannerUrl ? "text-[#E5E0D8]" : "text-[var(--hasti-fg-muted)]"
            }`}
          >
            {tText("shop_page", "subtitle", dict.shop.subtitle)}
          </p>
        </div>

        <div className="flex items-center gap-3 self-start md:self-auto">
          <button
            type="button"
            onClick={() => setMobileFilters(true)}
            className="lg:hidden inline-flex items-center gap-2 px-4 py-2.5 text-xs hasti-panel-gold text-[var(--hasti-fg)] cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-[var(--hasti-gold)]" />
            <span>{dict.shop.filters}</span>
          </button>

          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            aria-label={dict.shop.sort}
            className="hasti-panel-gold px-3.5 py-2.5 text-xs text-[var(--hasti-fg)] focus:outline-none cursor-pointer"
          >
            <option value="featured">{dict.shop.sortFeatured}</option>
            <option value="newest">{dict.shop.sortNewest}</option>
            <option value="price_asc">{dict.shop.sortPriceAsc}</option>
            <option value="price_desc">{dict.shop.sortPriceDesc}</option>
            <option value="rating">{dict.shop.sortRating}</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <aside className="hidden lg:block lg:col-span-3">
          <div className="sticky top-28 hasti-panel p-6">{filterPanel}</div>
        </aside>

        <div className="lg:col-span-9">
          <div className="flex items-center justify-between mb-6 text-xs text-[var(--hasti-fg-muted)]">
            <span className="tabular-nums">
              {list.status === "loading"
                ? dict.admin.loading
                : `${formatLocalizedNumber(list.total, locale)} ${dict.shop.resultsCount}`}
            </span>
            {hasActiveFilter && (
              <button
                type="button"
                onClick={clearFilters}
                className="text-[var(--hasti-gold)] hover:underline cursor-pointer"
              >
                {dict.shop.clearFilters}
              </button>
            )}
          </div>

          {/* Explicit status branching — never branch on isEmpty while loading */}
          {list.status === "loading" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="aspect-[4/5] hasti-panel animate-pulse" />
              ))}
            </div>
          )}

          {list.status === "error" && (
            <div className="py-20 text-center hasti-panel space-y-4">
              <AlertCircle className="w-8 h-8 mx-auto text-red-400" strokeWidth={1.3} />
              <p className="text-sm text-[var(--hasti-fg)]">
                {locale === "fa"
                  ? "خطا در دریافت محصولات از سرور"
                  : "Unable to load catalog pieces"}
              </p>
              <p className="text-xs text-[var(--hasti-fg-muted)]">{list.error}</p>
              <button
                type="button"
                onClick={() => void list.reload()}
                className="btn-gold-luxury px-6 py-2.5 text-xs font-medium inline-flex items-center gap-2 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>{locale === "fa" ? "تلاش مجدد" : "Retry"}</span>
              </button>
            </div>
          )}

          {list.status === "empty" && (
            <div className="py-24 text-center hasti-panel">
              <p className="text-sm text-[var(--hasti-fg-muted)] mb-5">{dict.shop.noResults}</p>
              <button
                type="button"
                onClick={clearFilters}
                className="btn-gold-luxury px-6 py-2.5 text-xs font-medium cursor-pointer"
              >
                {dict.shop.clearFilters}
              </button>
            </div>
          )}

          {list.status === "ready" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
              {list.items.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </div>

      {mobileFilters && (
        <div className="fixed inset-0 z-[75] lg:hidden flex">
          <div className="absolute inset-0 bg-black/75" onClick={() => setMobileFilters(false)} />
          <div className="relative w-80 max-w-[85%] h-full bg-[var(--hasti-surface)] border-e border-[var(--hasti-border)] p-6 overflow-y-auto">
            <div className="flex items-center justify-between mb-6 pb-4 border-b border-[var(--hasti-border-subtle)]">
              <span className="text-sm font-medium text-[var(--hasti-fg)]">{dict.shop.filters}</span>
              <button
                type="button"
                onClick={() => setMobileFilters(false)}
                className="p-1 text-[var(--hasti-fg-muted)] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {filterPanel}
          </div>
        </div>
      )}
    </div>
  );
}

export default function ShopPage() {
  return (
    <StorefrontShell>
      <Suspense fallback={<div className="min-h-[60vh]" />}>
        <ShopContent />
      </Suspense>
    </StorefrontShell>
  );
}
