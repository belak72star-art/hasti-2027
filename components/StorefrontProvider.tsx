"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { formatPriceFromRial, type AppLocale } from "@/lib/currency";
import { getDictionary, type Dictionary } from "@/lib/i18n";
import type { HydratedCartSummary } from "@/lib/totals";
import {
  DEFAULT_APPEARANCE,
  buildDefaultSiteTexts,
  type SiteAppearanceConfig,
  type SiteTextsMap,
} from "@/lib/site-config";

export interface ClientUser {
  id: number;
  email: string;
  role: "customer" | "admin";
  fullName: string;
  phone: string | null;
  preferredLocale: AppLocale;
}

interface ToastMessage {
  id: number;
  text: string;
  tone: "gold" | "error" | "success";
}

interface StorefrontContextValue {
  locale: AppLocale;
  dir: "rtl" | "ltr";
  dict: Dictionary;
  setLocale: (next: AppLocale) => void;
  theme: "dark" | "light";
  toggleTheme: () => void;
  appearance: SiteAppearanceConfig;
  setAppearanceLocal: (next: SiteAppearanceConfig) => void;
  siteTexts: SiteTextsMap;
  setSiteTextsLocal: (next: SiteTextsMap) => void;
  refreshSiteConfig: () => Promise<void>;
  tText: (sectionKey: string, fieldKey: string, fallback?: string) => string;
  formatPrice: (amountRial: number, options?: { includeUnit?: boolean }) => string;
  user: ClientUser | null;
  authLoading: boolean;
  refreshAuth: () => Promise<void>;
  logout: () => Promise<void>;
  cart: HydratedCartSummary | null;
  cartLoading: boolean;
  refreshCart: () => Promise<void>;
  addToCart: (productId: number, variationId?: number | null, quantity?: number) => Promise<boolean>;
  updateCartLine: (lineId: string, quantity: number) => Promise<boolean>;
  removeCartLine: (lineId: string) => Promise<void>;
  applyCoupon: (code: string | null) => Promise<HydratedCartSummary | null>;
  updateCartShipping: (provinceCode: string, methodId?: string | null) => Promise<HydratedCartSummary | null>;
  miniCartOpen: boolean;
  setMiniCartOpen: (open: boolean) => void;
  searchOpen: boolean;
  setSearchOpen: (open: boolean) => void;
  showToast: (text: string, tone?: "gold" | "error" | "success") => void;
}

const StorefrontContext = createContext<StorefrontContextValue | null>(null);

