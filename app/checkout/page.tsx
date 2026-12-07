"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Lock, ShieldCheck, Truck, CreditCard, AlertCircle } from "lucide-react";
import { StorefrontShell } from "@/components/StorefrontShell";
import {
  orderReceivedUrl,
  useCart,
  useStorefrontState,
  useStoreInfo,
} from "@/commerce/storefront";
import { IRAN_PROVINCES } from "@/lib/iran-provinces";
import { formatIsoRial, formatLocalizedNumber } from "@/lib/currency";
import type { AddressRecord } from "@/db";

export default function CheckoutPage() {
  const router = useRouter();
  const { locale, dict, formatPrice, user, showToast } = useStorefrontState();
  const { status: cartStatus, cart, refresh: refreshCart, chooseShipping: updateCartShipping } =
    useCart();
  // Payment gateways, currency & countries strictly from useStoreInfo() — NEVER off cart!
  const storeInfo = useStoreInfo();
  const gateways = storeInfo.paymentGateways;
  const provinces = storeInfo.countries[0]?.provinces ?? IRAN_PROVINCES;

  const [savedAddresses, setSavedAddresses] = useState<AddressRecord[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  // Idempotency key prevents accidental double order creation on retry/double-click
  const idempotencyKeyRef = useRef<string>("");
  useEffect(() => {
    idempotencyKeyRef.current = `chk_${Date.now()}_${Math.random().toString(36).slice(2, 12)}`;
  }, []);

  // Form fields
  const [email, setEmail] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phone, setPhone] = useState("");
  const [provinceCode, setProvinceCode] = useState("TEH");
  const [city, setCity] = useState("تهران");
  const [addressLine1, setAddressLine1] = useState("");
  const [addressLine2, setAddressLine2] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [customerNote, setCustomerNote] = useState("");
  const [selectedGateway, setSelectedGateway] = useState("");

  useEffect(() => {
    if (!selectedGateway && gateways.length > 0) {
      const firstActive = gateways.find((g) => g.isEnabled);
      if (firstActive) setSelectedGateway(firstActive.code);
    }
  }, [gateways, selectedGateway]);

  useEffect(() => {
    if (cart?.shippingProvince) {
      setProvinceCode(cart.shippingProvince);
    }
  }, [cart?.shippingProvince]);

  useEffect(() => {
    fetch("/api/auth/me", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((meData) => {
        if (!meData) return;
        if (meData.user) {
          setEmail((v) => v || meData.user.email);
          setPhone((v) => v || meData.user.phone || "");
          const parts = String(meData.user.fullName || "").split(" ");
          setFirstName((v) => v || parts[0] || "");
          setLastName((v) => v || parts.slice(1).join(" ") || "");
        }
        if (meData.customer?.savedAddresses?.length > 0) {
          setSavedAddresses(meData.customer.savedAddresses);
        }
      })
      .catch(() => null);
  }, [user]);

  const fillAddress = (addr: AddressRecord) => {
    setFirstName(addr.firstName);
    setLastName(addr.lastName);
    setPhone(addr.phone);
    setProvinceCode(addr.provinceCode);
    setCity(addr.city);
    setAddressLine1(addr.addressLine1);
    setAddressLine2(addr.addressLine2 || "");
    setPostalCode(addr.postalCode);
    void updateCartShipping(addr.provinceCode, null);
  };

  const handleProvinceChange = async (code: string) => {
    setProvinceCode(code);
    const found = IRAN_PROVINCES.find((p) => p.code === code);
    if (found) setCity(locale === "fa" ? found.nameFa : found.nameEn);
    await updateCartShipping(code, null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    if (!cart || cart.items.length === 0) {
      setErrorMsg(dict.cart.emptyTitle);
      return;
    }
    if (!cart.selectedShippingMethod) {
      setErrorMsg(locale === "fa" ? "لطفاً روش ارسال را انتخاب کنید." : "Select a shipping method.");
      return;
    }
    if (!selectedGateway) {
      setErrorMsg(dict.checkout.noGateways);
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/storefront/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          idempotencyKey: idempotencyKeyRef.current,
          customerEmail: email.trim(),
          shippingAddress: {
            firstName: firstName.trim(),
            lastName: lastName.trim(),
            phone: phone.trim(),
            countryCode: "IR",
            provinceCode,
            city: city.trim(),
            addressLine1: addressLine1.trim(),
            addressLine2: addressLine2.trim(),
            postalCode: postalCode.trim(),
          },
          sameAsBilling: true,
          shippingMethodId: cart.selectedShippingMethod.id,
          paymentGatewayCode: selectedGateway,
          couponCode: cart.coupon?.valid ? cart.coupon.code : null,
          customerNote: customerNote.trim(),
          locale,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || dict.common.errorGeneric);
        showToast(data.error || dict.common.errorGeneric, "error");
        return;
      }

      await refreshCart();

      if (data.paymentMode === "redirect" && data.redirectUrl) {
        window.location.href = data.redirectUrl;
        return;
      }

      router.push(orderReceivedUrl(data.orderNumber, data.orderKey));
    } catch {
      setErrorMsg(dict.common.errorGeneric);
    } finally {
      setSubmitting(false);
    }
  };

  const isLoading = cartStatus === "loading" || storeInfo.status === "loading";

  return (
    <StorefrontShell>
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-12 py-10 md:py-16">
        <div className="border-b border-[var(--hasti-border)] pb-6 mb-10 flex items-center justify-between gap-4">
          <div>
            <p className="hasti-eyebrow mb-1.5">
              HASTI BAGS — SECURE CHECKOUT ({storeInfo.currency.iso})
            </p>
            <h1
              className={`text-2xl sm:text-3xl font-light text-[var(--hasti-fg)] ${
                locale === "en" ? "font-serif-luxury text-4xl" : ""
              }`}
            >
              {dict.checkout.title}
            </h1>
          </div>
          <Lock className="w-5 h-5 text-[var(--hasti-gold)] shrink-0" strokeWidth={1.4} />
        </div>

        {isLoading ? (
          <div className="h-72 hasti-panel animate-pulse" />
        ) : cartStatus === "empty" ? (
          <div className="py-24 text-center bg-[var(--hasti-surface)] border border-[var(--hasti-border-subtle)] space-y-4">
            <p className="text-base text-[var(--hasti-fg)]">{dict.cart.emptyTitle}</p>
            <Link href="/shop" className="btn-gold-luxury inline-block px-8 py-3 text-xs font-medium">
              {dict.cart.continueShopping}
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            {/* Left / Start Checkout Form */}
            <div className="lg:col-span-7 space-y-8">
              {errorMsg && (
                <div className="p-4 bg-red-950/60 border border-red-500/40 text-red-200 text-xs flex items-center gap-2.5">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {/* Saved addresses quick selector */}
              {savedAddresses.length > 0 && (
                <div className="p-5 bg-[var(--hasti-surface)] border border-[var(--hasti-border)] space-y-3">
                  <p className="text-xs text-[var(--hasti-gold)]">{dict.checkout.savedAddresses}</p>
                  <div className="flex flex-wrap gap-2">
                    {savedAddresses.map((addr, i) => (
                      <button
                        key={addr.id || i}
                        type="button"
                        onClick={() => fillAddress(addr)}
                        className="px-3.5 py-2 text-xs border border-[var(--hasti-border)] hover:border-[var(--hasti-gold)] text-[var(--hasti-fg)] cursor-pointer transition"
                      >
                        {addr.label || `${addr.city} — ${addr.firstName}`}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Step 1: Contact */}
              <section className="p-6 bg-[var(--hasti-surface)] border border-[var(--hasti-border-subtle)] space-y-4">
                <h2 className="text-sm font-medium text-[var(--hasti-gold)] flex items-center gap-2">
                  <span className="w-5 h-5 border border-[var(--hasti-gold)] text-[11px] flex items-center justify-center tabular-nums">
                    {formatLocalizedNumber(1, locale)}
                  </span>
                  <span>{dict.checkout.stepContact}</span>
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] text-[var(--hasti-fg-muted)] mb-1.5">
                      {dict.checkout.email} *
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      dir="ltr"
                      className="w-full bg-[var(--hasti-input-bg)] border border-[var(--hasti-border)] px-3.5 py-2.5 text-xs text-[var(--hasti-fg)] focus:outline-none focus:border-[var(--hasti-gold)]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[var(--hasti-fg-muted)] mb-1.5">
                      {dict.checkout.phone} *
                    </label>
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="09121234567"
                      dir="ltr"
                      className="w-full bg-[var(--hasti-input-bg)] border border-[var(--hasti-border)] px-3.5 py-2.5 text-xs text-[var(--hasti-fg)] focus:outline-none focus:border-[var(--hasti-gold)]"
                    />
                  </div>
                </div>
              </section>

              {/* Step 2: Shipping Address (Iran IR) */}
              <section className="p-6 bg-[var(--hasti-surface)] border border-[var(--hasti-border-subtle)] space-y-4">
                <h2 className="text-sm font-medium text-[var(--hasti-gold)] flex items-center gap-2">
                  <span className="w-5 h-5 border border-[var(--hasti-gold)] text-[11px] flex items-center justify-center tabular-nums">
                    {formatLocalizedNumber(2, locale)}
                  </span>
                  <span>{dict.checkout.stepAddress}</span>
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] text-[var(--hasti-fg-muted)] mb-1.5">
                      {dict.checkout.firstName} *
                    </label>
                    <input
                      type="text"
                      required
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      className="w-full bg-[var(--hasti-input-bg)] border border-[var(--hasti-border)] px-3.5 py-2.5 text-xs text-[var(--hasti-fg)] focus:outline-none focus:border-[var(--hasti-gold)]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[var(--hasti-fg-muted)] mb-1.5">
                      {dict.checkout.lastName} *
                    </label>
                    <input
                      type="text"
                      required
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      className="w-full bg-[var(--hasti-input-bg)] border border-[var(--hasti-border)] px-3.5 py-2.5 text-xs text-[var(--hasti-fg)] focus:outline-none focus:border-[var(--hasti-gold)]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[var(--hasti-fg-muted)] mb-1.5">
                      {dict.checkout.country}
                    </label>
                    <input
                      type="text"
                      readOnly
                      value={locale === "fa" ? "ایران (IR)" : "Iran (IR)"}
                      className="w-full bg-[var(--hasti-surface-elevated)] border border-[var(--hasti-border-subtle)] px-3.5 py-2.5 text-xs text-[var(--hasti-fg-muted)]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[var(--hasti-fg-muted)] mb-1.5">
                      {dict.checkout.province} *
                    </label>
                    <select
                      value={provinceCode}
                      onChange={(e) => void handleProvinceChange(e.target.value)}
                      className="w-full bg-[var(--hasti-input-bg)] border border-[var(--hasti-border)] px-3.5 py-2.5 text-xs text-[var(--hasti-fg)] focus:outline-none focus:border-[var(--hasti-gold)]"
                    >
                      {provinces.map((p) => (
                        <option key={p.code} value={p.code}>
                          {locale === "fa" ? p.nameFa : p.nameEn}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] text-[var(--hasti-fg-muted)] mb-1.5">
                      {dict.checkout.city} *
                    </label>
                    <input
                      type="text"
                      required
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="w-full bg-[var(--hasti-input-bg)] border border-[var(--hasti-border)] px-3.5 py-2.5 text-xs text-[var(--hasti-fg)] focus:outline-none focus:border-[var(--hasti-gold)]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[var(--hasti-fg-muted)] mb-1.5">
                      {dict.checkout.postalCode} *
                    </label>
                    <input
                      type="text"
                      required
                      value={postalCode}
                      onChange={(e) => setPostalCode(e.target.value)}
                      placeholder="1964912345"
                      dir="ltr"
                      className="w-full bg-[var(--hasti-input-bg)] border border-[var(--hasti-border)] px-3.5 py-2.5 text-xs text-[var(--hasti-fg)] focus:outline-none focus:border-[var(--hasti-gold)] tabular-nums"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] text-[var(--hasti-fg-muted)] mb-1.5">
                    {dict.checkout.address1} *
                  </label>
                  <input
                    type="text"
                    required
                    value={addressLine1}
                    onChange={(e) => setAddressLine1(e.target.value)}
                    className="w-full bg-[var(--hasti-input-bg)] border border-[var(--hasti-border)] px-3.5 py-2.5 text-xs text-[var(--hasti-fg)] focus:outline-none focus:border-[var(--hasti-gold)]"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] text-[var(--hasti-fg-muted)] mb-1.5">
                      {dict.checkout.address2}
                    </label>
                    <input
                      type="text"
                      value={addressLine2}
                      onChange={(e) => setAddressLine2(e.target.value)}
                      className="w-full bg-[var(--hasti-input-bg)] border border-[var(--hasti-border)] px-3.5 py-2.5 text-xs text-[var(--hasti-fg)] focus:outline-none focus:border-[var(--hasti-gold)]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[var(--hasti-fg-muted)] mb-1.5">
                      {dict.checkout.orderNote}
                    </label>
                    <input
                      type="text"
                      value={customerNote}
                      onChange={(e) => setCustomerNote(e.target.value)}
                      className="w-full bg-[var(--hasti-input-bg)] border border-[var(--hasti-border)] px-3.5 py-2.5 text-xs text-[var(--hasti-fg)] focus:outline-none focus:border-[var(--hasti-gold)]"
                    />
                  </div>
                </div>
              </section>

              {/* Step 3: Shipping Method (from ShippingTaxLocation DB) */}
              <section className="p-6 bg-[var(--hasti-surface)] border border-[var(--hasti-border-subtle)] space-y-4">
                <h2 className="text-sm font-medium text-[var(--hasti-gold)] flex items-center gap-2">
                  <Truck className="w-4 h-4" />
                  <span>{dict.checkout.stepShipping}</span>
                  <span className="text-[11px] text-[var(--hasti-fg-muted)] font-normal">
                    ({locale === "fa" ? cart?.shippingLocationLabelFa : cart?.shippingLocationLabelEn})
                  </span>
                </h2>
                <div className="space-y-2.5">
                  {(cart?.availableShippingMethods ?? []).map((m) => (
                    <label
                      key={m.id}
                      className={`flex items-center justify-between gap-4 p-4 border text-xs cursor-pointer transition ${
                        cart?.selectedShippingMethod?.id === m.id
                          ? "border-[var(--hasti-gold)] bg-[var(--hasti-gold)]/10"
                          : "border-[var(--hasti-border-subtle)] hover:border-[var(--hasti-border)]"
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <input
                          type="radio"
                          name="shippingMethod"
                          checked={cart?.selectedShippingMethod?.id === m.id}
                          onChange={() => void updateCartShipping(provinceCode, m.id)}
                          className="mt-0.5 accent-[#C6A15B]"
                        />
                        <div>
                          <p className="text-[var(--hasti-fg)] font-medium">
                            {locale === "fa" ? m.titleFa : m.titleEn}
                          </p>
                          <p className="text-[11px] text-[var(--hasti-fg-muted)] mt-0.5">
                            {locale === "fa" ? m.estimatedDaysFa : m.estimatedDaysEn}
                          </p>
                        </div>
                      </div>
                      <span className="tabular-nums text-[var(--hasti-gold)] font-medium whitespace-nowrap">
                        {m.effectiveCostRial === 0
                          ? dict.cart.free
                          : formatPrice(m.effectiveCostRial)}
                      </span>
                    </label>
                  ))}
                </div>
              </section>

              {/* Step 4: Payment Gateway Adapters */}
              <section className="p-6 bg-[var(--hasti-surface)] border border-[var(--hasti-border-subtle)] space-y-4">
                <h2 className="text-sm font-medium text-[var(--hasti-gold)] flex items-center gap-2">
                  <CreditCard className="w-4 h-4" />
                  <span>{dict.checkout.stepPayment}</span>
                </h2>
                <div className="space-y-2.5">
                  {gateways.map((gw) => (
                    <label
                      key={gw.code}
                      className={`block p-4 border text-xs transition ${
                        !gw.isEnabled
                          ? "border-[var(--hasti-border-subtle)] opacity-50 cursor-not-allowed"
                          : selectedGateway === gw.code
                            ? "border-[var(--hasti-gold)] bg-[var(--hasti-gold)]/10 cursor-pointer"
                            : "border-[var(--hasti-border-subtle)] hover:border-[var(--hasti-border)] cursor-pointer"
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <input
                          type="radio"
                          name="paymentGateway"
                          disabled={!gw.isEnabled}
                          checked={selectedGateway === gw.code}
                          onChange={() => setSelectedGateway(gw.code)}
                          className="mt-0.5 accent-[#C6A15B]"
                        />
                        <div className="flex-1 space-y-1">
                          <div className="flex items-center justify-between gap-2 flex-wrap">
                            <span className="text-[var(--hasti-fg)] font-medium">
                              {locale === "fa" ? gw.titleFa : gw.titleEn}
                            </span>
                            {!gw.isEnabled && (
                              <span className="px-2 py-0.5 text-[10px] border border-amber-500/40 text-amber-300">
                                {dict.checkout.disabledGatewayNote}
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-[var(--hasti-fg-muted)] leading-relaxed">
                            {locale === "fa" ? gw.descriptionFa : gw.descriptionEn}
                          </p>
                          {selectedGateway === gw.code && gw.instructionsFa && (
                            <p className="text-[11px] text-[var(--hasti-gold)] pt-2 border-t border-[var(--hasti-border-subtle)] mt-2">
                              {locale === "fa" ? gw.instructionsFa : gw.instructionsEn}
                            </p>
                          )}
                        </div>
                      </div>
                    </label>
                  ))}
                </div>
              </section>
            </div>

            {/* Right / End Server-Locked Order Summary */}
            <aside className="lg:col-span-5">
              {cart && (
                <div className="sticky top-28 p-6 bg-[var(--hasti-surface)] border border-[var(--hasti-border)] space-y-5">
                  <h2 className="text-sm font-medium text-[var(--hasti-gold)] uppercase tracking-[0.16em]">
                    {dict.checkout.orderSummary}
                  </h2>

                  <ul className="divide-y divide-[var(--hasti-border-subtle)] max-h-72 overflow-y-auto">
                    {cart.items.map((line) => (
                      <li key={line.lineId} className="py-3 flex items-center gap-3 text-xs">
                        <img
                          src={line.imageUrl}
                          alt={locale === "fa" ? line.nameFa : line.nameEn}
                          className="w-12 h-14 object-cover bg-[#141414] border border-[var(--hasti-border-subtle)]"
                        />
                        <div className="flex-1 min-w-0">
                          <p className="text-[var(--hasti-fg)] truncate">
                            {locale === "fa" ? line.nameFa : line.nameEn}
                          </p>
                          <p className="text-[10px] text-[var(--hasti-fg-muted)] tabular-nums">
                            {formatLocalizedNumber(line.quantity, locale)} ×{" "}
                            {formatPrice(line.unitPriceRial)}
                          </p>
                        </div>
                        <span className="tabular-nums text-[var(--hasti-fg)] whitespace-nowrap">
                          {formatPrice(line.lineTotalRial)}
                        </span>
                      </li>
                    ))}
                  </ul>

                  <div className="space-y-2 text-xs pt-3 border-t border-[var(--hasti-border-subtle)]">
                    <div className="flex justify-between text-[var(--hasti-fg-muted)]">
                      <span>{dict.cart.subtotal}</span>
                      <span className="tabular-nums text-[var(--hasti-fg)]">
                        {formatPrice(cart.subtotalRial)}
                      </span>
                    </div>
                    {cart.discountRial > 0 && (
                      <div className="flex justify-between text-emerald-400">
                        <span>
                          {dict.cart.discount} ({cart.coupon?.code})
                        </span>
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
                    <div className="flex justify-between text-base font-medium pt-3 border-t border-[var(--hasti-border)]">
                      <span>{dict.cart.total}</span>
                      <span className="text-[var(--hasti-gold)] tabular-nums">
                        {formatPrice(cart.totalRial)}
                      </span>
                    </div>
                    <p className="text-[10px] text-[var(--hasti-fg-muted)] text-end tabular-nums">
                      {formatIsoRial(cart.totalRial, locale)}
                    </p>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting || !selectedGateway || cart.hasStockIssue}
                    className="w-full btn-gold-luxury py-4 text-xs sm:text-sm font-medium uppercase tracking-[0.16em] cursor-pointer disabled:opacity-45"
                  >
                    {submitting ? dict.checkout.placingOrder : dict.checkout.placeOrder}
                  </button>

                  <p className="text-[11px] text-[var(--hasti-fg-muted)] flex items-start gap-2 leading-relaxed">
                    <ShieldCheck className="w-4 h-4 text-[var(--hasti-gold)] shrink-0 mt-0.5" />
                    <span>{dict.checkout.securityNote}</span>
                  </p>
                </div>
              )}
            </aside>
          </form>
        )}
      </div>
    </StorefrontShell>
  );
}
