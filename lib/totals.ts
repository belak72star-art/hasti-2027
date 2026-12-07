import { and, asc, eq, inArray } from "drizzle-orm";
import {
  db,
  products,
  productVariations,
  coupons,
  shippingTaxLocations,
  type CartItemRecord,
  type OrderLineItemSnapshot,
  type ShippingMethodConfig,
} from "@/db";
import { roundRialToWholeToman } from "./currency";

export interface HydratedCartLine extends OrderLineItemSnapshot {
  availableStock: number;
  stockStatus: string;
  manageStock: boolean;
  isAvailable: boolean;
  maxAllowedQuantity: number;
}

export interface ComputedShippingMethod {
  id: string;
  titleFa: string;
  titleEn: string;
  baseCostRial: number;
  effectiveCostRial: number;
  freeOverRial: number | null;
  isFreeQualified: boolean;
  estimatedDaysFa: string;
  estimatedDaysEn: string;
}

export interface CouponValidationResult {
  valid: boolean;
  code: string | null;
  discountRial: number;
  discountType?: string;
  amount?: number;
  messageFa?: string;
  messageEn?: string;
}

export interface HydratedCartSummary {
  items: HydratedCartLine[];
  itemCount: number;
  currency: "IRR";
  subtotalRial: number;
  discountRial: number;
  shippingRial: number;
  taxRatePercent: number;
  taxLabelFa: string;
  taxLabelEn: string;
  taxRial: number;
  totalRial: number;
  coupon: CouponValidationResult | null;
  availableShippingMethods: ComputedShippingMethod[];
  selectedShippingMethod: ComputedShippingMethod | null;
  shippingProvince: string;
  shippingLocationLabelFa: string;
  shippingLocationLabelEn: string;
  hasStockIssue: boolean;
}

/**
 * Resolves the best-matching active ShippingTaxLocation for country + province from DB.
 * Strictly follows configured records; never fabricates free shipping or tax rates.
 */
export async function resolveShippingTaxLocation(
  countryCode = "IR",
  provinceCode = "TEH"
) {
  const normalizedCountry = countryCode.toUpperCase();
  const normalizedProvince = (provinceCode || "*").toUpperCase();

  const rows = await db
    .select()
    .from(shippingTaxLocations)
    .where(
      and(
        eq(shippingTaxLocations.countryCode, normalizedCountry),
        eq(shippingTaxLocations.isActive, true)
      )
    )
    .orderBy(asc(shippingTaxLocations.priority));

  const exact = rows.find((r) => r.provinceCode.toUpperCase() === normalizedProvince);
  if (exact) return exact;
  const wildcard = rows.find((r) => r.provinceCode === "*");
  return wildcard ?? rows[0] ?? null;
}

export async function validateCouponForSubtotal(
  rawCode: string | null | undefined,
  subtotalRial: number
): Promise<CouponValidationResult> {
  const code = rawCode?.trim().toUpperCase();
  if (!code) {
    return { valid: false, code: null, discountRial: 0 };
  }

  const found = await db
    .select()
    .from(coupons)
    .where(eq(coupons.code, code))
    .limit(1);

  const coupon = found[0];
  if (!coupon || !coupon.isActive) {
    return {
      valid: false,
      code,
      discountRial: 0,
      messageFa: "کد تخفیف معتبر نیست یا غیرفعال شده است.",
      messageEn: "This coupon code is invalid or inactive.",
    };
  }

  if (coupon.expiresAt && new Date(coupon.expiresAt).getTime() < Date.now()) {
    return {
      valid: false,
      code,
      discountRial: 0,
      messageFa: "مهلت استفاده از این کد تخفیف به پایان رسیده است.",
      messageEn: "This coupon code has expired.",
    };
  }

  if (coupon.usageLimit !== null && coupon.usageCount >= coupon.usageLimit) {
    return {
      valid: false,
      code,
      discountRial: 0,
      messageFa: "ظرفیت استفاده از این کد تخفیف تکمیل شده است.",
      messageEn: "This coupon has reached its usage limit.",
    };
  }

  if (subtotalRial < coupon.minOrderRial) {
    return {
      valid: false,
      code,
      discountRial: 0,
      messageFa: "مبلغ سفارش به حداقل مجاز برای این کد تخفیف نرسیده است.",
      messageEn: "Order subtotal does not meet the minimum required for this coupon.",
    };
  }

  let discountRial = 0;
  if (coupon.discountType === "percent") {
    const pct = Math.max(0, Math.min(100, coupon.amount));
    discountRial = roundRialToWholeToman((subtotalRial * pct) / 100);
    if (coupon.maxDiscountRial && coupon.maxDiscountRial > 0) {
      discountRial = Math.min(discountRial, coupon.maxDiscountRial);
    }
  } else {
    discountRial = roundRialToWholeToman(Math.max(0, coupon.amount));
  }

  discountRial = Math.min(discountRial, subtotalRial);

  return {
    valid: true,
    code: coupon.code,
    discountRial,
    discountType: coupon.discountType,
    amount: coupon.amount,
    messageFa: "کد تخفیف با موفقیت اعمال شد.",
    messageEn: "Coupon applied successfully.",
  };
}

