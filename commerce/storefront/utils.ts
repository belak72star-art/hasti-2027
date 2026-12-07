import {
  computeDiscountPercent,
  formatIsoRial,
  formatLocalizedNumber,
  formatTomanFromRial,
  type AppLocale,
} from "@/lib/currency";
import { IRAN_PROVINCES, validateIranPhone, validateIranPostalCode } from "@/lib/iran-provinces";
import type { AddressRecord, GalleryImage, ProductDimensions } from "@/db";
import type { HydratedCartSummary } from "@/lib/totals";

export interface StorefrontAttributeTermMeta {
  slug: string;
  nameFa: string;
  nameEn: string;
  swatchHex: string | null;
}

export interface StorefrontAttributeMeta {
  slug: string;
  nameFa: string;
  nameEn: string;
  type: "color" | "select" | "text";
  terms: StorefrontAttributeTermMeta[];
}

export interface StorefrontVariation {
  id: number;
  sku: string;
  attributes: Record<string, string>;
  labelFa: string;
  labelEn: string;
  swatchHex: string | null;
  regularPriceRial: number;
  salePriceRial: number | null;
  stockQuantity: number;
  stockStatus: string;
  imageUrl: string | null;
  isActive?: boolean;
}

export interface StorefrontProductLike {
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
  weightGrams?: number | null;
  dimensionsCm?: ProductDimensions | null;
  materialFa?: string | null;
  materialEn?: string | null;
  liningFa?: string | null;
  liningEn?: string | null;
  hardwareFa?: string | null;
  hardwareEn?: string | null;
  originFa?: string | null;
  originEn?: string | null;
  gallery?: GalleryImage[];
  metadata?: Record<string, string>;
  ribbon?: {
    code: string;
    labelFa: string;
    labelEn: string;
    bgColor: string;
    textColor: string;
  } | null;
  variations?: StorefrontVariation[];
}

export interface VariantAxisOption {
  value: string;
  labelFa: string;
  labelEn: string;
  swatchHex: string | null;
  selected: boolean;
  /** True if a variation exists matching this option + other selected axes */
  exists: boolean;
  /** True if at least one matching variation is currently in stock / purchasable */
  buyable: boolean;
  /** True if ANY variation with this value (ignoring other axes) is in stock */
  hasAnyStock: boolean;
}

export interface VariantAxis {
  key: string;
  labelFa: string;
  labelEn: string;
  controlType: "color" | "select";
  selectedValue: string | null;
  options: VariantAxisOption[];
}

const FALLBACK_AXIS_LABELS: Record<string, { fa: string; en: string; type: "color" | "select" }> = {
  color: { fa: "رنگ چرم", en: "Leather Color", type: "color" },
  size: { fa: "سایز", en: "Size", type: "select" },
  hardware: { fa: "آبکاری یراق", en: "Hardware Finish", type: "select" },
  option: { fa: "تنوع", en: "Option", type: "select" },
};

function isVariationBuyable(v: StorefrontVariation, manageStock: boolean): boolean {
  if (v.isActive === false) return false;
  if (v.stockStatus === "outofstock") return false;
  if (manageStock && v.stockQuantity <= 0) return false;
  return true;
}

/**
 * Computes normalized per-axis variant controls.
 * Guarantee (per install.md):
 * - One control per attribute axis (e.g. Leather Color swatches + Size selector), never a flat list of variations.
 * - Unbuyable / unavailable options stay present with `buyable: false` so UI renders them DISABLED, NEVER hidden.
 */
