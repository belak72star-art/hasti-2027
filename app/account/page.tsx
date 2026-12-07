"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogOut, MapPin, Package, Trash2, User } from "lucide-react";
import { StorefrontShell } from "@/components/StorefrontShell";
import { useStorefront } from "@/components/StorefrontProvider";
import { StatusBadge } from "@/components/StatusBadge";
import { IRAN_PROVINCES } from "@/lib/iran-provinces";
import { formatDateLocalized } from "@/lib/currency";
import type { AddressRecord } from "@/db";

interface MyOrder {
  id: number;
  orderNumber: string;
  orderKey: string;
  status: string;
  paymentStatus: string;
  totalRial: number;
  trackingCode: string | null;
  isSampleData: boolean;
  createdAt: string;
}

export default function AccountPage() {
  const router = useRouter();
  const { locale, dict, formatPrice, user, authLoading, refreshAuth, logout, showToast } = useStorefront();

  const [tab, setTab] = useState<"profile" | "orders" | "addresses">("profile");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [addresses, setAddresses] = useState<AddressRecord[]>([]);
  const [orders, setOrders] = useState<MyOrder[]>([]);
  const [saving, setSaving] = useState(false);

  // New Address Form
  const [newLabel, setNewLabel] = useState("");
  const [newProvince, setNewProvince] = useState("TEH");
  const [newCity, setNewCity] = useState("تهران");
  const [newAddr1, setNewAddr1] = useState("");
  const [newPostal, setNewPostal] = useState("");

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace("/auth");
    }
  }, [authLoading, user, router]);

  useEffect(() => {
    if (!user) return;
    setFullName(user.fullName);
    setPhone(user.phone || "");

    fetch("/api/auth/me", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setAddresses(d.customer?.savedAddresses ?? []))
      .catch(() => null);

    fetch("/api/storefront/orders/mine", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setOrders(d.orders ?? []))
      .catch(() => null);
  }, [user]);

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/auth/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName, phone, preferredLocale: locale }),
      });
      if (res.ok) {
        await refreshAuth();
        showToast(dict.common.successSaved, "success");
      }
    } finally {
      setSaving(false);
    }
  };

  const addAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const prov = IRAN_PROVINCES.find((p) => p.code === newProvince) ?? IRAN_PROVINCES[0];
    const parts = fullName.split(" ");
    const next: AddressRecord[] = [
      ...addresses,
      {
        id: `addr-${Date.now()}`,
        label: newLabel || prov.nameFa,
        firstName: parts[0] || user.fullName,
        lastName: parts.slice(1).join(" ") || "-",
        phone: phone || "09120000000",
        countryCode: "IR",
        provinceCode: prov.code,
        provinceName: prov.nameFa,
        city: newCity,
        addressLine1: newAddr1,
        postalCode: newPostal,
      },
    ];
    const res = await fetch("/api/auth/me", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ savedAddresses: next }),
    });
    if (res.ok) {
      setAddresses(next);
      setNewLabel("");
      setNewAddr1("");
      setNewPostal("");
      showToast(dict.common.successSaved, "success");
    }
  };

  const removeAddress = async (id: string) => {
    const next = addresses.filter((a) => a.id !== id);
    const res = await fetch("/api/auth/me", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ savedAddresses: next }),
    });
    if (res.ok) setAddresses(next);
  };

  if (authLoading || !user) {
    return (
      <StorefrontShell>
        <div className="min-h-[60vh] flex items-center justify-center text-xs text-[var(--hasti-fg-muted)]">
          {dict.admin.loading}
        </div>
      </StorefrontShell>
    );
  }

  return (
    <StorefrontShell>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 md:py-16">
        <div className="border-b border-[var(--hasti-border)] pb-6 mb-10 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-[11px] uppercase tracking-[0.24em] text-[var(--hasti-gold)] mb-1">
              {user.email}
            </p>
            <h1 className="text-2xl sm:text-3xl font-light text-[var(--hasti-fg)]">
              {dict.account.title} — {user.fullName}
            </h1>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={async () => {
                await logout();
                router.push("/");
              }}
              className="px-4 py-2 text-xs border border-[var(--hasti-border)] text-[var(--hasti-fg-muted)] hover:text-red-400 hover:border-red-400/50 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>{dict.nav.logout}</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
          <aside className="md:col-span-3 space-y-1">
            {(
              [
                { id: "profile", label: dict.account.overview, icon: User },
                { id: "orders", label: dict.account.orders, icon: Package },
                { id: "addresses", label: dict.account.addresses, icon: MapPin },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`w-full flex items-center gap-2.5 px-4 py-3 text-xs border transition cursor-pointer ${
                    tab === item.id
                      ? "bg-[var(--hasti-gold)]/15 border-[var(--hasti-gold)] text-[var(--hasti-gold)]"
                      : "border-transparent text-[var(--hasti-fg-muted)] hover:bg-[var(--hasti-surface)]"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </aside>

          <div className="md:col-span-9">
            {tab === "profile" && (
              <form
                onSubmit={saveProfile}
                className="p-6 bg-[var(--hasti-surface)] border border-[var(--hasti-border-subtle)] space-y-4 max-w-lg"
              >
                <h2 className="text-sm font-medium text-[var(--hasti-gold)]">
                  {dict.account.overview}
                </h2>
                <div>
                  <label className="block text-[11px] text-[var(--hasti-fg-muted)] mb-1">
                    {dict.auth.email}
                  </label>
                  <input
                    type="email"
                    readOnly
                    dir="ltr"
                    value={user.email}
                    className="w-full bg-[var(--hasti-surface-elevated)] border border-[var(--hasti-border-subtle)] px-3.5 py-2.5 text-xs text-[var(--hasti-fg-muted)]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[var(--hasti-fg-muted)] mb-1">
                    {dict.auth.fullName}
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full bg-[var(--hasti-input-bg)] border border-[var(--hasti-border)] px-3.5 py-2.5 text-xs text-[var(--hasti-fg)]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[var(--hasti-fg-muted)] mb-1">
                    {dict.auth.phone}
                  </label>
                  <input
                    type="tel"
                    dir="ltr"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full bg-[var(--hasti-input-bg)] border border-[var(--hasti-border)] px-3.5 py-2.5 text-xs text-[var(--hasti-fg)]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={saving}
                  className="btn-gold-luxury px-6 py-2.5 text-xs font-medium cursor-pointer"
                >
                  {dict.account.saveProfile}
                </button>
              </form>
            )}

            {tab === "orders" && (
              <div className="space-y-4">
                {orders.length === 0 ? (
                  <p className="p-10 text-center bg-[var(--hasti-surface)] border border-[var(--hasti-border-subtle)] text-xs text-[var(--hasti-fg-muted)]">
                    {dict.account.noOrders}
                  </p>
                ) : (
                  orders.map((o) => (
                    <div
                      key={o.id}
                      className="p-5 bg-[var(--hasti-surface)] border border-[var(--hasti-border-subtle)] flex flex-wrap items-center justify-between gap-4 text-xs"
                    >
                      <div className="space-y-1">
                        <p className="text-sm font-medium text-[var(--hasti-gold)] tabular-nums" dir="ltr">
                          {o.orderNumber}
                        </p>
                        <p className="text-[var(--hasti-fg-muted)]">
                          {formatDateLocalized(o.createdAt, locale)}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <StatusBadge status={o.status} locale={locale} kind="order" />
                        <StatusBadge status={o.paymentStatus} locale={locale} kind="payment" />
                      </div>
                      <div className="flex items-center gap-4">
                        <span className="font-medium tabular-nums">
                          {formatPrice(o.totalRial)}
                        </span>
                        <Link
                          href={`/order-received?orderNumber=${encodeURIComponent(
                            o.orderNumber
                          )}&orderKey=${encodeURIComponent(o.orderKey)}`}
                          className="px-3 py-1.5 border border-[var(--hasti-gold)]/50 text-[var(--hasti-gold)] hover:bg-[var(--hasti-gold)] hover:text-[#080808] transition"
                        >
                          {locale === "fa" ? "مشاهده رسید" : "View Receipt"}
                        </Link>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {tab === "addresses" && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {addresses.length === 0 ? (
                    <p className="sm:col-span-2 p-8 text-center bg-[var(--hasti-surface)] border border-[var(--hasti-border-subtle)] text-xs text-[var(--hasti-fg-muted)]">
                      {dict.account.noAddresses}
                    </p>
                  ) : (
                    addresses.map((a) => (
                      <div
                        key={a.id}
                        className="p-5 bg-[var(--hasti-surface)] border border-[var(--hasti-border-subtle)] text-xs space-y-1.5"
                      >
                        <div className="flex items-center justify-between">
                          <strong className="text-[var(--hasti-gold)]">{a.label || a.city}</strong>
                          {a.id && (
                            <button
                              type="button"
                              onClick={() => void removeAddress(a.id!)}
                              className="text-[var(--hasti-fg-muted)] hover:text-red-400 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                        <p className="text-[var(--hasti-fg)]">
                          {a.provinceName}، {a.city} — {a.addressLine1}
                        </p>
                        <p className="text-[var(--hasti-fg-muted)] tabular-nums">
                          {dict.checkout.postalCode}: {a.postalCode}
                        </p>
                      </div>
                    ))
                  )}
                </div>

                <form
                  onSubmit={addAddress}
                  className="p-6 bg-[var(--hasti-surface)] border border-[var(--hasti-border)] space-y-4"
                >
                  <h3 className="text-xs font-medium text-[var(--hasti-gold)]">
                    {dict.account.addAddress}
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <input
                      type="text"
                      value={newLabel}
                      onChange={(e) => setNewLabel(e.target.value)}
                      placeholder={locale === "fa" ? "عنوان (منزل / محل کار)" : "Label (Home / Office)"}
                      className="bg-[var(--hasti-input-bg)] border border-[var(--hasti-border)] px-3 py-2 text-xs text-[var(--hasti-fg)]"
                    />
                    <select
                      value={newProvince}
                      onChange={(e) => {
                        setNewProvince(e.target.value);
                        const p = IRAN_PROVINCES.find((x) => x.code === e.target.value);
                        if (p) setNewCity(p.nameFa);
                      }}
                      className="bg-[var(--hasti-input-bg)] border border-[var(--hasti-border)] px-3 py-2 text-xs text-[var(--hasti-fg)]"
                    >
                      {IRAN_PROVINCES.map((p) => (
                        <option key={p.code} value={p.code}>
                          {locale === "fa" ? p.nameFa : p.nameEn}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      required
                      value={newCity}
                      onChange={(e) => setNewCity(e.target.value)}
                      placeholder={dict.checkout.city}
                      className="bg-[var(--hasti-input-bg)] border border-[var(--hasti-border)] px-3 py-2 text-xs text-[var(--hasti-fg)]"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <input
                      type="text"
                      required
                      value={newAddr1}
                      onChange={(e) => setNewAddr1(e.target.value)}
                      placeholder={dict.checkout.address1}
                      className="sm:col-span-2 bg-[var(--hasti-input-bg)] border border-[var(--hasti-border)] px-3 py-2 text-xs text-[var(--hasti-fg)]"
                    />
                    <input
                      type="text"
                      required
                      minLength={10}
                      dir="ltr"
                      value={newPostal}
                      onChange={(e) => setNewPostal(e.target.value)}
                      placeholder={dict.checkout.postalCode}
                      className="bg-[var(--hasti-input-bg)] border border-[var(--hasti-border)] px-3 py-2 text-xs text-[var(--hasti-fg)]"
                    />
                  </div>
                  <button
                    type="submit"
                    className="btn-gold-luxury px-6 py-2.5 text-xs font-medium cursor-pointer"
                  >
                    {dict.account.addAddress}
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      </div>
    </StorefrontShell>
  );
}
