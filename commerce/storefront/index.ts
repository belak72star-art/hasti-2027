"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useStorefront as useStorefrontCtx, StorefrontProvider } from "@/components/StorefrontProvider";

import { IRAN_PROVINCES, SUPPORTED_COUNTRIES, type IranProvince } from "@/lib/iran-provinces";
import {
  initialAxisSelection,
  productImages,
  productPrice,
  productRibbons,
  productSpecs,
  resolveVariation,
  variantAxes,
  type StorefrontAttributeMeta,
  type StorefrontProductLike,
  type StorefrontVariation,
} from "./utils";
import type { ProductCardData } from "@/components/ProductCard";

export { StorefrontProvider };
export * from "./utils";

export interface StoreInfoGateway {
  code: string;
  titleFa: string;
  titleEn: string;
  descriptionFa: string | null;
  descriptionEn: string | null;
  instructionsFa: string | null;
  instructionsEn: string | null;
  isEnabled: boolean;
  dbEnabled: boolean;
  serverConfigured: boolean;
  missingEnvKeys: string[];
}

export interface StoreInfoPayload {
  status: "loading" | "error" | "ready";
  settings: Record<string, unknown>;
  currency: {
    iso: "IRR";
    displayCode: "TOMAN";
    displayFa: string;
    displayEn: string;
    rialPerToman: number;
    decimals: number;
  };
  countries: Array<{ code: string; nameFa: string; nameEn: string; provinces: IranProvince[] }>;
  paymentGateways: StoreInfoGateway[];
  refresh: () => Promise<void>;
}

/**
 * Payment gateways, currency, and countries come strictly from useStoreInfo() — NEVER off a cart.
 */