export function variantAxes(
  product: StorefrontProductLike | null,
  selection: Record<string, string>,
  attributesMeta: StorefrontAttributeMeta[] = []
): VariantAxis[] {
  if (!product || !product.variations || product.variations.length === 0) return [];

  const vars = product.variations;
  const metaMap = new Map(attributesMeta.map((a) => [a.slug, a]));

  // Discover axes present on the product's variations
  const discoveredKeys: string[] = [];
  for (const v of vars) {
    const attrs = v.attributes ?? {};
    for (const k of Object.keys(attrs)) {
      if (!discoveredKeys.includes(k)) discoveredKeys.push(k);
    }
  }

  // Fallback synthetic single axis if admin created variations without key/value attributes
  if (discoveredKeys.length === 0) {
    const selectedVal = selection.option ?? null;
    return [
      {
        key: "option",
        labelFa: FALLBACK_AXIS_LABELS.option.fa,
        labelEn: FALLBACK_AXIS_LABELS.option.en,
        controlType: vars.some((v) => Boolean(v.swatchHex)) ? "color" : "select",
        selectedValue: selectedVal,
        options: vars.map((v) => {
          const buyable = isVariationBuyable(v, product.manageStock);
          return {
            value: String(v.id),
            labelFa: v.labelFa,
            labelEn: v.labelEn,
            swatchHex: v.swatchHex,
            selected: selectedVal === String(v.id),
            exists: true,
            buyable,
            hasAnyStock: buyable,
          };
        }),
      },
    ];
  }

  // Order axes predictably (color first, size second, hardware third, then alphabetical)
  const priority = ["color", "size", "hardware"];
  discoveredKeys.sort((a, b) => {
    const ia = priority.indexOf(a);
    const ib = priority.indexOf(b);
    if (ia >= 0 && ib >= 0) return ia - ib;
    if (ia >= 0) return -1;
    if (ib >= 0) return 1;
    return a.localeCompare(b);
  });

  return discoveredKeys.map((axisKey) => {
    const meta = metaMap.get(axisKey);
    const termMap = new Map((meta?.terms ?? []).map((t) => [t.slug, t]));

    // Collect every distinct option value observed on this product
    const valueOrder: string[] = [];
    for (const v of vars) {
      const val = v.attributes?.[axisKey];
      if (val && !valueOrder.includes(val)) valueOrder.push(val);
    }

    // Sort by attribute catalog order when available
    if (meta && meta.terms.length > 0) {
      const orderSlugs = meta.terms.map((t) => t.slug);
      valueOrder.sort((a, b) => {
        const ia = orderSlugs.indexOf(a);
        const ib = orderSlugs.indexOf(b);
        if (ia >= 0 && ib >= 0) return ia - ib;
        return 0;
      });
    }

    const otherSelectedEntries = Object.entries(selection).filter(
      ([k, v]) => k !== axisKey && Boolean(v)
    );

    const options: VariantAxisOption[] = valueOrder.map((val) => {
      const term = termMap.get(val);
      const anyWithVal = vars.filter((v) => v.attributes?.[axisKey] === val);
      const matchingOther = anyWithVal.filter((v) =>
        otherSelectedEntries.every(([ok, ov]) => v.attributes?.[ok] === ov)
      );

      const exists = matchingOther.length > 0;
      const buyable = matchingOther.some((v) => isVariationBuyable(v, product.manageStock));
      const hasAnyStock = anyWithVal.some((v) => isVariationBuyable(v, product.manageStock));
      const fallbackSwatch = axisKey === "color" ? anyWithVal[0]?.swatchHex ?? null : null;

      return {
        value: val,
        labelFa: term?.nameFa ?? val,
        labelEn: term?.nameEn ?? val,
        swatchHex: term?.swatchHex ?? fallbackSwatch,
        selected: selection[axisKey] === val,
        exists,
        buyable,
        hasAnyStock,
      };
    });

    const fallback = FALLBACK_AXIS_LABELS[axisKey];
    return {
      key: axisKey,
      labelFa: meta?.nameFa ?? fallback?.fa ?? axisKey,
      labelEn: meta?.nameEn ?? fallback?.en ?? axisKey,
      controlType: meta?.type === "color" || axisKey === "color" ? "color" : "select",
      selectedValue: selection[axisKey] ?? null,
      options,
    };
  });
}

export function resolveVariation(
  product: StorefrontProductLike | null,
  selection: Record<string, string>
): StorefrontVariation | null {
  if (!product || !product.variations || product.variations.length === 0) return null;
  const hasRealAttrs = product.variations.some((v) => Object.keys(v.attributes ?? {}).length > 0);
  if (!hasRealAttrs) {
    return product.variations.find((v) => String(v.id) === selection.option) ?? null;
  }

  const requiredKeys = new Set<string>();
  for (const v of product.variations) {
    for (const k of Object.keys(v.attributes ?? {})) requiredKeys.add(k);
  }
  for (const k of requiredKeys) {
    if (!selection[k]) return null;
  }

  return (
    product.variations.find((v) =>
      Array.from(requiredKeys).every((k) => v.attributes?.[k] === selection[k])
    ) ?? null
  );
}

export function initialAxisSelection(product: StorefrontProductLike | null): Record<string, string> {
  if (!product || product.productType !== "variable" || !product.variations?.length) return {};
  const firstBuyable =
    product.variations.find((v) => isVariationBuyable(v, product.manageStock)) ??
    product.variations[0];
  const attrs = firstBuyable.attributes ?? {};
  if (Object.keys(attrs).length === 0) {
    return { option: String(firstBuyable.id) };
  }
  return { ...attrs };
}

