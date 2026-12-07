"use client";

import React, { useState } from "react";
import { ArrowRight, Plus, Save, Star, Trash2 } from "lucide-react";
import { rialToToman, type AppLocale } from "@/lib/currency";
import { MediaUploader, MetaDataEditor, MoneyInput, PageHeader } from "./AdminPrimitives";
import type { GalleryImage } from "@/db";

export interface AdminCategoryOption {
  id: number;
  slug: string;
  nameFa: string;
  nameEn: string;
}

export interface AdminVariationDraft {
  sku: string;
  labelFa: string;
  labelEn: string;
  swatchHex: string;
  regularPriceToman: number;
  salePriceToman: number | null;
  stockQuantity: number;
  imageUrl: string;
  isActive: boolean;
}

export interface AdminProductRecord {
  id: number;
  slug: string;
  sku: string;
  nameFa: string;
  nameEn: string;
  shortDescriptionFa: string | null;
  shortDescriptionEn: string | null;
  descriptionFa: string | null;
  descriptionEn: string | null;
  status: string;
  productType: string;
  regularPriceRial: number;
  salePriceRial: number | null;
  stockStatus: string;
  manageStock: boolean;
  stockQuantity: number;
  lowStockThreshold: number;
  weightGrams: number | null;
  dimensionsCm: { width: number; height: number; depth: number; strapDrop?: number } | null;
  materialFa: string | null;
  materialEn: string | null;
  liningFa: string | null;
  liningEn: string | null;
  hardwareFa: string | null;
  hardwareEn: string | null;
  originFa: string | null;
  originEn: string | null;
  categoryId: number | null;
  ribbonCode: string | null;
  isFeatured: boolean;
  isNew: boolean;
  isSampleData: boolean;
  gallery: GalleryImage[];
  metadata: Record<string, string>;
  variations?: Array<{
    id: number;
    sku: string;
    labelFa: string;
    labelEn: string;
    swatchHex: string | null;
    regularPriceRial: number;
    salePriceRial: number | null;
    stockQuantity: number;
    imageUrl: string | null;
    isActive: boolean;
  }>;
}