export async function hydrateAndCalculateCart(params: {
  rawItems: CartItemRecord[];
  couponCode?: string | null;
  shippingProvince?: string | null;
  shippingMethodId?: string | null;
  countryCode?: string;
}): Promise<HydratedCartSummary> {
  const rawItems = params.rawItems ?? [];
  const productIds = [...new Set(rawItems.map((i) => i.productId))];
  const variationIds = [
    ...new Set(rawItems.map((i) => i.variationId).filter((id): id is number => id !== null)),
  ];

  const productRows =
    productIds.length > 0
      ? await db.select().from(products).where(inArray(products.id, productIds))
      : [];
  const variationRows =
    variationIds.length > 0
      ? await db
          .select()
          .from(productVariations)
          .where(inArray(productVariations.id, variationIds))
      : [];

  const productMap = new Map(productRows.map((p) => [p.id, p]));
  const variationMap = new Map(variationRows.map((v) => [v.id, v]));

  const lines: HydratedCartLine[] = [];
  let hasStockIssue = false;

  for (const item of rawItems) {
    const product = productMap.get(item.productId);
    if (!product || product.status !== "published") continue;

    const variation = item.variationId ? variationMap.get(item.variationId) : undefined;
    if (item.variationId && (!variation || variation.productId !== product.id || !variation.isActive)) {
      continue;
    }

    const regularUnitPriceRial = variation ? variation.regularPriceRial : product.regularPriceRial;
    const rawSale = variation ? variation.salePriceRial : product.salePriceRial;
    const unitPriceRial =
      rawSale !== null && rawSale > 0 && rawSale < regularUnitPriceRial
        ? rawSale
        : regularUnitPriceRial;

    const stockQuantity = variation ? variation.stockQuantity : product.stockQuantity;
    const stockStatus = variation ? variation.stockStatus : product.stockStatus;
    const manageStock = product.manageStock;

    const maxAllowedQuantity =
      stockStatus === "outofstock"
        ? 0
        : manageStock
          ? Math.max(0, stockQuantity)
          : 20;

    const safeQty = Math.max(1, Math.min(99, Math.floor(item.quantity)));
    const isAvailable =
      stockStatus !== "outofstock" && (!manageStock || safeQty <= stockQuantity);

    if (!isAvailable) {
      hasStockIssue = true;
    }

    const primaryImg =
      variation?.imageUrl ||
      product.gallery?.find((g) => g.isPrimary)?.url ||
      product.gallery?.[0]?.url ||
      "/images/bag-aurelia-black.jpg";

    lines.push({
      lineId: item.lineId,
      productId: product.id,
      variationId: variation ? variation.id : null,
      sku: variation ? variation.sku : product.sku,
      slug: product.slug,
      nameFa: product.nameFa,
      nameEn: product.nameEn,
      variationLabelFa: variation?.labelFa,
      variationLabelEn: variation?.labelEn,
      imageUrl: primaryImg,
      unitPriceRial,
      regularUnitPriceRial,
      quantity: safeQty,
      lineTotalRial: unitPriceRial * safeQty,
      availableStock: stockQuantity,
      stockStatus,
      manageStock,
      isAvailable,
      maxAllowedQuantity,
    });
  }

  const subtotalRial = lines.reduce((sum, l) => sum + l.lineTotalRial, 0);
  const itemCount = lines.reduce((sum, l) => sum + l.quantity, 0);

  const couponResult = params.couponCode
    ? await validateCouponForSubtotal(params.couponCode, subtotalRial)
    : null;
  const discountRial = couponResult?.valid ? couponResult.discountRial : 0;
  const afterDiscountRial = Math.max(0, subtotalRial - discountRial);

  const province = (params.shippingProvince || "TEH").toUpperCase();
  const location = await resolveShippingTaxLocation(params.countryCode || "IR", province);

  const enabledMethods: ShippingMethodConfig[] = (location?.methods ?? []).filter((m) => m.enabled);
  const availableShippingMethods: ComputedShippingMethod[] = enabledMethods.map((m) => {
    // Only apply free shipping if explicitly configured in DB (freeOverRial !== null && freeOverRial > 0)
    const isFreeQualified =
      m.freeOverRial !== null && m.freeOverRial > 0 && afterDiscountRial >= m.freeOverRial;
    return {
      id: m.id,
      titleFa: m.titleFa,
      titleEn: m.titleEn,
      baseCostRial: m.costRial,
      effectiveCostRial: lines.length === 0 ? 0 : isFreeQualified ? 0 : m.costRial,
      freeOverRial: m.freeOverRial,
      isFreeQualified,
      estimatedDaysFa: m.estimatedDaysFa,
      estimatedDaysEn: m.estimatedDaysEn,
    };
  });

  const selectedShippingMethod =
    availableShippingMethods.find((m) => m.id === params.shippingMethodId) ??
    availableShippingMethods[0] ??
    null;

  const shippingRial =
    lines.length === 0 ? 0 : selectedShippingMethod ? selectedShippingMethod.effectiveCostRial : 0;

  // Tax rate strictly comes from DB ShippingTaxLocation (0% if not explicitly configured)
  const taxRatePercent = location?.taxRatePercent ?? 0;
  const taxRial =
    lines.length === 0 || taxRatePercent <= 0
      ? 0
      : roundRialToWholeToman((afterDiscountRial * taxRatePercent) / 100);

  const totalRial = Math.max(0, afterDiscountRial + shippingRial + taxRial);

  return {
    items: lines,
    itemCount,
    currency: "IRR",
    subtotalRial,
    discountRial,
    shippingRial,
    taxRatePercent,
    taxLabelFa: location?.taxLabelFa ?? "مالیات بر ارزش افزوده",
    taxLabelEn: location?.taxLabelEn ?? "VAT",
    taxRial,
    totalRial,
    coupon: couponResult,
    availableShippingMethods,
    selectedShippingMethod,
    shippingProvince: province,
    shippingLocationLabelFa: location?.provinceNameFa ?? "تنظیم نشده",
    shippingLocationLabelEn: location?.provinceNameEn ?? "Not configured",
    hasStockIssue,
  };
}