export interface ResolvedProductPrice {
  regularRial: number;
  saleRial: number | null;
  effectiveRial: number;
  isOnSale: boolean;
  discountPercent: number;
  rangeMinRial: number;
  rangeMaxRial: number;
  hasRange: boolean;
}

export function productPrice(
  product: StorefrontProductLike | null,
  variation?: StorefrontVariation | null
): ResolvedProductPrice {
  if (!product) {
    return {
      regularRial: 0,
      saleRial: null,
      effectiveRial: 0,
      isOnSale: false,
      discountPercent: 0,
      rangeMinRial: 0,
      rangeMaxRial: 0,
      hasRange: false,
    };
  }

  const reg = variation ? variation.regularPriceRial : product.regularPriceRial;
  const rawSale = variation ? variation.salePriceRial : product.salePriceRial;
  const isOnSale = rawSale !== null && rawSale > 0 && rawSale < reg;
  const effectiveRial = isOnSale ? rawSale! : reg;

  let rangeMinRial = effectiveRial;
  let rangeMaxRial = effectiveRial;
  if (!variation && product.variations && product.variations.length > 0) {
    const prices = product.variations.map((v) =>
      v.salePriceRial && v.salePriceRial > 0 && v.salePriceRial < v.regularPriceRial
        ? v.salePriceRial
        : v.regularPriceRial
    );
    rangeMinRial = Math.min(...prices);
    rangeMaxRial = Math.max(...prices);
  }

  return {
    regularRial: reg,
    saleRial: isOnSale ? rawSale! : null,
    effectiveRial,
    isOnSale,
    discountPercent: isOnSale ? computeDiscountPercent(reg, rawSale) : 0,
    rangeMinRial,
    rangeMaxRial,
    hasRange: rangeMaxRial > rangeMinRial,
  };
}

export function productImages(
  product: StorefrontProductLike | null,
  variation?: StorefrontVariation | null
): GalleryImage[] {
  if (!product) return [];
  const list: GalleryImage[] = [...(product.gallery ?? [])];
  if (variation?.imageUrl && !list.some((g) => g.url === variation.imageUrl)) {
    list.unshift({
      url: variation.imageUrl,
      altFa: `${product.nameFa} — ${variation.labelFa}`,
      altEn: `${product.nameEn} — ${variation.labelEn}`,
      isPrimary: true,
    });
  }
  if (list.length === 0) {
    list.push({
      url: "/images/bag-aurelia-black.jpg",
      altFa: product.nameFa,
      altEn: product.nameEn,
      isPrimary: true,
    });
  }
  return list;
}

export function imageIndex(images: GalleryImage[], targetUrl: string | null | undefined): number {
  if (!targetUrl) return 0;
  const idx = images.findIndex((i) => i.url === targetUrl);
  return idx >= 0 ? idx : 0;
}

export function productRibbons(product: StorefrontProductLike | null) {
  if (!product || !product.ribbon) return [];
  return [product.ribbon];
}

/**
 * Typed specification rows for rich UI branching (never a plain grey key/value table).
 */
export type ProductSpecRow =
  | {
      key: "dimensions";
      type: "dimensions";
      label: string;
      width: number;
      height: number;
      depth: number;
      strapDrop?: number;
      unit: "cm";
    }
  | {
      key: "material" | "lining";
      type: "material";
      label: string;
      value: string;
      tone: "exterior" | "interior";
    }
  | {
      key: "hardware";
      type: "hardware";
      label: string;
      value: string;
      finishHex: string;
    }
  | {
      key: "weight";
      type: "metric";
      label: string;
      numericValue: number;
      formattedValue: string;
      unitLabel: string;
    }
  | {
      key: "origin";
      type: "provenance";
      label: string;
      value: string;
    }
  | {
      key: "sku";
      type: "code";
      label: string;
      value: string;
    }
  | {
      key: string;
      type: "badge";
      label: string;
      value: string;
    };