export function useStoreInfo(): StoreInfoPayload {
  const [status, setStatus] = useState<"loading" | "error" | "ready">("loading");
  const [settings, setSettings] = useState<Record<string, unknown>>({});
  const [paymentGateways, setPaymentGateways] = useState<StoreInfoGateway[]>([]);
  const [countries, setCountries] = useState<StoreInfoPayload["countries"]>(
    SUPPORTED_COUNTRIES.map((c) => ({ ...c, provinces: IRAN_PROVINCES }))
  );
  const [currency, setCurrency] = useState<StoreInfoPayload["currency"]>({
    iso: "IRR",
    displayCode: "TOMAN",
    displayFa: "تومان",
    displayEn: "Toman",
    rialPerToman: 10,
    decimals: 0,
  });

  const refresh = useCallback(async () => {
    setStatus("loading");
    try {
      const res = await fetch("/api/storefront/settings", { cache: "no-store" });
      if (!res.ok) throw new Error("Failed to load store info");
      const data = await res.json();
      setSettings(data.settings ?? {});
      if (data.currency) setCurrency(data.currency);
      if (data.countries) setCountries(data.countries);
      setPaymentGateways(data.paymentGateways ?? []);
      setStatus("ready");
    } catch {
      setStatus("error");
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return { status, settings, currency, countries, paymentGateways, refresh };
}

export function useFormatMoney() {
  const { formatPrice } = useStorefrontCtx();
  return formatPrice;
}

export function useCountries() {
  return useMemo(
    () => SUPPORTED_COUNTRIES.map((c) => ({ ...c, provinces: IRAN_PROVINCES })),
    []
  );
}

export function useCart() {
  const ctx = useStorefrontCtx();
  const status: "loading" | "empty" | "ready" =
    ctx.cart === null ? "loading" : ctx.cart.items.length === 0 ? "empty" : "ready";
  return {
    status,
    cart: ctx.cart,
    loading: ctx.cartLoading,
    refresh: ctx.refreshCart,
    addItem: ctx.addToCart,
    updateLine: ctx.updateCartLine,
    removeLine: ctx.removeCartLine,
    applyCoupon: ctx.applyCoupon,
    chooseShipping: ctx.updateCartShipping,
  };
}

export function useCartUI() {
  const ctx = useStorefrontCtx();
  return {
    open: ctx.miniCartOpen,
    setOpen: ctx.setMiniCartOpen,
    openMiniCart: () => ctx.setMiniCartOpen(true),
    closeMiniCart: () => ctx.setMiniCartOpen(false),
  };
}

export function useStorefrontState() {
  return useStorefrontCtx();
}

export interface ProductListFilters {
  q?: string;
  category?: string;
  isNew?: boolean;
  isFeatured?: boolean;
  isOnSale?: boolean;
  inStock?: boolean;
  minToman?: string;
  maxToman?: string;
  sort?: string;
  limit?: number;
}

export type AsyncListStatus = "loading" | "error" | "empty" | "ready";

/**
 * Headless product catalog list hook — ALWAYS branch UI on `status`, never on `isEmpty` while loading.
 */
export function useProductList(filters: ProductListFilters) {
  const [status, setStatus] = useState<AsyncListStatus>("loading");
  const [items, setItems] = useState<ProductCardData[]>([]);
  const [total, setTotal] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const queryString = useMemo(() => {
    const sp = new URLSearchParams();
    if (filters.q?.trim()) sp.set("q", filters.q.trim());
    if (filters.category && filters.category !== "all") sp.set("category", filters.category);
    if (filters.isNew) sp.set("isNew", "true");
    if (filters.isFeatured) sp.set("isFeatured", "true");
    if (filters.isOnSale) sp.set("isOnSale", "true");
    if (filters.inStock) sp.set("inStock", "true");
    if (filters.minToman?.trim()) sp.set("minToman", filters.minToman.trim());
    if (filters.maxToman?.trim()) sp.set("maxToman", filters.maxToman.trim());
    if (filters.sort) sp.set("sort", filters.sort);
    sp.set("limit", String(filters.limit ?? 36));
    return sp.toString();
  }, [
    filters.q,
    filters.category,
    filters.isNew,
    filters.isFeatured,
    filters.isOnSale,
    filters.inStock,
    filters.minToman,
    filters.maxToman,
    filters.sort,
    filters.limit,
  ]);

  const reload = useCallback(async () => {
    setStatus("loading");
    setError(null);
    try {
      const res = await fetch(`/api/storefront/products?${queryString}`, { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const rows: ProductCardData[] = data.items ?? [];
      setItems(rows);
      setTotal(data.total ?? rows.length);
      setStatus(rows.length === 0 ? "empty" : "ready");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load products");
      setStatus("error");
    }
  }, [queryString]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void reload();
    }, 120);
    return () => clearTimeout(timer);
  }, [reload]);

  return {
    status,
    items,
    total,
    error,
    isEmpty: status === "empty", // False while loading by design
    reload,
  };
}

export interface CategorySummary {
  id: number;
  slug: string;
  nameFa: string;
  nameEn: string;
  descriptionFa?: string | null;
  descriptionEn?: string | null;
  imageUrl?: string | null;
  productCount: number;
}

export function useCategories() {
  const [status, setStatus] = useState<AsyncListStatus>("loading");
  const [categories, setCategories] = useState<CategorySummary[]>([]);

  useEffect(() => {
    fetch("/api/storefront/categories", { cache: "no-store" })
      .then(async (r) => {
        if (!r.ok) throw new Error("Failed");
        const d = await r.json();
        const list: CategorySummary[] = d.categories ?? [];
        setCategories(list);
        setStatus(list.length === 0 ? "empty" : "ready");
      })
      .catch(() => setStatus("error"));
  }, []);

  return { status, categories };
}

export interface DetailedProduct extends StorefrontProductLike {
  shortDescriptionFa: string | null;
  shortDescriptionEn: string | null;
  descriptionFa: string | null;
  descriptionEn: string | null;
  averageRating: number;
  reviewCount: number;
  isSampleData?: boolean;
  category?: { slug: string; nameFa: string; nameEn: string } | null;
  variations: StorefrontVariation[];
}

export interface ProductReviewPublic {
  id: number;
  authorName: string;
  rating: number;
  title: string | null;
  comment: string;
  isVerifiedPurchase: boolean;
  adminReply: string | null;
  createdAt: string;
}

export type ProductStatus = "loading" | "error" | "not_found" | "ready";

/**
 * Headless single-product hook with per-axis variant resolution, typed specs, images & price.
 */
export function useProduct(slug: string | undefined) {
  const { locale } = useStorefrontCtx();
  const [status, setStatus] = useState<ProductStatus>("loading");
  const [product, setProduct] = useState<DetailedProduct | null>(null);
  const [attributesMeta, setAttributesMeta] = useState<StorefrontAttributeMeta[]>([]);
  const [reviews, setReviews] = useState<ProductReviewPublic[]>([]);
  const [related, setRelated] = useState<ProductCardData[]>([]);
  const [selection, setSelection] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    if (!slug) return;
    setStatus("loading");
    setError(null);
    try {
      const res = await fetch(`/api/storefront/products/${encodeURIComponent(slug)}`, {
        cache: "no-store",
      });
      if (res.status === 404) {
        setProduct(null);
        setStatus("not_found");
        return;
      }
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const loaded: DetailedProduct = data.product;
      setProduct(loaded);
      setAttributesMeta(data.attributesMeta ?? []);
      setReviews(data.reviews ?? []);
      setRelated(data.related ?? []);
      setSelection(initialAxisSelection(loaded));
      setStatus("ready");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load product");
      setStatus("error");
    }
  }, [slug]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const setAxis = useCallback(
    (axisKey: string, value: string) => {
      setSelection((prev) => {
        const next = { ...prev, [axisKey]: value };
        // If user clicks a color/primary axis value whose current secondary axis doesn't exist,
        // keep UX smooth by auto-jumping the secondary axis ONLY if a buyable variation exists for the clicked value.
        if (product?.variations?.length) {
          const exact = resolveVariation(product, next);
          if (!exact) {
            const candidate = product.variations.find(
              (v) =>
                v.attributes?.[axisKey] === value &&
                v.stockStatus !== "outofstock" &&
                (!product.manageStock || v.stockQuantity > 0)
            );
            if (candidate && Object.keys(candidate.attributes ?? {}).length > 0) {
              return { ...candidate.attributes };
            }
          }
        }
        return next;
      });
    },
    [product]
  );

  const variation = useMemo(() => resolveVariation(product, selection), [product, selection]);
  const axes = useMemo(
    () => variantAxes(product, selection, attributesMeta),
    [product, selection, attributesMeta]
  );
  const price = useMemo(() => productPrice(product, variation), [product, variation]);
  const images = useMemo(() => productImages(product, variation), [product, variation]);
  const ribbons = useMemo(() => productRibbons(product), [product]);
  const specs = useMemo(
    () => productSpecs(product, locale, variation),
    [product, locale, variation]
  );

  return {
    status,
    error,
    product,
    attributesMeta,
    axes,
    selection,
    setAxis,
    variation,
    price,
    images,
    ribbons,
    specs,
    reviews,
    related,
    reload,
  };
}

export type BuyButtonState =
  | "loading"
  | "select_variant"
  | "unavailable"
  | "sold_out"
  | "max_in_cart"
  | "adding"
  | "ready";

/**
 * Returns explicit `buy.state` codes so pages never re-derive state with fragile ternary chains.
 */
export function useAddToCart(
  product: DetailedProduct | null,
  variation: StorefrontVariation | null,
  quantity: number
) {
  const { cart, addToCart } = useStorefrontCtx();
  const [adding, setAdding] = useState(false);

  const isVariable = Boolean(product && product.productType === "variable" && product.variations.length > 0);
  const availableStock = variation ? variation.stockQuantity : product?.stockQuantity ?? 0;
  const stockStatus = variation ? variation.stockStatus : product?.stockStatus ?? "instock";
  const manageStock = Boolean(product?.manageStock);

  const lineId = product ? `${product.id}:${variation?.id ?? "simple"}` : "";
  const inCartQty = cart?.items.find((i) => i.lineId === lineId)?.quantity ?? 0;
  const remainingCanAdd = manageStock ? Math.max(0, availableStock - inCartQty) : 20;

  let state: BuyButtonState = "ready";
  if (!product) {
    state = "loading";
  } else if (adding) {
    state = "adding";
  } else if (isVariable && !variation) {
    state = "select_variant";
  } else if (variation && variation.isActive === false) {
    state = "unavailable";
  } else if (stockStatus === "outofstock" || (manageStock && availableStock <= 0)) {
    state = "sold_out";
  } else if (manageStock && remainingCanAdd <= 0) {
    state = "max_in_cart";
  }

  const canBuy = state === "ready";
  const maxSelectableQty = manageStock ? Math.max(1, remainingCanAdd) : 20;

  const submit = useCallback(async () => {
    if (!product || !canBuy) return false;
    setAdding(true);
    try {
      return await addToCart(product.id, variation?.id ?? null, Math.min(quantity, maxSelectableQty));
    } finally {
      setAdding(false);
    }
  }, [product, variation, canBuy, quantity, maxSelectableQty, addToCart]);

  return {
    state,
    canBuy,
    adding,
    availableStock,
    inCartQty,
    remainingCanAdd,
    maxSelectableQty,
    submit,
  };
}

/**
 * Imperative storefront client (submitReview, trackOrder, submitContact, subscribeNewsletter).
 */
export function useStorefront() {
  const ctx = useStorefrontCtx();
  return useMemo(
    () => ({
      ...ctx,
      async submitReview(
        slug: string,
        payload: {
          authorName: string;
          authorEmail: string;
          rating: number;
          title?: string;
          comment: string;
        }
      ) {
        const res = await fetch(`/api/storefront/products/${encodeURIComponent(slug)}/reviews`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Review submission failed");
        return data;
      },
      async getOrderReturn(orderNumber: string, orderKey?: string, email?: string) {
        const sp = new URLSearchParams({ orderNumber });
        if (orderKey) sp.set("orderKey", orderKey);
        if (email) sp.set("email", email);
        const res = await fetch(`/api/storefront/orders/track?${sp.toString()}`, {
          cache: "no-store",
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Order not found");
        return data;
      },
    }),
    [ctx]
  );
}
