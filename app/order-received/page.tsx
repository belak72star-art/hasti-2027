"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { CheckCircle2, Copy, Printer, AlertCircle } from "lucide-react";
import { StorefrontShell } from "@/components/StorefrontShell";
import { useStorefront } from "@/components/StorefrontProvider";
import { StatusBadge } from "@/components/StatusBadge";
import {
  formatDateLocalized,
  formatIsoRial,
  formatLocalizedNumber,
} from "@/lib/currency";
import type { OrderLineItemSnapshot } from "@/db";

interface OrderReceiptData {
  orderNumber: string;
  orderKey?: string;
  status: string;
  paymentStatus: string;
  gatewayTitleFa: string;
  gatewayTitleEn: string;
  gatewayInstructionsFa: string | null;
  gatewayInstructionsEn: string | null;
  paymentReference?: string;
  lineItems: OrderLineItemSnapshot[];
  subtotalRial: number;
  discountRial: number;
  shippingRial: number;
  taxRial: number;
  totalRial: number;
  couponCode: string | null;
  shippingMethodTitleFa: string | null;
  shippingMethodTitleEn: string | null;
  trackingCode: string | null;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddress: {
    provinceName: string;
    city: string;
    addressLine1?: string;
    addressLine2?: string;
    postalCode?: string;
  };
  createdAt: string;
}