export function productSpecs(
  product: StorefrontProductLike | null,
  locale: AppLocale,
  variation?: StorefrontVariation | null
): ProductSpecRow[] {
  if (!product) return [];
  const rows: ProductSpecRow[] = [];

  if (product.dimensionsCm) {
    rows.push({
      key: "dimensions",
      type: "dimensions",
      label: locale === "fa" ? "ابعاد معماری کیف" : "Architectural Dimensions",
      width: product.dimensionsCm.width,
      height: product.dimensionsCm.height,
      depth: product.dimensionsCm.depth,
      strapDrop: product.dimensionsCm.strapDrop,
      unit: "cm",
    });
  }

  const mat = locale === "fa" ? product.materialFa : product.materialEn;
  if (mat) {
    rows.push({
      key: "material",
      type: "material",
      label: locale === "fa" ? "چرم رویه" : "Exterior Leather",
      value: mat,
      tone: "exterior",
    });
  }

  const lining = locale === "fa" ? product.liningFa : product.liningEn;
  if (lining) {
    rows.push({
      key: "lining",
      type: "material",
      label: locale === "fa" ? "آستر داخلی" : "Interior Lining",
      value: lining,
      tone: "interior",
    });
  }

  const hw = locale === "fa" ? product.hardwareFa : product.hardwareEn;
  if (hw) {
    rows.push({
      key: "hardware",
      type: "hardware",
      label: locale === "fa" ? "یراق‌آلات فلزی" : "Metal Hardware",
      value: hw,
      finishHex: "#C6A15B",
    });
  }

  if (product.weightGrams && product.weightGrams > 0) {
    rows.push({
      key: "weight",
      type: "metric",
      label: locale === "fa" ? "وزن خالص" : "Net Weight",
      numericValue: product.weightGrams,
      formattedValue: formatLocalizedNumber(product.weightGrams, locale),
      unitLabel: locale === "fa" ? "گرم" : "grams",
    });
  }

  const origin = locale === "fa" ? product.originFa : product.originEn;
  if (origin) {
    rows.push({
      key: "origin",
      type: "provenance",
      label: locale === "fa" ? "اصالت ساخت" : "Atelier Provenance",
      value: origin,
    });
  }

  rows.push({
    key: "sku",
    type: "code",
    label: locale === "fa" ? "کد اصالت کالا (SKU)" : "Atelier SKU Code",
    value: variation?.sku || product.sku,
  });

  for (const [k, v] of Object.entries(product.metadata ?? {})) {
    if (!v) continue;
    rows.push({
      key: `meta:${k}`,
      type: "badge",
      label: k,
      value: v,
    });
  }

  return rows;
}

export function findSpec<T extends ProductSpecRow["key"]>(
  specs: ProductSpecRow[],
  key: T
): ProductSpecRow | undefined {
  return specs.find((s) => s.key === key);
}

export function attributesLabel(
  attributes: Record<string, string>,
  attributesMeta: StorefrontAttributeMeta[],
  locale: AppLocale
): string {
  const metaMap = new Map(attributesMeta.map((a) => [a.slug, a]));
  return Object.entries(attributes)
    .map(([k, v]) => {
      const term = metaMap.get(k)?.terms.find((t) => t.slug === v);
      return term ? (locale === "fa" ? term.nameFa : term.nameEn) : v;
    })
    .join(" / ");
}

export interface TotalsLine {
  key: "subtotal" | "discount" | "shipping" | "tax" | "total" | "iso_note";
  label: string;
  amountRial: number;
  formatted: string;
  tone?: "default" | "discount" | "gold" | "muted";
}

export function cartTotalsLines(cart: HydratedCartSummary, locale: AppLocale): TotalsLine[] {
  const lines: TotalsLine[] = [
    {
      key: "subtotal",
      label: locale === "fa" ? "جمع کل کالاها" : "Subtotal",
      amountRial: cart.subtotalRial,
      formatted: formatTomanFromRial(cart.subtotalRial, locale),
      tone: "default",
    },
  ];
  if (cart.discountRial > 0) {
    lines.push({
      key: "discount",
      label:
        locale === "fa"
          ? `تخفیف${cart.coupon?.code ? ` (${cart.coupon.code})` : ""}`
          : `Discount${cart.coupon?.code ? ` (${cart.coupon.code})` : ""}`,
      amountRial: -cart.discountRial,
      formatted: `− ${formatTomanFromRial(cart.discountRial, locale)}`,
      tone: "discount",
    });
  }
  lines.push({
    key: "shipping",
    label: locale === "fa" ? "هزینه ارسال" : "Shipping",
    amountRial: cart.shippingRial,
    formatted:
      cart.shippingRial === 0
        ? locale === "fa"
          ? "رایگان"
          : "Complimentary"
        : formatTomanFromRial(cart.shippingRial, locale),
    tone: "default",
  });
  lines.push({
    key: "tax",
    label: `${locale === "fa" ? cart.taxLabelFa : cart.taxLabelEn} (${formatLocalizedNumber(
      cart.taxRatePercent,
      locale
    )}٪)`,
    amountRial: cart.taxRial,
    formatted: formatTomanFromRial(cart.taxRial, locale),
    tone: "default",
  });
  lines.push({
    key: "total",
    label: locale === "fa" ? "مبلغ قابل پرداخت" : "Total",
    amountRial: cart.totalRial,
    formatted: formatTomanFromRial(cart.totalRial, locale),
    tone: "gold",
  });
  lines.push({
    key: "iso_note",
    label: "ISO 4217",
    amountRial: cart.totalRial,
    formatted: formatIsoRial(cart.totalRial, locale),
    tone: "muted",
  });
  return lines;
}

