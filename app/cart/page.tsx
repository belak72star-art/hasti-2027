"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Minus, Plus, ShoppingBag, Tag, Trash2, AlertTriangle } from "lucide-react";
import { StorefrontShell } from "@/components/StorefrontShell";
import { useStorefront } from "@/components/StorefrontProvider";
import { IRAN_PROVINCES } from "@/lib/iran-provinces";
import { formatIsoRial, formatLocalizedNumber } from "@/lib/currency";

export default function CartPage() {
  const {
    locale,
    dict,
    formatPrice,
    cart,
    cartLoading,
    updateCartLine,
    removeCartLine,
    applyCoupon,
    updateCartShipping,
  } = useStorefront();

  const [couponInput, setCouponInput] = useState("");

  const items = cart?.items ?? [];

  const handleCouponSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponInput.trim()) return;
    await applyCoupon(couponInput.trim());
  };

  return (
    <StorefrontShell>
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-12 py-12 md:py-16">
        <div className="border-b border-[var(--hasti-border)] pb-6 mb-10">
          <p className="text-[11px] uppercase tracking-[0.25em] text-[var(--hasti-gold)] mb-2">
            HASTI BAGS
          </p>
          <h1
            className={`text-3xl font-light text-[var(--hasti-fg)] ${
              locale === "en" ? "font-serif-luxury text-4xl" : ""
            }`}
          >
            {dict.cart.title}
          </h1>
        </div>

        {items.length === 0 ? (
          <div className="py-24 text-center bg-[var(--hasti-surface)] border border-[var(--hasti-border-subtle)] space-y-4">
            <ShoppingBag className="w-10 h-10 mx-auto text-[var(--hasti-gold)]/55" strokeWidth={1.2} />
            <h2 className="text-lg font-light text-[var(--hasti-fg)]">{dict.cart.emptyTitle}</h2>
            <p className="text-xs text-[var(--hasti-fg-muted)] max-w-md mx-auto">
              {dict.cart.emptySubtitle}
            </p>
            <div className="pt-3">
              <Link href="/shop" className="btn-gold-luxury inline-block px-8 py-3 text-xs font-medium">
                {dict.cart.continueShopping}
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            {/* Items Table */}
            <div className="lg:col-span-8 space-y-4">
              {cart?.hasStockIssue && (
                <div className="p-4 bg-red-950/50 border border-red-500/40 text-red-200 text-xs flex items-center gap-2.5">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{dict.cart.stockIssue}</span>
                </div>
              )}

              <div className="bg-[var(--hasti-surface)] border border-[var(--hasti-border-subtle)] divide-y divide-[var(--hasti-border-subtle)]">
                {items.map((line) => (
                  <div
                    key={line.lineId}
                    className="p-5 flex flex-col sm:flex-row sm:items-center gap-5"
                  >
                    <Link
                      href={`/product/${line.slug}`}
                      className="w-24 h-28 shrink-0 bg-[#141414] border border-[var(--hasti-border-subtle)] overflow-hidden"
                    >
                      <img
                        src={line.imageUrl}
                        alt={locale === "fa" ? line.nameFa : line.nameEn}
                        className="w-full h-full object-cover"
                      />
                    </Link>

                    <div className="flex-1 min-w-0 space-y-1">
                      <Link
                        href={`/product/${line.slug}`}
                        className="text-sm sm:text-base text-[var(--hasti-fg)] hover:text-[var(--hasti-gold)] transition"
                      >
                        {locale === "fa" ? line.nameFa : line.nameEn}
                      </Link>
                      {(line.variationLabelFa || line.variationLabelEn) && (
                        <p className="text-xs text-[var(--hasti-fg-muted)]">
                          {locale === "fa" ? line.variationLabelFa : line.variationLabelEn}
                        </p>
                      )}
                      <p className="text-[11px] text-[var(--hasti-fg-muted)]" dir="ltr">
                        {line.sku}
                      </p>
                      <p className="text-xs text-[var(--hasti-fg-muted)] tabular-nums pt-1">
                        {formatPrice(line.unitPriceRial)}
                      </p>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-5">
                      <div className="inline-flex items-center border border-[var(--hasti-border)]">
                        <button
                          type="button"
                          disabled={cartLoading}
                          onClick={() => void updateCartLine(line.lineId, line.quantity - 1)}
                          className="w-9 h-9 flex items-center justify-center hover:text-[var(--hasti-gold)] cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-9 text-center text-xs tabular-nums">
                          {formatLocalizedNumber(line.quantity, locale)}
                        </span>
                        <button
                          type="button"
                          disabled={cartLoading || line.quantity >= line.maxAllowedQuantity}
                          onClick={() => void updateCartLine(line.lineId, line.quantity + 1)}
                          className="w-9 h-9 flex items-center justify-center hover:text-[var(--hasti-gold)] disabled:opacity-30 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="text-end min-w-[125px]">
                        <p className="text-sm font-medium text-[var(--hasti-gold)] tabular-nums">
                          {formatPrice(line.lineTotalRial)}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => void removeCartLine(line.lineId)}
                        className="text-[var(--hasti-fg-muted)] hover:text-red-400 p-1.5 cursor-pointer"
                        aria-label={dict.cart.remove}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex justify-between items-center pt-2">
                <Link
                  href="/shop"
                  className="text-xs text-[var(--hasti-gold)] hover:underline"
                >
                  ← {dict.cart.continueShopping}
                </Link>
              </div>
            </div>

            {/* Summary & Estimator */}
            {cart && (
              <aside className="lg:col-span-4 space-y-5">
                {/* Coupon Card */}
                <div className="p-6 bg-[var(--hasti-surface)] border border-[var(--hasti-border-subtle)] space-y-3">
                  <div className="flex items-center gap-2 text-xs text-[var(--hasti-gold)]">
                    <Tag className="w-3.5 h-3.5" />
                    <span>{dict.cart.couponLabel}</span>
                  </div>
                  {cart.coupon?.valid && cart.coupon.code ? (
                    <div className="flex items-center justify-between px-3.5 py-2.5 border border-emerald-500/40 bg-emerald-950/40 text-xs">
                      <span className="text-emerald-300 font-medium">{cart.coupon.code}</span>
                      <button
                        type="button"
                        onClick={() => void applyCoupon(null)}
                        className="text-red-300 hover:underline cursor-pointer"
                      >
                        {dict.cart.removeCoupon}
                      </button>
                    </div>
                  ) : (
                    <form onSubmit={handleCouponSubmit} className="flex gap-2">
                      <input
                        type="text"
                        value={couponInput}
                        onChange={(e) => setCouponInput(e.target.value)}
                        placeholder={dict.cart.couponPlaceholder}
                        className="flex-1 bg-[var(--hasti-input-bg)] border border-[var(--hasti-border)] px-3 py-2 text-xs text-[var(--hasti-fg)] focus:outline-none focus:border-[var(--hasti-gold)]"
                        dir="ltr"
                      />
                      <button
                        type="submit"
                        disabled={cartLoading}
                        className="px-4 py-2 text-xs border border-[var(--hasti-gold)] text-[var(--hasti-gold)] hover:bg-[var(--hasti-gold)] hover:text-[#080808] transition cursor-pointer"
                      >
                        {dict.cart.applyCoupon}
                      </button>
                    </form>
                  )}
                  <p className="text-[10px] text-[var(--hasti-fg-muted)]">
                    {locale === "fa"
                      ? "کدهای نمونه فعال: HASTI10 (۱۰٪) یا WELCOME500"
                      : "Active sample codes: HASTI10 (10%) or WELCOME500"}
                  </p>
                </div>

                {/* Totals & Province Estimator */}
                <div className="p-6 bg-[var(--hasti-surface)] border border-[var(--hasti-border)] space-y-4">
                  <div>
                    <label className="block text-[11px] text-[var(--hasti-fg-muted)] mb-1.5">
                      {dict.cart.estimateProvince}
                    </label>
                    <select
                      value={cart.shippingProvince}
                      onChange={(e) => void updateCartShipping(e.target.value, null)}
                      className="w-full bg-[var(--hasti-input-bg)] border border-[var(--hasti-border)] px-3 py-2 text-xs text-[var(--hasti-fg)] focus:outline-none focus:border-[var(--hasti-gold)]"
                    >
                      {IRAN_PROVINCES.map((p) => (
                        <option key={p.code} value={p.code}>
                          {locale === "fa" ? p.nameFa : p.nameEn}
                        </option>
                      ))}
                    </select>
                  </div>

                  {cart.availableShippingMethods.length > 0 && (
                    <div className="space-y-2 pt-1">
                      {cart.availableShippingMethods.map((m) => (
                        <label
                          key={m.id}
                          className={`flex items-start justify-between gap-2 p-3 border text-xs cursor-pointer transition ${
                            cart.selectedShippingMethod?.id === m.id
                              ? "border-[var(--hasti-gold)] bg-[var(--hasti-gold)]/10"
                              : "border-[var(--hasti-border-subtle)]"
                          }`}
                        >
                          <div className="flex items-start gap-2">
                            <input
                              type="radio"
                              name="cartShippingMethod"
                              checked={cart.selectedShippingMethod?.id === m.id}
                              onChange={() => void updateCartShipping(cart.shippingProvince, m.id)}
                              className="mt-0.5 accent-[#C6A15B]"
                            />
                            <div>
                              <p className="text-[var(--hasti-fg)]">
                                {locale === "fa" ? m.titleFa : m.titleEn}
                              </p>
                              <p className="text-[10px] text-[var(--hasti-fg-muted)]">
                                {locale === "fa" ? m.estimatedDaysFa : m.estimatedDaysEn}
                              </p>
                            </div>
                          </div>
                          <span className="tabular-nums text-[var(--hasti-gold)] whitespace-nowrap">
                            {m.effectiveCostRial === 0
                              ? dict.cart.free
                              : formatPrice(m.effectiveCostRial)}
                          </span>
                        </label>
                      ))}
                    </div>
                  )}

                  <div className="space-y-2.5 text-xs pt-3 border-t border-[var(--hasti-border-subtle)]">
                    <div className="flex justify-between text-[var(--hasti-fg-muted)]">
                      <span>{dict.cart.subtotal}</span>
                      <span className="tabular-nums text-[var(--hasti-fg)]">
                        {formatPrice(cart.subtotalRial)}
                      </span>
                    </div>
                    {cart.discountRial > 0 && (
                      <div className="flex justify-between text-emerald-400">
                        <span>{dict.cart.discount}</span>
                        <span className="tabular-nums">
                          − {formatPrice(cart.discountRial)}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between text-[var(--hasti-fg-muted)]">
                      <span>{dict.cart.shipping}</span>
                      <span className="tabular-nums text-[var(--hasti-fg)]">
                        {cart.shippingRial === 0
                          ? dict.cart.free
                          : formatPrice(cart.shippingRial)}
                      </span>
                    </div>
                    <div className="flex justify-between text-[var(--hasti-fg-muted)]">
                      <span>
                        {locale === "fa" ? cart.taxLabelFa : cart.taxLabelEn} (
                        {formatLocalizedNumber(cart.taxRatePercent, locale)}٪)
                      </span>
                      <span className="tabular-nums text-[var(--hasti-fg)]">
                        {formatPrice(cart.taxRial)}
                      </span>
                    </div>

                    <div className="flex justify-between text-base font-medium pt-3 border-t border-[var(--hasti-border)] text-[var(--hasti-fg)]">
                      <span>{dict.cart.total}</span>
                      <span className="text-[var(--hasti-gold)] tabular-nums">
                        {formatPrice(cart.totalRial)}
                      </span>
                    </div>
                    <p className="text-[10px] text-[var(--hasti-fg-muted)] text-end tabular-nums">
                      {formatIsoRial(cart.totalRial, locale)}
                    </p>
                  </div>

                  <Link
                    href="/checkout"
                    className={`block w-full text-center py-3.5 text-xs font-medium uppercase tracking-[0.16em] btn-gold-luxury ${
                      cart.hasStockIssue ? "pointer-events-none opacity-40" : ""
                    }`}
                  >
                    {dict.cart.checkout}
                  </Link>
                </div>
              </aside>
            )}
          </div>
        )}
      </div>
    </StorefrontShell>
  );
}