function OrderReceivedContent() {
  const { locale, dict, formatPrice, showToast } = useStorefront();
  const sp = useSearchParams();
  const orderNumber = sp.get("orderNumber") || "";
  const orderKey = sp.get("orderKey") || "";

  const [order, setOrder] = useState<OrderReceiptData | null>(null);
  const [notes, setNotes] = useState<Array<{ id: number; authorName: string; content: string; createdAt: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!orderNumber) {
      setError(locale === "fa" ? "شماره سفارش مشخص نیست." : "Missing order number.");
      setLoading(false);
      return;
    }
    const qs = new URLSearchParams({ orderNumber });
    if (orderKey) qs.set("orderKey", orderKey);

    fetch(`/api/storefront/orders/track?${qs.toString()}`, { cache: "no-store" })
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw new Error(d.error || "Unauthorized");
        setOrder(d.order);
        setNotes(d.notes ?? []);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [orderNumber, orderKey, locale]);

  const copyText = (val: string) => {
    navigator.clipboard?.writeText(val);
    showToast(locale === "fa" ? "کپی شد" : "Copied to clipboard", "gold");
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 md:py-16">
      {loading ? (
        <div className="h-80 bg-[var(--hasti-surface)] animate-pulse" />
      ) : error || !order ? (
        <div className="p-10 bg-[var(--hasti-surface)] border border-red-500/35 text-center space-y-4">
          <AlertCircle className="w-8 h-8 mx-auto text-red-400" />
          <p className="text-sm text-red-200">{error}</p>
          <Link href="/track-order" className="btn-gold-luxury inline-block px-6 py-2.5 text-xs">
            {dict.nav.trackOrder}
          </Link>
        </div>
      ) : (
        <div className="space-y-8">
          <div className="text-center space-y-3 pb-8 border-b border-[var(--hasti-border)]">
            <CheckCircle2 className="w-12 h-12 mx-auto text-[var(--hasti-gold)]" strokeWidth={1.3} />
            <p className="text-[11px] uppercase tracking-[0.26em] text-[var(--hasti-gold)]">
              HASTI BAGS — RECEIPT
            </p>
            <h1
              className={`text-2xl sm:text-3xl font-light text-[var(--hasti-fg)] ${
                locale === "en" ? "font-serif-luxury text-4xl" : ""
              }`}
            >
              {dict.order.receivedTitle}
            </h1>
            <p className="text-xs sm:text-sm text-[var(--hasti-fg-muted)] max-w-lg mx-auto">
              {dict.order.receivedSubtitle}
            </p>
          </div>

          {/* Key Metadata Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 bg-[var(--hasti-surface)] border border-[var(--hasti-border-subtle)]">
              <p className="text-[10px] text-[var(--hasti-fg-muted)] mb-1">{dict.order.orderNumber}</p>
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-medium text-[var(--hasti-gold)] tabular-nums" dir="ltr">
                  {order.orderNumber}
                </span>
                <button
                  type="button"
                  onClick={() => copyText(order.orderNumber)}
                  className="text-[var(--hasti-fg-muted)] hover:text-[var(--hasti-gold)] cursor-pointer no-print"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {order.orderKey && (
              <div className="p-4 bg-[var(--hasti-surface)] border border-[var(--hasti-border)]">
                <p className="text-[10px] text-[var(--hasti-fg-muted)] mb-1">{dict.order.orderKey}</p>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-mono truncate text-[var(--hasti-fg)]" dir="ltr">
                    {order.orderKey}
                  </span>
                  <button
                    type="button"
                    onClick={() => copyText(order.orderKey!)}
                    className="text-[var(--hasti-gold)] cursor-pointer no-print shrink-0"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}

            <div className="p-4 bg-[var(--hasti-surface)] border border-[var(--hasti-border-subtle)]">
              <p className="text-[10px] text-[var(--hasti-fg-muted)] mb-1.5">{dict.order.status}</p>
              <StatusBadge status={order.status} locale={locale} kind="order" />
            </div>

            <div className="p-4 bg-[var(--hasti-surface)] border border-[var(--hasti-border-subtle)]">
              <p className="text-[10px] text-[var(--hasti-fg-muted)] mb-1.5">
                {dict.order.paymentStatus}
              </p>
              <StatusBadge status={order.paymentStatus} locale={locale} kind="payment" />
            </div>
          </div>

          {/* Payment Instructions */}
          {(order.gatewayInstructionsFa || order.gatewayInstructionsEn) &&
            order.paymentStatus !== "paid" && (
              <div className="p-5 bg-[var(--hasti-surface-elevated)] border border-[var(--hasti-gold)]/50 text-xs leading-7 text-[var(--hasti-fg)]">
                <strong className="text-[var(--hasti-gold)] block mb-1">
                  {locale === "fa" ? order.gatewayTitleFa : order.gatewayTitleEn}
                </strong>
                <p>{locale === "fa" ? order.gatewayInstructionsFa : order.gatewayInstructionsEn}</p>
              </div>
            )}

          {/* Items & Totals */}
          <div className="bg-[var(--hasti-surface)] border border-[var(--hasti-border-subtle)] p-6 space-y-5">
            <h2 className="text-xs uppercase tracking-[0.2em] text-[var(--hasti-gold)]">
              {dict.order.items}
            </h2>
            <ul className="divide-y divide-[var(--hasti-border-subtle)]">
              {order.lineItems.map((li) => (
                <li key={li.lineId} className="py-3.5 flex items-center gap-4 text-xs sm:text-sm">
                  <img
                    src={li.imageUrl}
                    alt={locale === "fa" ? li.nameFa : li.nameEn}
                    className="w-14 h-16 object-cover bg-[#141414]"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-[var(--hasti-fg)]">
                      {locale === "fa" ? li.nameFa : li.nameEn}
                    </p>
                    {(li.variationLabelFa || li.variationLabelEn) && (
                      <p className="text-[11px] text-[var(--hasti-fg-muted)]">
                        {locale === "fa" ? li.variationLabelFa : li.variationLabelEn}
                      </p>
                    )}
                    <p className="text-[11px] text-[var(--hasti-fg-muted)] tabular-nums">
                      {formatLocalizedNumber(li.quantity, locale)} ×{" "}
                      {formatPrice(li.unitPriceRial)}
                    </p>
                  </div>
                  <span className="tabular-nums text-[var(--hasti-gold)] whitespace-nowrap">
                    {formatPrice(li.lineTotalRial)}
                  </span>
                </li>
              ))}
            </ul>

            <div className="pt-4 border-t border-[var(--hasti-border-subtle)] space-y-2 text-xs max-w-sm ms-auto">
              <div className="flex justify-between text-[var(--hasti-fg-muted)]">
                <span>{dict.cart.subtotal}</span>
                <span className="tabular-nums">{formatPrice(order.subtotalRial)}</span>
              </div>
              {order.discountRial > 0 && (
                <div className="flex justify-between text-emerald-400">
                  <span>{dict.cart.discount}</span>
                  <span className="tabular-nums">− {formatPrice(order.discountRial)}</span>
                </div>
              )}
              <div className="flex justify-between text-[var(--hasti-fg-muted)]">
                <span>{dict.cart.shipping}</span>
                <span className="tabular-nums">
                  {order.shippingRial === 0
                    ? dict.cart.free
                    : formatPrice(order.shippingRial)}
                </span>
              </div>
              <div className="flex justify-between text-[var(--hasti-fg-muted)]">
                <span>{dict.cart.tax}</span>
                <span className="tabular-nums">{formatPrice(order.taxRial)}</span>
              </div>
              <div className="flex justify-between text-base font-medium pt-3 border-t border-[var(--hasti-border)] text-[var(--hasti-fg)]">
                <span>{dict.cart.total}</span>
                <span className="text-[var(--hasti-gold)] tabular-nums">
                  {formatPrice(order.totalRial)}
                </span>
              </div>
              <p className="text-[10px] text-[var(--hasti-fg-muted)] text-end tabular-nums">
                {formatIsoRial(order.totalRial, locale)}
              </p>
            </div>
          </div>

          {/* Address & Notes */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
            <div className="p-5 bg-[var(--hasti-surface)] border border-[var(--hasti-border-subtle)] space-y-2">
              <h3 className="text-[var(--hasti-gold)] uppercase tracking-wider mb-2">
                {dict.checkout.stepAddress}
              </h3>
              <p className="text-[var(--hasti-fg)]">{order.customerName}</p>
              <p className="text-[var(--hasti-fg-muted)]">{order.customerEmail} • {order.customerPhone}</p>
              <p className="text-[var(--hasti-fg-muted)]">
                {order.shippingAddress.provinceName}، {order.shippingAddress.city}
                {order.shippingAddress.addressLine1 ? ` — ${order.shippingAddress.addressLine1}` : ""}
              </p>
              {order.shippingAddress.postalCode && (
                <p className="text-[var(--hasti-fg-muted)] tabular-nums">
                  {dict.checkout.postalCode}: {order.shippingAddress.postalCode}
                </p>
              )}
              <p className="text-[var(--hasti-fg-muted)] pt-2">
                {dict.order.date}: {formatDateLocalized(order.createdAt, locale)}
              </p>
            </div>

            <div className="p-5 bg-[var(--hasti-surface)] border border-[var(--hasti-border-subtle)] space-y-2">
              <h3 className="text-[var(--hasti-gold)] uppercase tracking-wider mb-2">
                {dict.order.orderNotes}
              </h3>
              {notes.length === 0 ? (
                <p className="text-[var(--hasti-fg-muted)]">—</p>
              ) : (
                <ul className="space-y-2">
                  {notes.map((n) => (
                    <li key={n.id} className="border-b border-[var(--hasti-border-subtle)] pb-2 last:border-0">
                      <p className="text-[var(--hasti-fg)]">{n.content}</p>
                      <p className="text-[10px] text-[var(--hasti-fg-muted)] mt-0.5">
                        {n.authorName} • {formatDateLocalized(n.createdAt, locale)}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-4 pt-4 no-print">
            <button
              type="button"
              onClick={() => window.print()}
              className="px-6 py-3 text-xs border border-[var(--hasti-border)] text-[var(--hasti-fg)] hover:border-[var(--hasti-gold)] inline-flex items-center gap-2 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>{dict.order.print}</span>
            </button>
            <Link href="/shop" className="btn-gold-luxury px-8 py-3 text-xs font-medium">
              {dict.cart.continueShopping}
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}

export default function OrderReceivedPage() {
  return (
    <StorefrontShell>
      <Suspense fallback={<div className="min-h-[60vh]" />}>
        <OrderReceivedContent />
      </Suspense>
    </StorefrontShell>
  );
}