export function AdminProductEditor({
  initial,
  categories,
  locale,
  onSaved,
  onCancel,
  notify,
}: {
  initial: AdminProductRecord | null;
  categories: AdminCategoryOption[];
  locale: AppLocale;
  onSaved: () => void;
  onCancel: () => void;
  notify: (msg: string, tone?: "gold" | "error" | "success") => void;
}) {
  const isEdit = Boolean(initial);
  const [saving, setSaving] = useState(false);

  const [nameFa, setNameFa] = useState(initial?.nameFa ?? "");
  const [nameEn, setNameEn] = useState(initial?.nameEn ?? "");
  const [slug, setSlug] = useState(initial?.slug ?? "");
  const [sku, setSku] = useState(initial?.sku ?? "");
  const [shortDescFa, setShortDescFa] = useState(initial?.shortDescriptionFa ?? "");
  const [shortDescEn, setShortDescEn] = useState(initial?.shortDescriptionEn ?? "");
  const [descFa, setDescFa] = useState(initial?.descriptionFa ?? "");
  const [descEn, setDescEn] = useState(initial?.descriptionEn ?? "");

  // PublishBox state
  const [status, setStatus] = useState<"published" | "draft" | "archived">(
    (initial?.status as "published" | "draft" | "archived") ?? "published"
  );
  const [isFeatured, setIsFeatured] = useState(initial?.isFeatured ?? false);
  const [isNew, setIsNew] = useState(initial?.isNew ?? true);
  const [ribbonCode, setRibbonCode] = useState(initial?.ribbonCode ?? "");

  // TaxonomyPanel state
  const [categoryId, setCategoryId] = useState<number | null>(initial?.categoryId ?? categories[0]?.id ?? null);

  // ProductDataPanel state (SINGLE conversion Rial -> Toman for display/input!)
  const [dataTab, setDataTab] = useState<"pricing" | "inventory" | "specs" | "variations" | "meta">(
    "pricing"
  );
  const [productType, setProductType] = useState<"simple" | "variable">(
    (initial?.productType as "simple" | "variable") ?? "simple"
  );
  const [regularPriceToman, setRegularPriceToman] = useState<number | null>(
    initial ? rialToToman(initial.regularPriceRial) : 15000000
  );
  const [salePriceToman, setSalePriceToman] = useState<number | null>(
    initial?.salePriceRial ? rialToToman(initial.salePriceRial) : null
  );
  const [manageStock, setManageStock] = useState(initial?.manageStock ?? true);
  const [stockQuantity, setStockQuantity] = useState(initial?.stockQuantity ?? 5);
  const [lowStockThreshold, setLowStockThreshold] = useState(initial?.lowStockThreshold ?? 3);
  const [stockStatus, setStockStatus] = useState<"instock" | "outofstock" | "backorder">(
    (initial?.stockStatus as "instock" | "outofstock" | "backorder") ?? "instock"
  );

  // Specs
  const [weightGrams, setWeightGrams] = useState(initial?.weightGrams ?? 650);
  const [dimW, setDimW] = useState(initial?.dimensionsCm?.width ?? 26);
  const [dimH, setDimH] = useState(initial?.dimensionsCm?.height ?? 20);
  const [dimD, setDimD] = useState(initial?.dimensionsCm?.depth ?? 10);
  const [materialFa, setMaterialFa] = useState(initial?.materialFa ?? "چرم گوساله تمام‌دانه");
  const [materialEn, setMaterialEn] = useState(initial?.materialEn ?? "Full-grain calfskin");
  const [liningFa, setLiningFa] = useState(initial?.liningFa ?? "جیر طبیعی");
  const [liningEn, setLiningEn] = useState(initial?.liningEn ?? "Natural suede");
  const [hardwareFa, setHardwareFa] = useState(initial?.hardwareFa ?? "برنج طلایی شامپاینی");
  const [hardwareEn, setHardwareEn] = useState(initial?.hardwareEn ?? "Brushed champagne brass");
  const [originFa, setOriginFa] = useState(initial?.originFa ?? "آتلیه کیف هستی — تهران");
  const [originEn, setOriginEn] = useState(initial?.originEn ?? "Hasti Atelier, Tehran");

  // Gallery & Metadata
  const [gallery, setGallery] = useState<GalleryImage[]>(
    initial?.gallery && initial.gallery.length > 0
      ? initial.gallery
      : [
          { url: "", altFa: "", altEn: "", isPrimary: true },
          { url: "", altFa: "", altEn: "", isPrimary: false },
          { url: "", altFa: "", altEn: "", isPrimary: false },
        ]
  );
  const [metadata, setMetadata] = useState<Record<string, string>>(initial?.metadata ?? {});

  // Variations (AttributesSection)
  const [variations, setVariations] = useState<AdminVariationDraft[]>(
    (initial?.variations ?? []).map((v) => ({
      sku: v.sku,
      labelFa: v.labelFa,
      labelEn: v.labelEn,
      swatchHex: v.swatchHex || "#121212",
      regularPriceToman: rialToToman(v.regularPriceRial),
      salePriceToman: v.salePriceRial ? rialToToman(v.salePriceRial) : null,
      stockQuantity: v.stockQuantity,
      imageUrl: v.imageUrl || "",
      isActive: v.isActive,
    }))
  );

  const addGalleryUrl = (url: string) => {
    setGallery((prev) => {
      // Fill the first empty mandatory slot if available
      const emptyIdx = prev.findIndex((g) => !g.url.trim());
      if (emptyIdx >= 0) {
        return prev.map((g, i) =>
          i === emptyIdx
            ? { url, altFa: nameFa, altEn: nameEn, isPrimary: emptyIdx === 0 || g.isPrimary }
            : g
        );
      }
      return [...prev, { url, altFa: nameFa, altEn: nameEn, isPrimary: prev.length === 0 }];
    });
  };

  const setSlotUrl = (idx: number, url: string) => {
    setGallery((prev) => {
      const next = [...prev];
      while (next.length <= idx) {
        next.push({ url: "", altFa: nameFa, altEn: nameEn, isPrimary: false });
      }
      next[idx] = {
        ...next[idx],
        url,
        altFa: next[idx].altFa || nameFa,
        altEn: next[idx].altEn || nameEn,
        isPrimary: idx === 0 ? next.every((x, i) => i === 0 || !x.isPrimary) : next[idx].isPrimary,
      };
      return next;
    });
  };

  const setPrimaryImg = (idx: number) => {
    setGallery((prev) => prev.map((g, i) => ({ ...g, isPrimary: i === idx })));
  };

  const validGallery = gallery.filter((g) => g.url.trim().length > 0);
  const displaySlotCount = Math.max(3, gallery.length);

  const addVariation = () => {
    setProductType("variable");
    setVariations((prev) => [
      ...prev,
      {
        sku: `${sku || "HB-VAR"}-${prev.length + 1}`,
        labelFa: "مشکی مات / متوسط",
        labelEn: "Matte Black / Medium",
        swatchHex: "#121212",
        regularPriceToman: regularPriceToman ?? 15000000,
        salePriceToman: null,
        stockQuantity: 3,
        imageUrl: gallery[0]?.url || "/images/bag-aurelia-black.jpg",
        isActive: true,
      },
    ]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedGallery = gallery
      .filter((g) => g.url.trim().length > 0)
      .map((g, idx) => ({
        url: g.url.trim(),
        altFa: g.altFa || nameFa,
        altEn: g.altEn || nameEn,
        isPrimary: g.isPrimary || idx === 0,
      }));
    if (cleanedGallery.length < 3) {
      notify(
        locale === "fa"
          ? `هر محصول باید حداقل ۳ تصویر داشته باشد (فعلاً ${cleanedGallery.length} تصویر انتخاب شده است).`
          : `Each product requires at least 3 images (currently ${cleanedGallery.length}).`,
        "error"
      );
      return;
    }
    setSaving(true);
    try {
      const payload = {
        slug: slug.trim().toLowerCase(),
        sku: sku.trim(),
        nameFa,
        nameEn,
        shortDescriptionFa: shortDescFa,
        shortDescriptionEn: shortDescEn,
        descriptionFa: descFa,
        descriptionEn: descEn,
        status,
        productType,
        regularPriceToman: regularPriceToman ?? 0,
        salePriceToman,
        stockStatus,
        manageStock,
        stockQuantity,
        lowStockThreshold,
        weightGrams,
        dimensionsCm: { width: dimW, height: dimH, depth: dimD },
        materialFa,
        materialEn,
        liningFa,
        liningEn,
        hardwareFa,
        hardwareEn,
        originFa,
        originEn,
        categoryId,
        ribbonCode: ribbonCode || null,
        isFeatured,
        isNew,
        isSampleData: false,
        gallery: cleanedGallery,
        metadata,
        variations: productType === "variable" ? variations : [],
      };

      const url = isEdit ? `/api/admin/products/${initial!.id}` : "/api/admin/products";
      const res = await fetch(url, {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error || "خطا در ذخیره محصول", "error");
        return;
      }
      notify(locale === "fa" ? "محصول با موفقیت ذخیره شد." : "Product saved successfully.", "success");
      onSaved();
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <PageHeader
        title={
          isEdit
            ? locale === "fa"
              ? `ویرایش محصول: ${initial!.nameFa}`
              : `Edit Product: ${initial!.nameEn}`
            : locale === "fa"
              ? "ایجاد محصول جدید"
              : "Create New Product"
        }
        subtitle={
          locale === "fa"
            ? "تمامی قیمت‌ها به تومان وارد شده و دقیقاً یک‌بار در مرز سرور به ریال (IRR) تبدیل می‌شوند."
            : "Enter prices in Toman; converted once to canonical IRR (Rial) at the server boundary."
        }
        action={
          <>
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-2 text-xs border border-[var(--hasti-border)] text-[var(--hasti-fg-muted)] hover:text-[var(--hasti-fg)] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowRight className="w-3.5 h-3.5" />
              <span>{locale === "fa" ? "بازگشت" : "Back"}</span>
            </button>
            <button
              type="submit"
              disabled={saving}
              className="btn-gold-luxury px-5 py-2 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{saving ? "..." : locale === "fa" ? "ذخیره محصول" : "Save Product"}</span>
            </button>
          </>
        }
      />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Main Column */}
        <div className="xl:col-span-8 space-y-6">
          {/* Bilingual Titles & Descriptions */}
          <div className="p-5 bg-[var(--hasti-surface)] border border-[var(--hasti-border-subtle)] space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] text-[var(--hasti-fg-muted)] mb-1">
                  {locale === "fa" ? "نام محصول (فارسی) *" : "Product Name (Persian) *"}
                </label>
                <input
                  type="text"
                  required
                  value={nameFa}
                  onChange={(e) => setNameFa(e.target.value)}
                  className="w-full bg-[var(--hasti-input-bg)] border border-[var(--hasti-border)] px-3 py-2 text-xs text-[var(--hasti-fg)]"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[var(--hasti-fg-muted)] mb-1">
                  {locale === "fa" ? "نام محصول (انگلیسی) *" : "Product Name (English) *"}
                </label>
                <input
                  type="text"
                  required
                  dir="ltr"
                  value={nameEn}
                  onChange={(e) => {
                    setNameEn(e.target.value);
                    if (!isEdit && !slug) {
                      setSlug(
                        e.target.value
                          .toLowerCase()
                          .replace(/[^a-z0-9]+/g, "-")
                          .replace(/^-|-$/g, "")
                      );
                    }
                  }}
                  className="w-full bg-[var(--hasti-input-bg)] border border-[var(--hasti-border)] px-3 py-2 text-xs text-[var(--hasti-fg)]"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[var(--hasti-fg-muted)] mb-1">
                  Slug (URL — a-z, 0-9, -) *
                </label>
                <input
                  type="text"
                  required
                  dir="ltr"
                  pattern="[a-z0-9-]+"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value.toLowerCase())}
                  className="w-full bg-[var(--hasti-input-bg)] border border-[var(--hasti-border)] px-3 py-2 text-xs font-mono text-[var(--hasti-fg)]"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[var(--hasti-fg-muted)] mb-1">
                  SKU (کد کالا) *
                </label>
                <input
                  type="text"
                  required
                  dir="ltr"
                  value={sku}
                  onChange={(e) => setSku(e.target.value)}
                  className="w-full bg-[var(--hasti-input-bg)] border border-[var(--hasti-border)] px-3 py-2 text-xs font-mono text-[var(--hasti-fg)]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] text-[var(--hasti-fg-muted)] mb-1">
                  {locale === "fa" ? "توضیح کوتاه (فارسی)" : "Short Description (FA)"}
                </label>
                <textarea
                  rows={2}
                  value={shortDescFa}
                  onChange={(e) => setShortDescFa(e.target.value)}
                  className="w-full bg-[var(--hasti-input-bg)] border border-[var(--hasti-border)] px-3 py-2 text-xs text-[var(--hasti-fg)]"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[var(--hasti-fg-muted)] mb-1">
                  {locale === "fa" ? "توضیح کوتاه (انگلیسی)" : "Short Description (EN)"}
                </label>
                <textarea
                  rows={2}
                  dir="ltr"
                  value={shortDescEn}
                  onChange={(e) => setShortDescEn(e.target.value)}
                  className="w-full bg-[var(--hasti-input-bg)] border border-[var(--hasti-border)] px-3 py-2 text-xs text-[var(--hasti-fg)]"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[var(--hasti-fg-muted)] mb-1">
                  {locale === "fa" ? "توضیحات کامل (فارسی)" : "Full Description (FA)"}
                </label>
                <textarea
                  rows={4}
                  value={descFa}
                  onChange={(e) => setDescFa(e.target.value)}
                  className="w-full bg-[var(--hasti-input-bg)] border border-[var(--hasti-border)] px-3 py-2 text-xs text-[var(--hasti-fg)]"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[var(--hasti-fg-muted)] mb-1">
                  {locale === "fa" ? "توضیحات کامل (انگلیسی)" : "Full Description (EN)"}
                </label>
                <textarea
                  rows={4}
                  dir="ltr"
                  value={descEn}
                  onChange={(e) => setDescEn(e.target.value)}
                  className="w-full bg-[var(--hasti-input-bg)] border border-[var(--hasti-border)] px-3 py-2 text-xs text-[var(--hasti-fg)]"
                />
              </div>
            </div>
          </div>

          {/* ProductDataPanel (Tabbed) */}
          <div className="bg-[var(--hasti-surface)] border border-[var(--hasti-border-subtle)]">
            <div className="flex items-center justify-between flex-wrap gap-3 px-5 py-3 border-b border-[var(--hasti-border-subtle)]">
              <div className="flex gap-4 overflow-x-auto text-xs">
                {(
                  [
                    { id: "pricing", label: locale === "fa" ? "قیمت‌گذاری" : "Pricing" },
                    { id: "inventory", label: locale === "fa" ? "موجودی انبار" : "Inventory" },
                    { id: "specs", label: locale === "fa" ? "مشخصات چرم و ابعاد" : "Specs" },
                    { id: "variations", label: locale === "fa" ? `تنوع‌ها (${variations.length})` : `Variations (${variations.length})` },
                    { id: "meta", label: locale === "fa" ? "متادیتا" : "MetaData" },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setDataTab(t.id)}
                    className={`py-1.5 whitespace-nowrap border-b-2 cursor-pointer ${
                      dataTab === t.id
                        ? "border-[var(--hasti-gold)] text-[var(--hasti-gold)]"
                        : "border-transparent text-[var(--hasti-fg-muted)]"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
              <select
                value={productType}
                onChange={(e) => setProductType(e.target.value as "simple" | "variable")}
                className="bg-[var(--hasti-input-bg)] border border-[var(--hasti-border)] px-2.5 py-1 text-[11px] text-[var(--hasti-fg)]"
              >
                <option value="simple">{locale === "fa" ? "محصول ساده" : "Simple Product"}</option>
                <option value="variable">{locale === "fa" ? "محصول متغیر" : "Variable Product"}</option>
              </select>
            </div>

            <div className="p-5">
              {dataTab === "pricing" && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <MoneyInput
                    label={locale === "fa" ? "قیمت عادی" : "Regular Price"}
                    valueToman={regularPriceToman}
                    onChangeToman={setRegularPriceToman}
                    locale={locale}
                    required
                  />
                  <MoneyInput
                    label={locale === "fa" ? "قیمت فروش ویژه (اختیاری)" : "Sale Price (Optional)"}
                    valueToman={salePriceToman}
                    onChangeToman={setSalePriceToman}
                    locale={locale}
                    allowEmpty
                    placeholder="—"
                  />
                </div>
              )}

              {dataTab === "inventory" && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                  <label className="sm:col-span-3 flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={manageStock}
                      onChange={(e) => setManageStock(e.target.checked)}
                      className="accent-[#C6A15B]"
                    />
                    <span>{locale === "fa" ? "مدیریت خودکار موجودی انبار" : "Manage stock automatically"}</span>
                  </label>
                  <div>
                    <label className="block text-[11px] text-[var(--hasti-fg-muted)] mb-1">
                      {locale === "fa" ? "تعداد موجودی" : "Stock Qty"}
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={stockQuantity}
                      onChange={(e) => setStockQuantity(Number(e.target.value) || 0)}
                      className="w-full bg-[var(--hasti-input-bg)] border border-[var(--hasti-border)] px-3 py-2 text-xs tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[var(--hasti-fg-muted)] mb-1">
                      {locale === "fa" ? "آستانه هشدار کمبود" : "Low Stock Alert"}
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={lowStockThreshold}
                      onChange={(e) => setLowStockThreshold(Number(e.target.value) || 0)}
                      className="w-full bg-[var(--hasti-input-bg)] border border-[var(--hasti-border)] px-3 py-2 text-xs tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[var(--hasti-fg-muted)] mb-1">
                      {locale === "fa" ? "وضعیت موجودی" : "Stock Status"}
                    </label>
                    <select
                      value={stockStatus}
                      onChange={(e) =>
                        setStockStatus(e.target.value as "instock" | "outofstock" | "backorder")
                      }
                      className="w-full bg-[var(--hasti-input-bg)] border border-[var(--hasti-border)] px-3 py-2 text-xs"
                    >
                      <option value="instock">{locale === "fa" ? "موجود" : "In Stock"}</option>
                      <option value="outofstock">{locale === "fa" ? "ناموجود" : "Out of Stock"}</option>
                      <option value="backorder">{locale === "fa" ? "پیش‌فروش" : "Backorder"}</option>
                    </select>
                  </div>
                </div>
              )}

              {dataTab === "specs" && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div className="sm:col-span-2 grid grid-cols-4 gap-3">
                    <div>
                      <label className="block text-[10px] text-[var(--hasti-fg-muted)] mb-1">
                        {locale === "fa" ? "عرض (cm)" : "Width"}
                      </label>
                      <input type="number" value={dimW} onChange={(e) => setDimW(Number(e.target.value) || 0)} className="w-full bg-[var(--hasti-input-bg)] border border-[var(--hasti-border)] px-2.5 py-2 tabular-nums" />
                    </div>
                    <div>
                      <label className="block text-[10px] text-[var(--hasti-fg-muted)] mb-1">
                        {locale === "fa" ? "ارتفاع (cm)" : "Height"}
                      </label>
                      <input type="number" value={dimH} onChange={(e) => setDimH(Number(e.target.value) || 0)} className="w-full bg-[var(--hasti-input-bg)] border border-[var(--hasti-border)] px-2.5 py-2 tabular-nums" />
                    </div>
                    <div>
                      <label className="block text-[10px] text-[var(--hasti-fg-muted)] mb-1">
                        {locale === "fa" ? "عمق (cm)" : "Depth"}
                      </label>
                      <input type="number" value={dimD} onChange={(e) => setDimD(Number(e.target.value) || 0)} className="w-full bg-[var(--hasti-input-bg)] border border-[var(--hasti-border)] px-2.5 py-2 tabular-nums" />
                    </div>
                    <div>
                      <label className="block text-[10px] text-[var(--hasti-fg-muted)] mb-1">
                        {locale === "fa" ? "وزن (گرم)" : "Weight (g)"}
                      </label>
                      <input type="number" value={weightGrams} onChange={(e) => setWeightGrams(Number(e.target.value) || 0)} className="w-full bg-[var(--hasti-input-bg)] border border-[var(--hasti-border)] px-2.5 py-2 tabular-nums" />
                    </div>
                  </div>
                  <input value={materialFa} onChange={(e) => setMaterialFa(e.target.value)} placeholder="جنس رویه (فارسی)" className="bg-[var(--hasti-input-bg)] border border-[var(--hasti-border)] px-3 py-2" />
                  <input dir="ltr" value={materialEn} onChange={(e) => setMaterialEn(e.target.value)} placeholder="Exterior Leather (EN)" className="bg-[var(--hasti-input-bg)] border border-[var(--hasti-border)] px-3 py-2" />
                  <input value={liningFa} onChange={(e) => setLiningFa(e.target.value)} placeholder="آستر داخلی (فارسی)" className="bg-[var(--hasti-input-bg)] border border-[var(--hasti-border)] px-3 py-2" />
                  <input dir="ltr" value={liningEn} onChange={(e) => setLiningEn(e.target.value)} placeholder="Interior Lining (EN)" className="bg-[var(--hasti-input-bg)] border border-[var(--hasti-border)] px-3 py-2" />
                  <input value={hardwareFa} onChange={(e) => setHardwareFa(e.target.value)} placeholder="یراق‌آلات (فارسی)" className="bg-[var(--hasti-input-bg)] border border-[var(--hasti-border)] px-3 py-2" />
                  <input dir="ltr" value={hardwareEn} onChange={(e) => setHardwareEn(e.target.value)} placeholder="Hardware (EN)" className="bg-[var(--hasti-input-bg)] border border-[var(--hasti-border)] px-3 py-2" />
                  <input value={originFa} onChange={(e) => setOriginFa(e.target.value)} placeholder="محل ساخت (فارسی)" className="bg-[var(--hasti-input-bg)] border border-[var(--hasti-border)] px-3 py-2" />
                  <input dir="ltr" value={originEn} onChange={(e) => setOriginEn(e.target.value)} placeholder="Origin (EN)" className="bg-[var(--hasti-input-bg)] border border-[var(--hasti-border)] px-3 py-2" />
                </div>
              )}

              {dataTab === "variations" && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <p className="text-xs text-[var(--hasti-fg-muted)]">
                      {locale === "fa"
                        ? "برای تعریف رنگ‌ها یا سایزهای مختلف با قیمت و موجودی مجزا:"
                        : "Define color/size variations with individual SKU, stock, and Toman price:"}
                    </p>
                    <button
                      type="button"
                      onClick={addVariation}
                      className="px-3 py-1.5 text-xs border border-[var(--hasti-gold)] text-[var(--hasti-gold)] inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{locale === "fa" ? "افزودن تنوع" : "Add Variation"}</span>
                    </button>
                  </div>

                  {variations.map((v, idx) => (
                    <div
                      key={idx}
                      className="p-4 border border-[var(--hasti-border)] bg-[var(--hasti-input-bg)] grid grid-cols-1 sm:grid-cols-6 gap-3 text-xs items-end"
                    >
                      <div className="sm:col-span-2">
                        <label className="text-[10px] text-[var(--hasti-fg-muted)]">SKU</label>
                        <input
                          dir="ltr"
                          value={v.sku}
                          onChange={(e) =>
                            setVariations((prev) =>
                              prev.map((x, i) => (i === idx ? { ...x, sku: e.target.value } : x))
                            )
                          }
                          className="w-full bg-[var(--hasti-surface)] border border-[var(--hasti-border-subtle)] px-2.5 py-1.5"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="text-[10px] text-[var(--hasti-fg-muted)]">عنوان فارسی</label>
                        <input
                          value={v.labelFa}
                          onChange={(e) =>
                            setVariations((prev) =>
                              prev.map((x, i) => (i === idx ? { ...x, labelFa: e.target.value } : x))
                            )
                          }
                          className="w-full bg-[var(--hasti-surface)] border border-[var(--hasti-border-subtle)] px-2.5 py-1.5"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="text-[10px] text-[var(--hasti-fg-muted)]">Label EN</label>
                        <input
                          dir="ltr"
                          value={v.labelEn}
                          onChange={(e) =>
                            setVariations((prev) =>
                              prev.map((x, i) => (i === idx ? { ...x, labelEn: e.target.value } : x))
                            )
                          }
                          className="w-full bg-[var(--hasti-surface)] border border-[var(--hasti-border-subtle)] px-2.5 py-1.5"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-[var(--hasti-fg-muted)]">رنگ</label>
                        <input
                          type="color"
                          value={v.swatchHex}
                          onChange={(e) =>
                            setVariations((prev) =>
                              prev.map((x, i) => (i === idx ? { ...x, swatchHex: e.target.value } : x))
                            )
                          }
                          className="w-full h-8 bg-transparent border border-[var(--hasti-border-subtle)] cursor-pointer"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="text-[10px] text-[var(--hasti-fg-muted)]">قیمت (تومان)</label>
                        <input
                          type="number"
                          dir="ltr"
                          value={v.regularPriceToman}
                          onChange={(e) =>
                            setVariations((prev) =>
                              prev.map((x, i) =>
                                i === idx ? { ...x, regularPriceToman: Number(e.target.value) || 0 } : x
                              )
                            )
                          }
                          className="w-full bg-[var(--hasti-surface)] border border-[var(--hasti-border-subtle)] px-2.5 py-1.5 tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-[var(--hasti-fg-muted)]">موجودی</label>
                        <input
                          type="number"
                          min={0}
                          value={v.stockQuantity}
                          onChange={(e) =>
                            setVariations((prev) =>
                              prev.map((x, i) =>
                                i === idx ? { ...x, stockQuantity: Number(e.target.value) || 0 } : x
                              )
                            )
                          }
                          className="w-full bg-[var(--hasti-surface)] border border-[var(--hasti-border-subtle)] px-2.5 py-1.5 tabular-nums"
                        />
                      </div>
                      <div className="sm:col-span-2 flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setVariations((prev) => prev.filter((_, i) => i !== idx))}
                          className="px-3 py-1.5 border border-red-500/40 text-red-400 hover:bg-red-950/50 inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>{locale === "fa" ? "حذف" : "Remove"}</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {dataTab === "meta" && (
                <MetaDataEditor value={metadata} onChange={setMetadata} locale={locale} />
              )}
            </div>
          </div>

          {/* Gallery Manager — Minimum 3 Images Enforced with Dedicated Slots */}
          <div className="p-5 hasti-panel-gold space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-xs uppercase tracking-wider text-[var(--hasti-gold)] font-medium">
                  {locale === "fa"
                    ? "گالری تصاویر محصول (حداقل ۳ تصویر الزامی)"
                    : "Product Image Gallery (Minimum 3 Images Required)"}
                </h3>
                <p className="text-[11px] text-[var(--hasti-fg-muted)] mt-0.5">
                  {locale === "fa"
                    ? "تصویر ۱: اصلی کارت محصول • تصویر ۲: زاویه دوم (هاور) • تصویر ۳: جزئیات و دوخت (+ امکان افزودن تصاویر بیشتر)"
                    : "Image 1: Primary card • Image 2: Hover/second angle • Image 3: Craft details (+ unlimited extra)"}
                </p>
              </div>
              <span
                className={`px-2.5 py-1 text-[11px] border tabular-nums ${
                  validGallery.length >= 3
                    ? "border-emerald-500/40 bg-emerald-950/50 text-emerald-300"
                    : "border-amber-500/40 bg-amber-950/50 text-amber-300"
                }`}
              >
                {validGallery.length} / 3+ {locale === "fa" ? "تصویر" : "images"}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {Array.from({ length: displaySlotCount }).map((_, idx) => {
                const slot = gallery[idx] ?? { url: "", altFa: "", altEn: "", isPrimary: idx === 0 };
                const slotTitle =
                  idx === 0
                    ? locale === "fa"
                      ? "تصویر ۱ (اصلی) *"
                      : "Image 1 (Primary) *"
                    : idx === 1
                      ? locale === "fa"
                        ? "تصویر ۲ (هاور / زاویه دوم) *"
                        : "Image 2 (Hover / Angle) *"
                      : idx === 2
                        ? locale === "fa"
                          ? "تصویر ۳ (جزئیات) *"
                          : "Image 3 (Detail) *"
                        : `${locale === "fa" ? "تصویر" : "Image"} ${idx + 1}`;
                return (
                  <div
                    key={idx}
                    className={`p-3 border bg-[var(--hasti-input-bg)] space-y-2.5 ${
                      slot.isPrimary && slot.url
                        ? "border-[var(--hasti-gold)]"
                        : "border-[var(--hasti-border-subtle)]"
                    }`}
                  >
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-[var(--hasti-fg)] font-medium">{slotTitle}</span>
                      <div className="flex items-center gap-1">
                        {slot.url && (
                          <button
                            type="button"
                            onClick={() => setPrimaryImg(idx)}
                            className={`p-1 cursor-pointer ${
                              slot.isPrimary
                                ? "text-[var(--hasti-gold)]"
                                : "text-[var(--hasti-fg-muted)] hover:text-[var(--hasti-gold)]"
                            }`}
                            title={locale === "fa" ? "تنظیم به‌عنوان تصویر اصلی" : "Set Primary"}
                          >
                            <Star className={`w-3.5 h-3.5 ${slot.isPrimary ? "fill-current" : ""}`} />
                          </button>
                        )}
                        {(idx >= 3 || slot.url) && (
                          <button
                            type="button"
                            onClick={() => {
                              if (idx >= 3) {
                                setGallery((prev) => prev.filter((_, i) => i !== idx));
                              } else {
                                setSlotUrl(idx, "");
                              }
                            }}
                            className="p-1 text-red-400 hover:bg-red-950/40 cursor-pointer"
                            title={locale === "fa" ? "پاک کردن" : "Clear"}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="aspect-[4/5] w-full bg-[#141414] border border-[var(--hasti-border-subtle)] overflow-hidden flex items-center justify-center">
                      {slot.url ? (
                        <img src={slot.url} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <span className="text-[10px] text-[var(--hasti-fg-muted)] text-center px-2">
                          {locale === "fa" ? "تصویر انتخاب نشده" : "Empty slot"}
                        </span>
                      )}
                    </div>

                    <input
                      type="text"
                      dir="ltr"
                      value={slot.url}
                      onChange={(e) => setSlotUrl(idx, e.target.value)}
                      placeholder="/images/... or https://..."
                      className="hasti-field font-mono text-[10px] py-1.5"
                    />

                    <MediaUploader
                      compact
                      locale={locale}
                      selectedUrls={slot.url ? [slot.url] : []}
                      onSelectUrl={(url) => setSlotUrl(idx, url)}
                    />
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--hasti-border-subtle)]">
              <button
                type="button"
                onClick={() =>
                  setGallery((prev) => [
                    ...prev,
                    { url: "", altFa: nameFa, altEn: nameEn, isPrimary: false },
                  ])
                }
                className="px-3.5 py-2 text-xs hasti-btn-outline inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{locale === "fa" ? "افزودن جایگاه تصویر بیشتر" : "Add Extra Image Slot"}</span>
              </button>

              <MediaUploader
                locale={locale}
                selectedUrls={validGallery.map((g) => g.url)}
                onSelectUrl={addGalleryUrl}
              />
            </div>
          </div>
        </div>

        {/* Side Column: PublishBox & TaxonomyPanel */}
        <div className="xl:col-span-4 space-y-6">
          <div className="p-5 bg-[var(--hasti-surface)] border border-[var(--hasti-border)] space-y-4 text-xs">
            <h3 className="uppercase tracking-wider text-[var(--hasti-gold)] font-medium">
              {locale === "fa" ? "انتشار (PublishBox)" : "Publish"}
            </h3>
            <div>
              <label className="block text-[11px] text-[var(--hasti-fg-muted)] mb-1">
                {locale === "fa" ? "وضعیت انتشار" : "Status"}
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as "published" | "draft" | "archived")}
                className="w-full bg-[var(--hasti-input-bg)] border border-[var(--hasti-border)] px-3 py-2 text-xs"
              >
                <option value="published">{locale === "fa" ? "منتشرشده" : "Published"}</option>
                <option value="draft">{locale === "fa" ? "پیش‌نویس" : "Draft"}</option>
                <option value="archived">{locale === "fa" ? "بایگانی" : "Archived"}</option>
              </select>
            </div>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
                className="accent-[#C6A15B]"
              />
              <span>{locale === "fa" ? "محصول ویژه (نمایش در صفحه اصلی)" : "Featured Product"}</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isNew}
                onChange={(e) => setIsNew(e.target.checked)}
                className="accent-[#C6A15B]"
              />
              <span>{locale === "fa" ? "محصول جدید (New Arrival)" : "New Arrival"}</span>
            </label>
          </div>

          <div className="p-5 bg-[var(--hasti-surface)] border border-[var(--hasti-border-subtle)] space-y-4 text-xs">
            <h3 className="uppercase tracking-wider text-[var(--hasti-gold)] font-medium">
              {locale === "fa" ? "دسته‌بندی و برچسب (Taxonomy)" : "Taxonomy & Ribbon"}
            </h3>
            <div>
              <label className="block text-[11px] text-[var(--hasti-fg-muted)] mb-1">
                {locale === "fa" ? "دسته‌بندی" : "Category"}
              </label>
              <select
                value={categoryId ?? ""}
                onChange={(e) => setCategoryId(e.target.value ? Number(e.target.value) : null)}
                className="w-full bg-[var(--hasti-input-bg)] border border-[var(--hasti-border)] px-3 py-2 text-xs"
              >
                <option value="">—</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {locale === "fa" ? c.nameFa : c.nameEn}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] text-[var(--hasti-fg-muted)] mb-1">
                {locale === "fa" ? "روبان / نشان روی کارت" : "Product Ribbon"}
              </label>
              <select
                value={ribbonCode}
                onChange={(e) => setRibbonCode(e.target.value)}
                className="w-full bg-[var(--hasti-input-bg)] border border-[var(--hasti-border)] px-3 py-2 text-xs"
              >
                <option value="">{locale === "fa" ? "بدون نشان" : "None"}</option>
                <option value="NEW">NEW — جدید</option>
                <option value="SIGNATURE">SIGNATURE — شاخص</option>
                <option value="LIMITED">LIMITED — محدود</option>
                <option value="SALE">SALE — تخفیف ویژه</option>
              </select>
            </div>
          </div>
        </div>
      </div>
    </form>
  );
}
