"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Plus, Save, Send, Trash2, ShieldAlert, CheckCircle2 } from "lucide-react";
import { MoneyInput, PageHeader } from "./AdminPrimitives";
import { IRAN_PROVINCES } from "@/lib/iran-provinces";
import {
  formatDateLocalized,
  formatTomanFromRial,
  rialToToman,
  type AppLocale,
} from "@/lib/currency";
import type { ShippingMethodConfig } from "@/db";

interface SettingRow {
  group: string;
  key: string;
  value: unknown;
}

interface GatewayRow {
  code: string;
  titleFa: string;
  titleEn: string;
  descriptionFa: string | null;
  descriptionEn: string | null;
  instructionsFa: string | null;
  instructionsEn: string | null;
  isEnabled: boolean;
  isSandbox: boolean;
  serverConfigured: boolean;
  missingEnvKeys: string[];
}

interface LocationRow {
  id: number;
  countryCode: string;
  provinceCode: string;
  provinceNameFa: string;
  provinceNameEn: string;
  taxRatePercent: number;
  taxLabelFa: string;
  taxLabelEn: string;
  isActive: boolean;
  priority: number;
  methods: ShippingMethodConfig[];
}

export function AdminSettingsSection({
  locale,
  notify,
}: {
  locale: AppLocale;
  notify: (msg: string, tone?: "gold" | "error" | "success") => void;
}) {
  const [subTab, setSubTab] = useState<"general" | "shipping" | "payments" | "inventory" | "emails">(
    "general"
  );
  const [settingsMap, setSettingsMap] = useState<Record<string, string | number | boolean>>({});
  const [gateways, setGateways] = useState<GatewayRow[]>([]);
  const [locations, setLocations] = useState<LocationRow[]>([]);
  const [loading, setLoading] = useState(true);

  // Add new shipping zone form
  const [newProv, setNewProv] = useState("ISF");
  const [newTaxRate, setNewTaxRate] = useState(0);
  const [newMethodTitleFa, setNewMethodTitleFa] = useState("پیک / ارسال ویژه استان");
  const [newMethodTitleEn, setNewMethodTitleEn] = useState("Regional Insured Courier");
  const [newMethodCostToman, setNewMethodCostToman] = useState<number | null>(250000);
  const [newMethodFreeToman, setNewMethodFreeToman] = useState<number | null>(null);
  const [newMethodDaysFa, setNewMethodDaysFa] = useState("۱ تا ۳ روز کاری");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/settings", { cache: "no-store" });
      if (res.ok) {
        const d = await res.json();
        const map: Record<string, string | number | boolean> = {};
        for (const r of (d.settings ?? []) as SettingRow[]) {
          map[r.key] = r.value as string | number | boolean;
        }
        setSettingsMap(map);
        setGateways(d.gateways ?? []);
        setLocations(d.locations ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const saveGroup = async (
    group: "general" | "inventory" | "emails",
    keys: string[]
  ) => {
    const entries: Record<string, unknown> = {};
    for (const k of keys) entries[k] = settingsMap[k];
    const res = await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "settings_group", group, entries }),
    });
    if (res.ok) notify(locale === "fa" ? "تنظیمات ذخیره شد." : "Settings saved.", "success");
    else notify("خطا در ذخیره تنظیمات", "error");
  };

  const toggleGateway = async (gw: GatewayRow, nextEnabled: boolean) => {
    const res = await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "payment_gateway",
        code: gw.code,
        isEnabled: nextEnabled,
        instructionsFa: gw.instructionsFa ?? "",
        instructionsEn: gw.instructionsEn ?? "",
      }),
    });
    const d = await res.json();
    if (!res.ok) {
      notify(d.error || "Unable to update gateway", "error");
      return;
    }
    notify(locale === "fa" ? "وضعیت درگاه به‌روزرسانی شد." : "Gateway updated.", "success");
    await load();
  };

  const addLocation = async (e: React.FormEvent) => {
    e.preventDefault();
    const prov = IRAN_PROVINCES.find((p) => p.code === newProv);
    const res = await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "shipping_location",
        countryCode: "IR",
        provinceCode: newProv,
        provinceNameFa: prov?.nameFa ?? newProv,
        provinceNameEn: prov?.nameEn ?? newProv,
        taxRatePercent: newTaxRate,
        taxLabelFa: "مالیات بر ارزش افزوده",
        taxLabelEn: "VAT",
        isActive: true,
        priority: 5,
        methods: [
          {
            id: `ir-${newProv.toLowerCase()}-${Date.now().toString().slice(-4)}`,
            titleFa: newMethodTitleFa,
            titleEn: newMethodTitleEn,
            costToman: newMethodCostToman ?? 0,
            freeOverToman: newMethodFreeToman,
            estimatedDaysFa: newMethodDaysFa,
            estimatedDaysEn: "1-3 business days",
            enabled: true,
          },
        ],
      }),
    });
    if (res.ok) {
      notify(locale === "fa" ? "منطقه ارسال ذخیره شد." : "Shipping zone created.", "success");
      await load();
    } else {
      notify("خطا (احتمالاً این استان قبلاً ثبت شده است)", "error");
    }
  };

  const updateLocationTax = async (loc: LocationRow, nextTax: number) => {
    const res = await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "shipping_location",
        id: loc.id,
        countryCode: loc.countryCode,
        provinceCode: loc.provinceCode,
        provinceNameFa: loc.provinceNameFa,
        provinceNameEn: loc.provinceNameEn,
        taxRatePercent: nextTax,
        taxLabelFa: loc.taxLabelFa,
        taxLabelEn: loc.taxLabelEn,
        isActive: loc.isActive,
        priority: loc.priority,
        methods: loc.methods.map((m) => ({
          id: m.id,
          titleFa: m.titleFa,
          titleEn: m.titleEn,
          costToman: rialToToman(m.costRial),
          freeOverToman: m.freeOverRial ? rialToToman(m.freeOverRial) : null,
          estimatedDaysFa: m.estimatedDaysFa,
          estimatedDaysEn: m.estimatedDaysEn,
          enabled: m.enabled,
        })),
      }),
    });
    if (res.ok) {
      notify(locale === "fa" ? "نرخ مالیات منطقه به‌روزرسانی شد." : "Tax rate updated.", "success");
      await load();
    }
  };

  const deleteLocation = async (id: number) => {
    await fetch(`/api/admin/settings?locationId=${id}`, { method: "DELETE" });
    await load();
  };

  if (loading) return <div className="h-64 bg-[var(--hasti-surface)] animate-pulse" />;

  return (
    <div className="space-y-6">
      <PageHeader
        title={locale === "fa" ? "تنظیمات فروشگاه" : "Store Settings"}
        subtitle={
          locale === "fa"
            ? "عمومی، موجودی، مناطق ارسال و مالیات ایران (IR)، درگاه‌های پرداخت و ایمیل"
            : "General, inventory, Iran (IR) shipping & tax zones, payment adapters, and email config"
        }
      />

      <div className="flex gap-2 overflow-x-auto pb-2 border-b border-[var(--hasti-border-subtle)] text-xs">
        {(
          [
            { id: "general", fa: "عمومی و ارز", en: "General & Currency" },
            { id: "shipping", fa: "ارسال و مالیات (IR)", en: "Shipping & Tax" },
            { id: "payments", fa: "درگاه‌های پرداخت", en: "Payment Gateways" },
            { id: "inventory", fa: "موجودی انبار", en: "Inventory" },
            { id: "emails", fa: "تنظیمات ایمیل", en: "Emails" },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSubTab(t.id)}
            className={`px-4 py-2 whitespace-nowrap border cursor-pointer transition ${
              subTab === t.id
                ? "border-[var(--hasti-gold)] bg-[var(--hasti-gold)]/15 text-[var(--hasti-gold)]"
                : "border-[var(--hasti-border-subtle)] text-[var(--hasti-fg-muted)]"
            }`}
          >
            {locale === "fa" ? t.fa : t.en}
          </button>
        ))}
      </div>

      {subTab === "general" && (
        <div className="p-6 bg-[var(--hasti-surface)] border border-[var(--hasti-border-subtle)] space-y-4 max-w-2xl text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {[
              { k: "store_name_fa", label: "نام فروشگاه (فارسی)" },
              { k: "store_name_en", label: "Store Name (EN)" },
              { k: "tagline_fa", label: "شعار فارسی" },
              { k: "tagline_en", label: "English Tagline" },
              { k: "support_email", label: "ایمیل پشتیبانی" },
              { k: "support_phone", label: "تلفن پشتیبانی" },
              { k: "atelier_address_fa", label: "نشانی آتلیه (فارسی)" },
              { k: "atelier_address_en", label: "Atelier Address (EN)" },
            ].map((f) => (
              <div key={f.k}>
                <label className="block text-[11px] text-[var(--hasti-fg-muted)] mb-1">{f.label}</label>
                <input
                  value={String(settingsMap[f.k] ?? "")}
                  onChange={(e) => setSettingsMap((p) => ({ ...p, [f.k]: e.target.value }))}
                  className="w-full bg-[var(--hasti-input-bg)] border border-[var(--hasti-border)] px-3 py-2"
                />
              </div>
            ))}
          </div>
          <div className="p-3.5 border border-[var(--hasti-gold)]/40 bg-[var(--hasti-gold)]/5 text-[11px] text-[var(--hasti-fg-muted)]">
            <strong className="text-[var(--hasti-gold)]">قرارداد ارزی تک‌مرزی:</strong> ذخیره و تسویه ISO 4217 روی{" "}
            <code className="text-[var(--hasti-fg)]">IRR</code> (ریال) قفل شده است. نمایش و ورودی مدیر روی{" "}
            <strong className="text-[var(--hasti-fg)]">تومان</strong> (دقیقاً ۱۰ ریال = ۱ تومان) انجام می‌شود.
          </div>
          <button
            type="button"
            onClick={() =>
              void saveGroup("general", [
                "store_name_fa",
                "store_name_en",
                "tagline_fa",
                "tagline_en",
                "support_email",
                "support_phone",
                "atelier_address_fa",
                "atelier_address_en",
              ])
            }
            className="btn-gold-luxury px-5 py-2.5 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{locale === "fa" ? "ذخیره تنظیمات عمومی" : "Save General"}</span>
          </button>
        </div>
      )}

      {subTab === "shipping" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {locations.map((loc) => (
              <div
                key={loc.id}
                className="p-5 bg-[var(--hasti-surface)] border border-[var(--hasti-border-subtle)] space-y-3 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <strong className="text-sm text-[var(--hasti-gold)]">
                      {loc.countryCode} — {locale === "fa" ? loc.provinceNameFa : loc.provinceNameEn}
                    </strong>
                    <span className="ms-2 text-[10px] font-mono text-[var(--hasti-fg-muted)]">
                      ({loc.provinceCode})
                    </span>
                  </div>
                  {loc.provinceCode !== "*" && (
                    <button
                      type="button"
                      onClick={() => void deleteLocation(loc.id)}
                      className="text-red-400 hover:underline p-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-[var(--hasti-fg-muted)]">
                    {locale === "fa" ? "نرخ مالیات (٪):" : "Tax Rate (%):"}
                  </span>
                  <input
                    type="number"
                    min={0}
                    max={50}
                    step={0.5}
                    defaultValue={loc.taxRatePercent}
                    onBlur={(e) => {
                      const v = Number(e.target.value);
                      if (Number.isFinite(v) && v !== loc.taxRatePercent) {
                        void updateLocationTax(loc, v);
                      }
                    }}
                    className="w-20 bg-[var(--hasti-input-bg)] border border-[var(--hasti-border)] px-2 py-1 tabular-nums"
                  />
                  <span className="text-[10px] text-[var(--hasti-fg-muted)]">
                    (پیش‌فرض ۰٪ — بدون مالیات فرضی)
                  </span>
                </div>

                <ul className="space-y-2 pt-2 border-t border-[var(--hasti-border-subtle)]">
                  {loc.methods.map((m) => (
                    <li key={m.id} className="flex items-center justify-between gap-2 text-[11px]">
                      <div>
                        <p className="text-[var(--hasti-fg)]">
                          {locale === "fa" ? m.titleFa : m.titleEn}
                        </p>
                        <p className="text-[10px] text-[var(--hasti-fg-muted)]">
                          {m.estimatedDaysFa}
                          {m.freeOverRial
                            ? ` • رایگان بالای ${formatTomanFromRial(m.freeOverRial, locale)}`
                            : " • بدون ارسال رایگان خودکار"}
                        </p>
                      </div>
                      <span className="tabular-nums text-[var(--hasti-gold)] whitespace-nowrap">
                        {formatTomanFromRial(m.costRial, locale)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <form
            onSubmit={addLocation}
            className="p-5 bg-[var(--hasti-surface)] border border-[var(--hasti-border)] space-y-4 text-xs"
          >
            <h3 className="text-[var(--hasti-gold)] font-medium">
              {locale === "fa" ? "افزودن قاعده ارسال/مالیات برای استان جدید (IR)" : "Add Iran Province Rule"}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-[11px] text-[var(--hasti-fg-muted)] mb-1">استان</label>
                <select
                  value={newProv}
                  onChange={(e) => setNewProv(e.target.value)}
                  className="w-full bg-[var(--hasti-input-bg)] border border-[var(--hasti-border)] px-3 py-2"
                >
                  {IRAN_PROVINCES.map((p) => (
                    <option key={p.code} value={p.code}>
                      {locale === "fa" ? p.nameFa : p.nameEn} ({p.code})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] text-[var(--hasti-fg-muted)] mb-1">
                  عنوان روش ارسال (فارسی)
                </label>
                <input
                  required
                  value={newMethodTitleFa}
                  onChange={(e) => setNewMethodTitleFa(e.target.value)}
                  className="w-full bg-[var(--hasti-input-bg)] border border-[var(--hasti-border)] px-3 py-2"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[var(--hasti-fg-muted)] mb-1">
                  Title (EN)
                </label>
                <input
                  required
                  dir="ltr"
                  value={newMethodTitleEn}
                  onChange={(e) => setNewMethodTitleEn(e.target.value)}
                  className="w-full bg-[var(--hasti-input-bg)] border border-[var(--hasti-border)] px-3 py-2"
                />
              </div>
              <MoneyInput
                label="هزینه ارسال"
                valueToman={newMethodCostToman}
                onChangeToman={setNewMethodCostToman}
                locale={locale}
                required
              />
              <MoneyInput
                label="ارسال رایگان بالای (اختیاری)"
                valueToman={newMethodFreeToman}
                onChangeToman={setNewMethodFreeToman}
                locale={locale}
                allowEmpty
              />
              <div>
                <label className="block text-[11px] text-[var(--hasti-fg-muted)] mb-1">
                  مالیات استان (٪) / زمان تحویل
                </label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    min={0}
                    max={50}
                    value={newTaxRate}
                    onChange={(e) => setNewTaxRate(Number(e.target.value) || 0)}
                    className="w-20 bg-[var(--hasti-input-bg)] border border-[var(--hasti-border)] px-2 py-2 tabular-nums"
                  />
                  <input
                    value={newMethodDaysFa}
                    onChange={(e) => setNewMethodDaysFa(e.target.value)}
                    className="flex-1 bg-[var(--hasti-input-bg)] border border-[var(--hasti-border)] px-2.5 py-2"
                  />
                </div>
              </div>
            </div>
            <button
              type="submit"
              className="btn-gold-luxury px-5 py-2.5 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{locale === "fa" ? "افزودن منطقه" : "Create Zone"}</span>
            </button>
          </form>
        </div>
      )}

      {subTab === "payments" && (
        <div className="space-y-4 max-w-3xl">
          {gateways.map((gw) => (
            <div
              key={gw.code}
              className="p-5 bg-[var(--hasti-surface)] border border-[var(--hasti-border-subtle)] space-y-3 text-xs"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <strong className="text-sm text-[var(--hasti-fg)]">
                      {locale === "fa" ? gw.titleFa : gw.titleEn}
                    </strong>
                    <span className="font-mono text-[10px] text-[var(--hasti-fg-muted)]">
                      ({gw.code})
                    </span>
                  </div>
                  <p className="text-[var(--hasti-fg-muted)]">
                    {locale === "fa" ? gw.descriptionFa : gw.descriptionEn}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => void toggleGateway(gw, !gw.isEnabled)}
                  className={`px-4 py-2 text-xs border whitespace-nowrap cursor-pointer ${
                    gw.isEnabled
                      ? "border-emerald-500/50 bg-emerald-950/60 text-emerald-300"
                      : "border-[var(--hasti-border)] text-[var(--hasti-fg-muted)]"
                  }`}
                >
                  {gw.isEnabled
                    ? locale === "fa"
                      ? "فعال"
                      : "Enabled"
                    : locale === "fa"
                      ? "غیرفعال"
                      : "Disabled"}
                </button>
              </div>

              {!gw.serverConfigured && gw.missingEnvKeys.length > 0 ? (
                <div className="p-3 bg-amber-950/40 border border-amber-500/35 text-amber-200 text-[11px] flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 shrink-0" />
                  <span>
                    {locale === "fa"
                      ? `برای فعال‌سازی واقعی، متغیر محیطی ${gw.missingEnvKeys.join(", ")} باید سمت سرور تنظیم شود.`
                      : `Requires server secret(s): ${gw.missingEnvKeys.join(", ")} before activation.`}
                  </span>
                </div>
              ) : (
                <div className="text-[11px] text-emerald-300 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{locale === "fa" ? "آداپتور سرور آماده است" : "Server adapter ready"}</span>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {subTab === "inventory" && (
        <div className="p-6 bg-[var(--hasti-surface)] border border-[var(--hasti-border-subtle)] space-y-4 max-w-lg text-xs">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(settingsMap.manage_stock_default)}
              onChange={(e) =>
                setSettingsMap((p) => ({ ...p, manage_stock_default: e.target.checked }))
              }
              className="accent-[#C6A15B]"
            />
            <span>{locale === "fa" ? "فعال‌سازی مدیریت موجودی به‌صورت پیش‌فرض" : "Manage stock by default"}</span>
          </label>
          <div>
            <label className="block text-[11px] text-[var(--hasti-fg-muted)] mb-1">
              {locale === "fa" ? "آستانه هشدار کمبود موجودی" : "Default Low Stock Threshold"}
            </label>
            <input
              type="number"
              value={Number(settingsMap.low_stock_threshold ?? 3)}
              onChange={(e) =>
                setSettingsMap((p) => ({ ...p, low_stock_threshold: Number(e.target.value) || 0 }))
              }
              className="w-32 bg-[var(--hasti-input-bg)] border border-[var(--hasti-border)] px-3 py-2 tabular-nums"
            />
          </div>
          <button
            type="button"
            onClick={() => void saveGroup("inventory", ["manage_stock_default", "low_stock_threshold"])}
            className="btn-gold-luxury px-5 py-2.5 text-xs font-medium cursor-pointer"
          >
            {locale === "fa" ? "ذخیره تنظیمات موجودی" : "Save Inventory"}
          </button>
        </div>
      )}

      {subTab === "emails" && (
        <div className="p-6 bg-[var(--hasti-surface)] border border-[var(--hasti-border-subtle)] space-y-4 max-w-lg text-xs">
          <div>
            <label className="block text-[11px] text-[var(--hasti-fg-muted)] mb-1">نام فرستنده</label>
            <input
              value={String(settingsMap.from_name ?? "")}
              onChange={(e) => setSettingsMap((p) => ({ ...p, from_name: e.target.value }))}
              className="w-full bg-[var(--hasti-input-bg)] border border-[var(--hasti-border)] px-3 py-2"
            />
          </div>
          <div>
            <label className="block text-[11px] text-[var(--hasti-fg-muted)] mb-1">ایمیل فرستنده</label>
            <input
              dir="ltr"
              value={String(settingsMap.from_address ?? "")}
              onChange={(e) => setSettingsMap((p) => ({ ...p, from_address: e.target.value }))}
              className="w-full bg-[var(--hasti-input-bg)] border border-[var(--hasti-border)] px-3 py-2"
            />
          </div>
          <p className="text-[11px] text-amber-300 bg-amber-950/35 border border-amber-500/30 p-3">
            {locale === "fa"
              ? "سرویس SMTP خارجی متصل نشده است؛ تمام ایمیل‌های تراکنشی به‌صورت شفاف در جدول commerce_email_logs (بخش سلامت سیستم) ثبت می‌شوند."
              : "No external SMTP credentials configured; transactional emails are safely logged in commerce_email_logs."}
          </p>
          <button
            type="button"
            onClick={() => void saveGroup("emails", ["from_name", "from_address"])}
            className="btn-gold-luxury px-5 py-2.5 text-xs font-medium cursor-pointer"
          >
            {locale === "fa" ? "ذخیره تنظیمات ایمیل" : "Save Email Settings"}
          </button>
        </div>
      )}
    </div>
  );
}

export function AdminWebhooksSection({
  locale,
  notify,
}: {
  locale: AppLocale;
  notify: (msg: string, tone?: "gold" | "error" | "success") => void;
}) {
  const [hooks, setHooks] = useState<
    Array<{ id: number; name: string; topic: string; deliveryUrl: string; secretHint: string; isActive: boolean }>
  >([]);
  const [deliveries, setDeliveries] = useState<
    Array<{ id: number; topic: string; responseStatus: number | null; success: boolean; signatureHeader: string; durationMs: number | null; responseBody: string | null; createdAt: string }>
  >([]);
  const [name, setName] = useState("");
  const [topic, setTopic] = useState("order.created");
  const [deliveryUrl, setDeliveryUrl] = useState("");
  const [revealedSecret, setRevealedSecret] = useState("");

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/webhooks", { cache: "no-store" });
    if (res.ok) {
      const d = await res.json();
      setHooks(d.webhooks ?? []);
      setDeliveries(d.deliveries ?? []);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const createHook = async (e: React.FormEvent) => {
    e.preventDefault();
    setRevealedSecret("");
    const res = await fetch("/api/admin/webhooks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, topic, deliveryUrl, isActive: true }),
    });
    const d = await res.json();
    if (!res.ok) {
      notify(d.error || "خطا", "error");
      return;
    }
    setName("");
    setDeliveryUrl("");
    setRevealedSecret(d.revealedSecretOnce || "");
    notify(locale === "fa" ? "وب‌هوک با امضای HMAC-SHA256 ایجاد شد." : "Webhook created.", "success");
    await load();
  };

  const testHook = async (id: number) => {
    const res = await fetch("/api/admin/webhooks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "test", id }),
    });
    const d = await res.json();
    notify(
      d.result?.success
        ? `ارسال موفق (HTTP ${d.result.status})`
        : `نتیجه ثبت شد (${d.result?.error || `HTTP ${d.result?.status}`})`,
      d.result?.success ? "success" : "gold"
    );
    await load();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={locale === "fa" ? "وب‌هوک‌ها و امضای HMAC" : "Webhooks (HMAC-SHA256)"}
        subtitle={
          locale === "fa"
            ? "ارسال رویدادها با هدر X-Hasti-Signature و محافظت خودکار ضد SSRF (مسدودسازی localhost و IPهای داخلی)"
            : "Signed with X-Hasti-Signature (HMAC-SHA256) and guarded against SSRF private targets"
        }
      />

      <form
        onSubmit={createHook}
        className="p-5 bg-[var(--hasti-surface)] border border-[var(--hasti-border)] grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs items-end"
      >
        <div>
          <label className="block text-[10px] text-[var(--hasti-fg-muted)] mb-1">نام</label>
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="ERP Sync"
            className="w-full bg-[var(--hasti-input-bg)] border border-[var(--hasti-border)] px-3 py-2"
          />
        </div>
        <div>
          <label className="block text-[10px] text-[var(--hasti-fg-muted)] mb-1">رویداد (Topic)</label>
          <select
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            className="w-full bg-[var(--hasti-input-bg)] border border-[var(--hasti-border)] px-3 py-2"
          >
            <option value="order.created">order.created</option>
            <option value="order.updated">order.updated</option>
            <option value="order.paid">order.paid</option>
            <option value="product.updated">product.updated</option>
            <option value="review.created">review.created</option>
          </select>
        </div>
        <div>
          <label className="block text-[10px] text-[var(--hasti-fg-muted)] mb-1">Delivery URL (HTTPS)</label>
          <input
            type="url"
            required
            dir="ltr"
            value={deliveryUrl}
            onChange={(e) => setDeliveryUrl(e.target.value)}
            placeholder="https://hooks.example.com/hasti"
            className="w-full bg-[var(--hasti-input-bg)] border border-[var(--hasti-border)] px-3 py-2"
          />
        </div>
        <button type="submit" className="btn-gold-luxury py-2 px-4 text-xs font-medium cursor-pointer">
          {locale === "fa" ? "ایجاد وب‌هوک" : "Create Webhook"}
        </button>
      </form>

      {revealedSecret && (
        <div className="p-4 bg-emerald-950/50 border border-emerald-500/40 text-xs space-y-1">
          <p className="text-emerald-300 font-medium">
            {locale === "fa"
              ? "کلید امضای HMAC (فقط یک‌بار نمایش داده می‌شود — آن را ذخیره کنید):"
              : "HMAC Signing Secret (shown once — save now):"}
          </p>
          <code className="block font-mono text-[#F5F1E9] break-all" dir="ltr">
            {revealedSecret}
          </code>
        </div>
      )}

      <div className="bg-[var(--hasti-surface)] border border-[var(--hasti-border-subtle)] overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-[var(--hasti-border-subtle)] text-[var(--hasti-fg-muted)]">
              <th className="p-3 text-start">نام</th>
              <th className="p-3 text-start">Topic</th>
              <th className="p-3 text-start">URL</th>
              <th className="p-3 text-start">Secret Hint</th>
              <th className="p-3 text-end">عملیات</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--hasti-border-subtle)]">
            {hooks.length === 0 ? (
              <tr>
                <td colSpan={5} className="p-6 text-center text-[var(--hasti-fg-muted)]">
                  {locale === "fa" ? "هنوز وب‌هوکی ثبت نشده است." : "No webhooks configured."}
                </td>
              </tr>
            ) : (
              hooks.map((h) => (
                <tr key={h.id}>
                  <td className="p-3">{h.name}</td>
                  <td className="p-3 font-mono text-[var(--hasti-gold)]">{h.topic}</td>
                  <td className="p-3 font-mono text-[11px] max-w-[240px] truncate" dir="ltr">{h.deliveryUrl}</td>
                  <td className="p-3 font-mono text-[11px]" dir="ltr">{h.secretHint}</td>
                  <td className="p-3 text-end space-x-2 space-x-reverse">
                    <button
                      type="button"
                      onClick={() => void testHook(h.id)}
                      className="px-2.5 py-1 border border-[var(--hasti-gold)]/50 text-[var(--hasti-gold)] inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Send className="w-3 h-3" />
                      <span>Test</span>
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await fetch(`/api/admin/webhooks?id=${h.id}`, { method: "DELETE" });
                        await load();
                      }}
                      className="px-2 py-1 text-red-400 hover:underline cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5 inline" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {deliveries.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-xs uppercase tracking-wider text-[var(--hasti-gold)]">
            {locale === "fa" ? "آخرین گزارش‌های ارسال (WebhookDelivery)" : "Recent Deliveries"}
          </h3>
          <div className="bg-[var(--hasti-surface)] border border-[var(--hasti-border-subtle)] divide-y divide-[var(--hasti-border-subtle)] text-[11px]">
            {deliveries.map((d) => (
              <div key={d.id} className="p-3 flex flex-wrap items-center justify-between gap-2">
                <span className={d.success ? "text-emerald-300" : "text-red-300"}>
                  {d.topic} • HTTP {d.responseStatus ?? 0} ({d.durationMs ?? 0}ms)
                </span>
                <span className="font-mono text-[10px] text-[var(--hasti-fg-muted)] truncate max-w-xs" dir="ltr">
                  {d.signatureHeader.slice(0, 28)}...
                </span>
                <span className="text-[var(--hasti-fg-muted)]">
                  {formatDateLocalized(d.createdAt, locale)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
