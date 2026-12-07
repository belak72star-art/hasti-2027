/**
 * Single-boundary currency module for HASTI BAGS / کیف هستی.
 *
 * Architectural contract:
 * - IRT (Toman) is NOT an ISO 4217 currency code.
 * - All persisted monetary fields in PostgreSQL and payment gateways use canonical integer IRR (Rial), 0 decimals.
 * - Admin/User input in Toman MUST call `tomanToRial()` ONCE at the input boundary.
 * - Storefront/Admin display converts from canonical Rial ONCE at the display boundary:
 *   - `TOMAN`: Rial / 10
 *   - `USD`:   Rial / (10 * usdRateToman)
 * - Percentage discounts and taxes are rounded to multiples of 10 Rials (1 whole Toman) so line totals never show drift.
 */

export const CANONICAL_CURRENCY_ISO = "IRR" as const;
export const DISPLAY_CURRENCY_CODE = "TOMAN" as const;
export const RIAL_PER_TOMAN = 10 as const;

export type AppLocale = "fa" | "en";
export type DisplayCurrencyMode = "TOMAN" | "USD";

export interface DisplayCurrencyOptions {
  displayCurrency?: DisplayCurrencyMode;
  usdRateToman?: number;
  includeUnit?: boolean;
}

const PERSIAN_DIGITS = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"];

export function toPersianDigits(input: string | number): string {
  return String(input).replace(/\d/g, (d) => PERSIAN_DIGITS[Number(d)] ?? d);
}

export function toLatinDigits(input: string): string {
  return input
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660));
}

export function formatLocalizedNumber(value: number, locale: AppLocale): string {
  const safe = Number.isFinite(value) ? Math.round(value) : 0;
  const formatted = new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 0,
  }).format(safe);
  return locale === "fa" ? toPersianDigits(formatted) : formatted;
}

/**
 * Input boundary: convert a Toman value entered by an admin/user into canonical Rial (IRR).
 * Call EXACTLY ONCE when ingesting Toman values.
 */
export function tomanToRial(toman: number): number {
  if (!Number.isFinite(toman)) return 0;
  return Math.round(toman) * RIAL_PER_TOMAN;
}

/**
 * Display boundary: convert canonical Rial (IRR) from DB into Toman for presentation.
 * Call EXACTLY ONCE when displaying prices.
 */
export function rialToToman(rial: number): number {
  if (!Number.isFinite(rial)) return 0;
  return Math.round(rial / RIAL_PER_TOMAN);
}

/**
 * Display boundary: convert canonical Rial (IRR) into USD using admin-configured usdRateToman.
 */
export function rialToUsd(rial: number, usdRateToman = 85000): number {
  if (!Number.isFinite(rial) || !Number.isFinite(usdRateToman) || usdRateToman <= 0) return 0;
  const toman = rial / RIAL_PER_TOMAN;
  return toman / usdRateToman;
}

/**
 * Rounds an intermediate Rial calculation (percentage discount, VAT tax) to the nearest whole Toman (multiple of 10 Rials).
 */
export function roundRialToWholeToman(rial: number): number {
  if (!Number.isFinite(rial)) return 0;
  return Math.round(rial / RIAL_PER_TOMAN) * RIAL_PER_TOMAN;
}

export function formatTomanFromRial(
  rial: number,
  locale: AppLocale = "fa",
  options?: { includeUnit?: boolean }
): string {
  const includeUnit = options?.includeUnit ?? true;
  const toman = rialToToman(rial);
  const num = formatLocalizedNumber(toman, locale);
  if (!includeUnit) return num;
  return locale === "fa" ? `${num} تومان` : `${num} Toman`;
}

export function formatUsdFromRial(
  rial: number,
  locale: AppLocale = "fa",
  usdRateToman = 85000,
  options?: { includeUnit?: boolean }
): string {
  const includeUnit = options?.includeUnit ?? true;
  const usd = rialToUsd(rial, usdRateToman);
  const formatted = new Intl.NumberFormat("en-US", {
    minimumFractionDigits: usd > 0 && usd < 10 ? 2 : 0,
    maximumFractionDigits: usd > 0 && usd < 10 ? 2 : 0,
  }).format(usd);
  if (!includeUnit) return locale === "fa" ? toPersianDigits(formatted) : formatted;
  return locale === "fa" ? `$${toPersianDigits(formatted)} دلار` : `$${formatted} USD`;
}

/**
 * Unified display-boundary formatter honoring admin-selected currency (`TOMAN` or `USD`).
 */
export function formatPriceFromRial(
  rial: number,
  locale: AppLocale = "fa",
  options?: DisplayCurrencyOptions
): string {
  if (options?.displayCurrency === "USD") {
    return formatUsdFromRial(rial, locale, options.usdRateToman ?? 85000, {
      includeUnit: options.includeUnit,
    });
  }
  return formatTomanFromRial(rial, locale, { includeUnit: options?.includeUnit });
}

export function formatIsoRial(rial: number, locale: AppLocale = "fa"): string {
  const safe = Number.isFinite(rial) ? Math.round(rial) : 0;
  const num = formatLocalizedNumber(safe, locale);
  return locale === "fa" ? `${num} ریال (IRR)` : `${num} IRR`;
}

export function computeDiscountPercent(
  regularRial: number,
  saleRial: number | null | undefined
): number {
  if (!saleRial || saleRial <= 0 || regularRial <= 0 || saleRial >= regularRial) return 0;
  return Math.round(((regularRial - saleRial) / regularRial) * 100);
}

export function formatDateLocalized(dateInput: string | Date, locale: AppLocale): string {
  const date = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  if (Number.isNaN(date.getTime())) return "—";
  try {
    if (locale === "fa") {
      return new Intl.DateTimeFormat("fa-IR", {
        year: "numeric",
        month: "long",
        day: "numeric",
      }).format(date);
    }
    return new Intl.DateTimeFormat("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    }).format(date);
  } catch {
    return date.toISOString().slice(0, 10);
  }
}
