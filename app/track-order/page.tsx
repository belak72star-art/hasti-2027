"use client";

import React, { useState } from "react";
import { PackageSearch, ShieldCheck, AlertCircle, Check } from "lucide-react";
import { StorefrontShell } from "@/components/StorefrontShell";
import { useStorefront } from "@/components/StorefrontProvider";
import { StatusBadge } from "@/components/StatusBadge";
import { formatDateLocalized } from "@/lib/currency";
import type { OrderLineItemSnapshot } from "@/db";

const STAGES = ["awaiting_verification", "processing", "shipped", "delivered"] as const;

export default function TrackOrderPage() {
  const { locale, dict, formatPrice } = useStorefront();
  const [orderNumber, setOrderNumber] = useState("");
  const [orderKey, setOrderKey] = useState("");
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<{
    order: {
      orderNumber: string;
      status: string;
      paymentStatus: string;
      totalRial: number;
      trackingCode: string | null;
      shippingMethodTitleFa: string | null;
      shippingMethodTitleEn: string | null;
      customerName: string;
      shippingAddress: { provinceName: string; city: string; addressLine1?: string };
      lineItems: OrderLineItemSnapshot[];
      createdAt: string;
    };
    notes: Array<{ id: number; authorName: string; content: string; createdAt: string }>;
    masked: boolean;
  } | null>(null);

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setResult(null);
    setLoading(true);
    try {
      const sp = new URLSearchParams({ orderNumber: orderNumber.trim() });
      if (orderKey.trim()) sp.set("orderKey", orderKey.trim());
      if (email.trim()) sp.set("email", email.trim());
      const res = await fetch(`/api/storefront/orders/track?${sp.toString()}`, { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || dict.common.errorGeneric);
      } else {
        setResult(data);
      }
    } finally {
      setLoading(false);
    }
  };

  const activeStageIndex = result
    ? STAGES.indexOf(result.order.status as (typeof STAGES)[number])
    : -1;

  return (
    <StorefrontShell>
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-14 md:py-20 space-y-10">
        <div className="text-center space-y-3">
          <PackageSearch className="w-10 h-10 mx-auto text-[var(--hasti-gold)]" strokeWidth={1.25} />
          <p className="text-[11px] uppercase tracking-[0.26em] text-[var(--hasti-gold)]">
            HASTI BAGS — ORDER TRACKING
          </p>
          <h1
            className={`text-2xl sm:text-4xl font-light text-[var(--hasti-fg)] ${
              locale === "en" ? "font-serif-luxury" : ""
            }`}
          >
            {dict.order.trackTitle}
          </h1>
          <p className="text-xs sm:text-sm text-[var(--hasti-fg-muted)] max-w-lg mx-auto leading-relaxed">
            {dict.order.trackSubtitle}
          </p>
        </div>

        <form
          onSubmit={handleTrack}
          className="p-6 sm:p-8 bg-[var(--hasti-surface)] border border-[var(--hasti-border)] space-y-4"
        >
          <div>
            <label className="block text-[11px] text-[var(--hasti-fg-muted)] mb-1.5">
              {dict.order.orderNumber} *
            </label>
            <input
              type="text"
              required
              dir="ltr"
              value={orderNumber}
              onChange={(e) => setOrderNumber(e.target.value)}
              placeholder="HB-1404-1001"
              className="w-full bg-[var(--hasti-input-bg)] border border-[var(--hasti-border)] px-4 py-3 text-xs text-[var(--hasti-fg)] focus:outline-none focus:border-[var(--hasti-gold)]"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] text-[var(--hasti-fg-muted)] mb-1.5">
                {dict.order.orderKey}
              </label>
              <input
                type="text"
                dir="ltr"
                value={orderKey}
                onChange={(e) => setOrderKey(e.target.value)}
                placeholder="hbo_..."
                className="w-full bg-[var(--hasti-input-bg)] border border-[var(--hasti-border)] px-4 py-3 text-xs font-mono text-[var(--hasti-fg)] focus:outline-none focus:border-[var(--hasti-gold)]"
              />
            </div>
            <div>
              <label className="block text-[11px] text-[var(--hasti-fg-muted)] mb-1.5">
                {dict.checkout.email} ({locale === "fa" ? "یا کلید بالا" : "or Order Key"})
              </label>
              <input
                type="email"
                dir="ltr"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="client@example.ir"
                className="w-full bg-[var(--hasti-input-bg)] border border-[var(--hasti-border)] px-4 py-3 text-xs text-[var(--hasti-fg)] focus:outline-none focus:border-[var(--hasti-gold)]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full btn-gold-luxury py-3.5 text-xs font-medium uppercase tracking-[0.16em] cursor-pointer disabled:opacity-50"
          >
            {loading ? dict.admin.loading : dict.order.trackButton}
          </button>

          <p className="text-[11px] text-[var(--hasti-fg-muted)] flex items-center gap-2 pt-1">
            <ShieldCheck className="w-3.5 h-3.5 text-[var(--hasti-gold)] shrink-0" />
            <span>
              {locale === "fa"
                ? "سفارش نمونه برای تست: شماره HB-1404-1001 با کلید hbo_sample_1001_sara_key"
                : "Sample lookup: HB-1404-1001 with key hbo_sample_1001_sara_key"}
            </span>
          </p>
        </form>

        {error && (
          <div className="p-4 bg-red-950/60 border border-red-500/40 text-red-200 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {result && (
          <div className="p-6 sm:p-8 bg-[var(--hasti-surface)] border border-[var(--hasti-border)] space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[var(--hasti-border-subtle)]">
              <div>
                <p className="text-lg font-medium text-[var(--hasti-gold)] tabular-nums" dir="ltr">
                  {result.order.orderNumber}
                </p>
                <p className="text-xs text-[var(--hasti-fg-muted)] mt-0.5">
                  {formatDateLocalized(result.order.createdAt, locale)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge status={result.order.status} locale={locale} kind="order" />
                <StatusBadge status={result.order.paymentStatus} locale={locale} kind="payment" />
              </div>
            </div>

            {result.masked && (
              <p className="text-[11px] text-amber-300 bg-amber-950/40 border border-amber-500/30 p-3">
                {locale === "fa"
                  ? "به‌منظور حفظ حریم خصوصی، اطلاعات تماس و نشانی کامل تنها با وارد کردن Order Key یا ورود به حساب مالک نمایش داده می‌شود."
                  : "For privacy protection, full address and contact details are only displayed when presenting your private Order Key or signing in."}
              </p>
            )}

            {/* Progress Timeline */}
            {activeStageIndex >= 0 && (
              <div className="grid grid-cols-4 gap-2 py-4">
                {STAGES.map((st, idx) => {
                  const done = idx <= activeStageIndex;
                  return (
                    <div key={st} className="text-center space-y-2">
                      <div
                        className={`w-7 h-7 mx-auto flex items-center justify-center border text-xs ${
                          done
                            ? "bg-[var(--hasti-gold)] border-[var(--hasti-gold)] text-[#080808]"
                            : "border-[var(--hasti-border-subtle)] text-[var(--hasti-fg-muted)]"
                        }`}
                      >
                        {done ? <Check className="w-3.5 h-3.5" /> : idx + 1}
                      </div>
                      <p className="text-[10px] sm:text-[11px] text-[var(--hasti-fg-muted)]">
                        {dict.order.statuses[st]}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs bg-[var(--hasti-surface-elevated)] p-4 border border-[var(--hasti-border-subtle)]">
              <div>
                <p className="text-[var(--hasti-fg-muted)] mb-1">{dict.cart.total}</p>
                <p className="text-[var(--hasti-gold)] font-medium tabular-nums">
                  {formatPrice(result.order.totalRial)}
                </p>
              </div>
              <div>
                <p className="text-[var(--hasti-fg-muted)] mb-1">{dict.order.shippingMethod}</p>
                <p className="text-[var(--hasti-fg)]">
                  {locale === "fa"
                    ? result.order.shippingMethodTitleFa
                    : result.order.shippingMethodTitleEn}
                </p>
              </div>
              <div>
                <p className="text-[var(--hasti-fg-muted)] mb-1">{dict.order.trackingCode}</p>
                <p className="text-[var(--hasti-fg)] font-mono" dir="ltr">
                  {result.order.trackingCode || "—"}
                </p>
              </div>
            </div>

            {result.notes.length > 0 && (
              <div className="space-y-2 text-xs">
                <h3 className="text-[var(--hasti-gold)] uppercase tracking-wider">
                  {dict.order.orderNotes}
                </h3>
                {result.notes.map((n) => (
                  <div key={n.id} className="p-3 border border-[var(--hasti-border-subtle)]">
                    <p className="text-[var(--hasti-fg)]">{n.content}</p>
                    <p className="text-[10px] text-[var(--hasti-fg-muted)] mt-1">
                      {formatDateLocalized(n.createdAt, locale)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </StorefrontShell>
  );
}
