"use client";

import React from "react";
import Link from "next/link";
import { X, Plus, Minus, Trash2, ShoppingBag, Truck } from "lucide-react";
import { useStorefront } from "./StorefrontProvider";
import { formatLocalizedNumber } from "@/lib/currency";

export function MiniCartDrawer() {
  const {
    locale,
    dict,
    formatPrice,
    cart,
    cartLoading,
    miniCartOpen,
    setMiniCartOpen,
    updateCartLine,
    removeCartLine,
  } = useStorefront();

  if (!miniCartOpen) return null;

  const items = cart?.items ?? [];
  const selectedMethod = cart?.selectedShippingMethod;
  const freeThreshold = selectedMethod?.freeOverRial ?? null;
  const afterDiscount = Math.max(0, (cart?.subtotalRial ?? 0) - (cart?.discountRial ?? 0));
  const remainingForFree =
    freeThreshold && freeThreshold > 0 ? Math.max(0, freeThreshold - afterDiscount) : null;
  const progressPct =
    freeThreshold && freeThreshold > 0
      ? Math.min(100, Math.round((afterDiscount / freeThreshold) * 100))
      : 0;

  return (
    <div className="fixed inset-0 z-[80] flex justify-end no-print">
      <div
        className="absolute inset-0 bg-black/75 backdrop-blur-sm"
        onClick={() => setMiniCartOpen(false)}
      />

      <aside className="relative w-full max-w-md h-full bg-[var(--hasti-surface)] border-s border-[var(--hasti-border)] flex flex-col shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-[var(--hasti-border-subtle)]">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-4 h-4 text-[var(--hasti-gold)]" strokeWidth={1.5} />
            <h2 className="text-sm font-medium tracking-wider text-[var(--hasti-fg)]">
              {dict.cart.title}
            </h2>
            <span className="text-xs text-[var(--hasti-fg-muted)] tabular-nums">
              ({formatLocalizedNumber(cart?.itemCount ?? 0, locale)})
            </span>
          </div>
          <button
            type="button"
            onClick={() => setMiniCartOpen(false)}
            className="p-1.5 text-[var(--hasti-fg-muted)] hover:text-[var(--hasti-gold)] transition cursor-pointer"
            aria-label={dict.common.close}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Configured Free Shipping Progress Bar (only shown if DB shipping method has freeOverRial) */}
        {items.length > 0 && freeThreshold && freeThreshold > 0 && (
          <div className="px-6 py-3 bg-[var(--hasti-surface-elevated)] border-b border-[var(--hasti-border-subtle)]">
            <div className="flex items-center gap-2 text-[11px] text-[var(--hasti-fg-muted)] mb-2">
              <Truck className="w-3.5 h-3.5 text-[var(--hasti-gold)] shrink-0" />
              {remainingForFree === 0 ? (
                <span className="text-[var(--hasti-gold)]">{dict.cart.freeShippingUnlocked}</span>
              ) : (
                <span>
                  {dict.cart.freeShippingProgress}{" "}
                  <strong className="text-[var(--hasti-fg)] tabular-nums">
                    {formatPrice(remainingForFree ?? 0)}
                  </strong>
                </span>
              )}
            </div>
            <div className="h-[2px] w-full bg-[var(--hasti-border-subtle)] overflow-hidden">
              <div
                className="h-full bg-[var(--hasti-gold)] transition-all duration-500"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        )}

        {/* Line Items */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <div className="w-14 h-14 border border-[var(--hasti-border)] flex items-center justify-center mb-5 text-[var(--hasti-gold)]/60">
                <ShoppingBag className="w-6 h-6" strokeWidth={1.2} />
              </div>
              <p className="text-base text-[var(--hasti-fg)] mb-2">{dict.cart.emptyTitle}</p>
              <p className="text-xs text-[var(--hasti-fg-muted)] max-w-[260px] leading-relaxed mb-6">
                {dict.cart.emptySubtitle}
              </p>
              <Link
                href="/shop"
                onClick={() => setMiniCartOpen(false)}
                className="btn-gold-luxury px-7 py-3 text-xs font-medium tracking-wider"
              >
                {dict.cart.continueShopping}
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-[var(--hasti-border-subtle)]">
              {items.map((line) => (
                <li key={line.lineId} className="py-4 flex gap-4">
                  <Link
                    href={`/product/${line.slug}`}
                    onClick={() => setMiniCartOpen(false)}
                    className="w-20 h-24 shrink-0 bg-[#151515] border border-[var(--hasti-border-subtle)] hasti-img-frame-thumb"
                  >
                    <img
                      src={line.imageUrl}
                      alt={locale === "fa" ? line.nameFa : line.nameEn}
                      className="w-full h-full object-cover"
                    />
                  </Link>
                  <div className="flex-1 min-w-0 flex flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          href={`/product/${line.slug}`}
                          onClick={() => setMiniCartOpen(false)}
                          className="text-sm text-[var(--hasti-fg)] hover:text-[var(--hasti-gold)] transition truncate"
                        >
                          {locale === "fa" ? line.nameFa : line.nameEn}
                        </Link>
                        <button
                          type="button"
                          onClick={() => void removeCartLine(line.lineId)}
                          disabled={cartLoading}
                          className="text-[var(--hasti-fg-muted)] hover:text-red-400 transition p-0.5 cursor-pointer"
                          aria-label={dict.cart.remove}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      {(line.variationLabelFa || line.variationLabelEn) && (
                        <p className="text-[11px] text-[var(--hasti-fg-muted)] mt-0.5">
                          {locale === "fa" ? line.variationLabelFa : line.variationLabelEn}
                        </p>
                      )}
                      {!line.isAvailable && (
                        <p className="text-[11px] text-red-400 mt-1">{dict.shop.outOfStock}</p>
                      )}
                    </div>

                    <div className="flex items-center justify-between mt-3">
                      <div className="inline-flex items-center border border-[var(--hasti-border)]">
                        <button
                          type="button"
                          disabled={cartLoading}
                          onClick={() => void updateCartLine(line.lineId, line.quantity - 1)}
                          className="w-7 h-7 flex items-center justify-center text-[var(--hasti-fg-muted)] hover:text-[var(--hasti-gold)] cursor-pointer"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-8 text-center text-xs tabular-nums">
                          {formatLocalizedNumber(line.quantity, locale)}
                        </span>
                        <button
                          type="button"
                          disabled={cartLoading || line.quantity >= line.maxAllowedQuantity}
                          onClick={() => void updateCartLine(line.lineId, line.quantity + 1)}
                          className="w-7 h-7 flex items-center justify-center text-[var(--hasti-fg-muted)] hover:text-[var(--hasti-gold)] disabled:opacity-30 cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>

                      <span className="text-xs font-medium text-[var(--hasti-gold)] tabular-nums">
                        {formatPrice(line.lineTotalRial)}
                      </span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Footer Totals */}
        {items.length > 0 && cart && (
          <div className="border-t border-[var(--hasti-border)] px-6 py-5 bg-[var(--hasti-surface-elevated)] space-y-3">
            <div className="space-y-1.5 text-xs">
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
                <span className="tabular-nums">
                  {cart.shippingRial === 0
                    ? dict.cart.free
                    : formatPrice(cart.shippingRial)}
                </span>
              </div>
              <div className="flex justify-between text-sm font-medium pt-2 border-t border-[var(--hasti-border-subtle)] text-[var(--hasti-fg)]">
                <span>{dict.cart.total}</span>
                <span className="text-[var(--hasti-gold)] tabular-nums">
                  {formatPrice(cart.totalRial)}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-2">
              <Link
                href="/cart"
                onClick={() => setMiniCartOpen(false)}
                className="text-center py-3 text-xs border border-[var(--hasti-border)] text-[var(--hasti-fg)] hover:border-[var(--hasti-gold)] hover:text-[var(--hasti-gold)] transition"
              >
                {dict.cart.viewCart}
              </Link>
              <Link
                href="/checkout"
                onClick={() => setMiniCartOpen(false)}
                className="btn-gold-luxury text-center py-3 text-xs font-medium"
              >
                {dict.cart.checkout}
              </Link>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