export function StorefrontProvider({
  initialLocale,
  initialAppearance = DEFAULT_APPEARANCE,
  initialSiteTexts,
  children,
}: {
  initialLocale: AppLocale;
  initialAppearance?: SiteAppearanceConfig;
  initialSiteTexts?: SiteTextsMap;
  children: React.ReactNode;
}) {
  const [locale, setLocaleState] = useState<AppLocale>(initialLocale);
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [appearance, setAppearance] = useState<SiteAppearanceConfig>(initialAppearance);
  const [siteTexts, setSiteTexts] = useState<SiteTextsMap>(
    () => initialSiteTexts ?? buildDefaultSiteTexts()
  );
  const [user, setUser] = useState<ClientUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [cart, setCart] = useState<HydratedCartSummary | null>(null);
  const [cartLoading, setCartLoading] = useState(false);
  const [miniCartOpen, setMiniCartOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const applyDomAppearance = useCallback((cfg: SiteAppearanceConfig) => {
    if (typeof document === "undefined") return;
    document.documentElement.setAttribute("data-palette", cfg.themePalette);
    document.documentElement.setAttribute("data-image-shape", cfg.imageShape);
  }, []);

  const setAppearanceLocal = useCallback(
    (next: SiteAppearanceConfig) => {
      setAppearance(next);
      applyDomAppearance(next);
    },
    [applyDomAppearance]
  );

  const setSiteTextsLocal = useCallback((next: SiteTextsMap) => {
    setSiteTexts(next);
  }, []);

  useEffect(() => {
    applyDomAppearance(appearance);
  }, [appearance, applyDomAppearance]);

  const showToast = useCallback((text: string, tone: "gold" | "error" | "success" = "gold") => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev.slice(-3), { id, text, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const setLocale = useCallback((next: AppLocale) => {
    setLocaleState(next);
    if (typeof document !== "undefined") {
      document.documentElement.lang = next;
      document.documentElement.dir = next === "fa" ? "rtl" : "ltr";
      document.cookie = `hasti_locale=${next}; path=/; max-age=31536000; samesite=lax`;
      try {
        localStorage.setItem("hasti_locale", next);
      } catch {
        // ignore storage errors
      }
    }
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === "dark" ? "light" : "dark";
      if (typeof document !== "undefined") {
        document.documentElement.setAttribute("data-theme", next);
        try {
          localStorage.setItem("hasti_theme", next);
        } catch {
          // ignore
        }
      }
      return next;
    });
  }, []);

  useEffect(() => {
    try {
      const savedTheme = localStorage.getItem("hasti_theme");
      if (savedTheme === "light" || savedTheme === "dark") {
        setTheme(savedTheme);
        document.documentElement.setAttribute("data-theme", savedTheme);
      }
      const savedLocale = localStorage.getItem("hasti_locale");
      if ((savedLocale === "fa" || savedLocale === "en") && savedLocale !== initialLocale) {
        setLocale(savedLocale);
      }
    } catch {
      // ignore
    }
  }, [initialLocale, setLocale]);

  const refreshSiteConfig = useCallback(async () => {
    try {
      const res = await fetch("/api/storefront/settings", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        if (data.appearance) {
          setAppearance(data.appearance);
          applyDomAppearance(data.appearance);
        }
        if (data.siteTexts) {
          setSiteTexts(data.siteTexts);
        }
      }
    } catch {
      // ignore
    }
  }, [applyDomAppearance]);

  const refreshAuth = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setUser(data.user ?? null);
      }
    } catch {
      // ignore
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const refreshCart = useCallback(async () => {
    setCartLoading(true);
    try {
      const res = await fetch("/api/storefront/cart", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setCart(data.cart ?? null);
      }
    } catch {
      // ignore
    } finally {
      setCartLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshAuth();
    void refreshCart();
  }, [refreshAuth, refreshCart]);

  const tText = useCallback(
    (sectionKey: string, fieldKey: string, fallback = "") => {
      const val = siteTexts[sectionKey]?.[locale]?.[fieldKey];
      if (typeof val === "string" && val.trim().length > 0) return val;
      return fallback;
    },
    [siteTexts, locale]
  );

  const formatPrice = useCallback(
    (amountRial: number, options?: { includeUnit?: boolean }) =>
      formatPriceFromRial(amountRial, locale, {
        displayCurrency: appearance.displayCurrency,
        usdRateToman: appearance.usdRateToman,
        includeUnit: options?.includeUnit,
      }),
    [locale, appearance.displayCurrency, appearance.usdRateToman]
  );

  const logout = useCallback(async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    showToast(locale === "fa" ? "با موفقیت خارج شدید." : "Signed out safely.", "gold");
  }, [locale, showToast]);

  const addToCart = useCallback(
    async (productId: number, variationId: number | null = null, quantity = 1) => {
      setCartLoading(true);
      try {
        const res = await fetch("/api/storefront/cart", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ productId, variationId, quantity }),
        });
        const data = await res.json();
        if (!res.ok) {
          showToast(
            data.error || (locale === "fa" ? "خطا در افزودن به سبد" : "Unable to add item"),
            "error"
          );
          return false;
        }
        setCart(data.cart);
        setMiniCartOpen(true);
        showToast(locale === "fa" ? "به سبد خرید اضافه شد" : "Added to your shopping bag", "success");
        return true;
      } catch {
        showToast(locale === "fa" ? "خطای ارتباط با سرور" : "Network error", "error");
        return false;
      } finally {
        setCartLoading(false);
      }
    },
    [locale, showToast]
  );

  const updateCartLine = useCallback(
    async (lineId: string, quantity: number) => {
      setCartLoading(true);
      try {
        const res = await fetch("/api/storefront/cart", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ lineId, quantity }),
        });
        const data = await res.json();
        if (!res.ok) {
          showToast(data.error || "Error updating cart", "error");
          return false;
        }
        setCart(data.cart);
        return true;
      } finally {
        setCartLoading(false);
      }
    },
    [showToast]
  );

  const removeCartLine = useCallback(async (lineId: string) => {
    setCartLoading(true);
    try {
      const res = await fetch(`/api/storefront/cart?lineId=${encodeURIComponent(lineId)}`, {
        method: "DELETE",
      });
      if (res.ok) {
        const data = await res.json();
        setCart(data.cart);
      }
    } finally {
      setCartLoading(false);
    }
  }, []);

  const applyCoupon = useCallback(
    async (code: string | null) => {
      setCartLoading(true);
      try {
        const res = await fetch("/api/storefront/cart", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ couponCode: code }),
        });
        const data = await res.json();
        if (res.ok) {
          setCart(data.cart);
          if (code && data.cart?.coupon) {
            const msg = locale === "fa" ? data.cart.coupon.messageFa : data.cart.coupon.messageEn;
            if (msg) showToast(msg, data.cart.coupon.valid ? "success" : "error");
          }
          return data.cart as HydratedCartSummary;
        }
        return null;
      } finally {
        setCartLoading(false);
      }
    },
    [locale, showToast]
  );

  const updateCartShipping = useCallback(async (provinceCode: string, methodId?: string | null) => {
    setCartLoading(true);
    try {
      const res = await fetch("/api/storefront/cart", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          shippingProvince: provinceCode,
          ...(methodId !== undefined ? { shippingMethodId: methodId } : {}),
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setCart(data.cart);
        return data.cart as HydratedCartSummary;
      }
      return null;
    } finally {
      setCartLoading(false);
    }
  }, []);

  const dict = getDictionary(locale);
  const dir = locale === "fa" ? "rtl" : "ltr";

  return (
    <StorefrontContext.Provider
      value={{
        locale,
        dir,
        dict,
        setLocale,
        theme,
        toggleTheme,
        appearance,
        setAppearanceLocal,
        siteTexts,
        setSiteTextsLocal,
        refreshSiteConfig,
        tText,
        formatPrice,
        user,
        authLoading,
        refreshAuth,
        logout,
        cart,
        cartLoading,
        refreshCart,
        addToCart,
        updateCartLine,
        removeCartLine,
        applyCoupon,
        updateCartShipping,
        miniCartOpen,
        setMiniCartOpen,
        searchOpen,
        setSearchOpen,
        showToast,
      }}
    >
      {children}

      {/* Minimal Luxury Toast Stack */}
      <div
        className="fixed bottom-5 start-5 z-[90] flex flex-col gap-2 max-w-sm pointer-events-none no-print"
        aria-live="polite"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto border px-4 py-3 text-xs md:text-sm backdrop-blur-md shadow-2xl transition-all ${
              t.tone === "error"
                ? "bg-[#260D0D]/95 border-red-500/40 text-[#FDECEC]"
                : t.tone === "success"
                  ? "bg-[var(--hasti-surface)]/95 border-[var(--hasti-gold)] text-[var(--hasti-fg)]"
                  : "bg-[var(--hasti-surface)]/95 border-[var(--hasti-border)] text-[var(--hasti-fg)]"
            }`}
          >
            {t.text}
          </div>
        ))}
      </div>
    </StorefrontContext.Provider>
  );
}

export function useStorefront() {
  const ctx = useContext(StorefrontContext);
  if (!ctx) throw new Error("useStorefront must be used inside StorefrontProvider");
  return ctx;
}