export function orderTotalsLines(
  order: {
    subtotalRial: number;
    discountRial: number;
    shippingRial: number;
    taxRial: number;
    totalRial: number;
    couponCode?: string | null;
  },
  locale: AppLocale
): TotalsLine[] {
  const lines: TotalsLine[] = [
    {
      key: "subtotal",
      label: locale === "fa" ? "جمع کل کالاها" : "Subtotal",
      amountRial: order.subtotalRial,
      formatted: formatTomanFromRial(order.subtotalRial, locale),
    },
  ];
  if (order.discountRial > 0) {
    lines.push({
      key: "discount",
      label:
        locale === "fa"
          ? `تخفیف${order.couponCode ? ` (${order.couponCode})` : ""}`
          : `Discount${order.couponCode ? ` (${order.couponCode})` : ""}`,
      amountRial: -order.discountRial,
      formatted: `− ${formatTomanFromRial(order.discountRial, locale)}`,
      tone: "discount",
    });
  }
  lines.push({
    key: "shipping",
    label: locale === "fa" ? "هزینه ارسال" : "Shipping",
    amountRial: order.shippingRial,
    formatted:
      order.shippingRial === 0
        ? locale === "fa"
          ? "رایگان"
          : "Complimentary"
        : formatTomanFromRial(order.shippingRial, locale),
  });
  lines.push({
    key: "tax",
    label: locale === "fa" ? "مالیات" : "Tax",
    amountRial: order.taxRial,
    formatted: formatTomanFromRial(order.taxRial, locale),
  });
  lines.push({
    key: "total",
    label: locale === "fa" ? "مبلغ نهایی" : "Total",
    amountRial: order.totalRial,
    formatted: formatTomanFromRial(order.totalRial, locale),
    tone: "gold",
  });
  return lines;
}

export function orderReceivedUrl(orderNumber: string, orderKey?: string): string {
  const sp = new URLSearchParams({ orderNumber });
  if (orderKey) sp.set("orderKey", orderKey);
  return `/order-received?${sp.toString()}`;
}

export const REQUIRED_BILLING_FIELDS: Array<keyof AddressRecord> = [
  "firstName",
  "lastName",
  "phone",
  "countryCode",
  "provinceCode",
  "city",
  "addressLine1",
  "postalCode",
];

export function missingBillingFields(address: Partial<AddressRecord>): Array<keyof AddressRecord> {
  return REQUIRED_BILLING_FIELDS.filter((field) => {
    const val = address[field];
    return typeof val !== "string" || val.trim().length === 0;
  });
}

export function shippingSlice(address: Partial<AddressRecord>) {
  return {
    countryCode: address.countryCode || "IR",
    provinceCode: address.provinceCode || "TEH",
    city: address.city || "",
    postalCode: address.postalCode || "",
  };
}

export function isShippingAddressComplete(address: Partial<AddressRecord>): boolean {
  if (missingBillingFields(address).length > 0) return false;
  if (!validateIranPhone(address.phone || "")) return false;
  if (!validateIranPostalCode(address.postalCode || "")) return false;
  return true;
}

export function addressFieldSpec(countryCode = "IR", locale: AppLocale = "fa") {
  return {
    countryCode,
    provinceLabel: locale === "fa" ? "استان" : "Province",
    postalCodeLabel: locale === "fa" ? "کد پستی ۱۰ رقمی" : "10-Digit Postal Code",
    postalCodePattern: "^[0-9۰-۹]{10}$",
    provinces: IRAN_PROVINCES,
  };
}

export function storefrontErrorCode(err: unknown): string {
  if (err && typeof err === "object" && "code" in err) {
    return String((err as { code?: unknown }).code ?? "UNKNOWN");
  }
  return "UNKNOWN";
}

export function storefrontErrorMessage(err: unknown, locale: AppLocale = "fa"): string {
  if (err instanceof Error && err.message) return err.message;
  if (typeof err === "string" && err) return err;
  return locale === "fa"
    ? "خطایی در ارتباط با سرور رخ داد. لطفاً دوباره تلاش کنید."
    : "Something went wrong. Please try again.";
}
