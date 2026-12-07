"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Search,
  ShoppingBag,
  User,
  Menu,
  X,
  Sun,
  Moon,
  Globe,
  ArrowUpRight,
} from "lucide-react";
import { BrandLogo } from "./BrandLogo";
import { useStorefront } from "./StorefrontProvider";
import { formatLocalizedNumber } from "@/lib/currency";

interface QuickSearchProduct {
  id: number;
  slug: string;
  sku: string;
  nameFa: string;
  nameEn: string;
  regularPriceRial: number;
  salePriceRial: number | null;
  gallery: Array<{ url: string; isPrimary?: boolean }>;
}

export function Navbar({ overlayHero = false }: { overlayHero?: boolean }) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    locale,
    dict,
    setLocale,
    theme,
    toggleTheme,
    tText,
    formatPrice,
    appearance,
    user,
    cart,
    setMiniCartOpen,
    searchOpen,
    setSearchOpen,
  } = useStorefront();

  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<QuickSearchProduct[]>([]);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!searchOpen) return;
    const trimmed = query.trim();
    if (!trimmed) {
      setResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetch(
          `/api/storefront/products?q=${encodeURIComponent(trimmed)}&limit=6`
        );
        if (res.ok) {
          const data = await res.json();
          setResults(data.items ?? []);
        }
      } finally {
        setSearching(false);
      }
    }, 240);
    return () => clearTimeout(timer);
  }, [query, searchOpen]);

  const itemCount = cart?.itemCount ?? 0;
  const isTransparent = overlayHero && !scrolled && !mobileOpen && theme === "dark";

  const navLinks = [
    { href: "/", label: dict.nav.home },
    { href: "/shop", label: dict.nav.shop },
    { href: "/shop?isNew=true", label: dict.nav.newArrivals },
    { href: "/shop?isOnSale=true", label: dict.nav.sale },
    { href: "/about", label: dict.nav.about },
    { href: "/track-order", label: dict.nav.trackOrder },
    { href: "/contact", label: dict.nav.contact },
  ];

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    setSearchOpen(false);
    router.push(trimmed ? `/shop?q=${encodeURIComponent(trimmed)}` : "/shop");
  };

  return (
    <>
      <header
        className={`fixed top-0 inset-x-0 z-50 transition-all duration-500 no-print ${
          isTransparent
            ? "bg-gradient-to-b from-[#080808]/85 via-[#080808]/40 to-transparent border-b border-transparent"
            : "bg-[var(--hasti-header-bg)] backdrop-blur-xl border-b border-[var(--hasti-border)]"
        }`}
      >
        {/* Top subtle atelier announcement bar */}
        <div
          className={`hidden md:flex items-center justify-between px-6 lg:px-12 text-[11px] tracking-wide transition-all duration-300 overflow-hidden ${
            scrolled
              ? "max-h-0 opacity-0 py-0"
              : "max-h-9 py-1.5 opacity-100 border-b border-[var(--hasti-border-subtle)] text-[var(--hasti-fg-muted)]"
          }`}
        >
          <span className="whitespace-nowrap truncate">
            {tText(
              "brand_header",
              "announcementBar",
              locale === "fa"
                ? "زیبایی در جزئیات، اصالت در انتخاب — ارسال بیمه‌شده به سراسر ایران"
                : "The Art of Carrying Elegance — Insured Nationwide Delivery Across Iran"
            )}
          </span>
          <div className="flex items-center gap-4 shrink-0">
            <span className="text-[10px] px-2 py-0.5 border border-[var(--hasti-border-subtle)] text-[var(--hasti-gold)] whitespace-nowrap">
              {appearance.displayCurrency === "USD"
                ? locale === "fa"
                  ? "واحد: دلار ($)"
                  : "USD ($)"
                : locale === "fa"
                  ? "واحد: تومان"
                  : "Toman"}
            </span>
            <button
              type="button"
              onClick={() => setLocale(locale === "fa" ? "en" : "fa")}
              className="inline-flex items-center gap-1.5 hover:text-[var(--hasti-gold)] transition cursor-pointer whitespace-nowrap"
              aria-label="Toggle language"
            >
              <Globe className="w-3 h-3" />
              <span>{locale === "fa" ? "English (LTR)" : "فارسی (RTL)"}</span>
            </button>
          </div>
        </div>

        {/* Main Header Row */}
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 h-18 md:h-20 flex items-center justify-between gap-4">
          {/* Mobile menu button + Brand Logo */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              className="lg:hidden p-2 text-[var(--hasti-fg)] hover:text-[var(--hasti-gold)] transition cursor-pointer"
              aria-label="Menu"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>

            <Link href="/" className="shrink-0 focus:outline-none">
              <BrandLogo
                showPersianSub
                persianLabel={tText("brand_header", "brandNameFa", "کیف هستی")}
              />
            </Link>
          </div>

          {/* Center Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-6 xl:gap-8">
            {navLinks.map((link) => {
              const isActive =
                link.href === "/"
                  ? pathname === "/"
                  : pathname === link.href.split("?")[0] && !link.href.includes("?");
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`text-[13px] tracking-wide whitespace-nowrap shrink-0 transition-colors relative py-1 ${
                    isActive
                      ? "text-[var(--hasti-gold)]"
                      : "text-[var(--hasti-fg)]/85 hover:text-[var(--hasti-gold)]"
                  }`}
                >
                  {link.label}
                  {isActive && (
                    <span className="absolute bottom-0 inset-x-0 h-px bg-[var(--hasti-gold)]" />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Right/End Utility Controls */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="p-2 text-[var(--hasti-fg)]/85 hover:text-[var(--hasti-gold)] transition cursor-pointer"
              aria-label={dict.nav.search}
              title={dict.nav.search}
            >
              <Search className="w-[18px] h-[18px]" strokeWidth={1.6} />
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              className="p-2 text-[var(--hasti-fg)]/85 hover:text-[var(--hasti-gold)] transition cursor-pointer"
              aria-label={theme === "dark" ? dict.common.lightMode : dict.common.darkMode}
              title={theme === "dark" ? dict.common.lightMode : dict.common.darkMode}
            >
              {theme === "dark" ? (
                <Sun className="w-[17px] h-[17px]" strokeWidth={1.6} />
              ) : (
                <Moon className="w-[17px] h-[17px]" strokeWidth={1.6} />
              )}
            </button>

            <button
              type="button"
              onClick={() => setLocale(locale === "fa" ? "en" : "fa")}
              className="md:hidden px-2 py-1 text-[11px] border border-[var(--hasti-border)] text-[var(--hasti-gold)] cursor-pointer whitespace-nowrap"
            >
              {locale === "fa" ? "EN" : "فا"}
            </button>

            {user ? (
              <Link
                href="/account"
                className="p-2 text-[var(--hasti-fg)]/85 hover:text-[var(--hasti-gold)] transition inline-flex items-center gap-1.5 whitespace-nowrap"
                title={user.fullName}
              >
                <User className="w-[18px] h-[18px]" strokeWidth={1.6} />
                <span className="hidden xl:inline text-xs max-w-[110px] truncate">
                  {user.fullName.split(" ")[0]}
                </span>
              </Link>
            ) : (
              <div className="flex items-center gap-1.5">
                <Link
                  href="/auth"
                  className="p-2 text-[var(--hasti-fg)]/85 hover:text-[var(--hasti-gold)] transition inline-flex items-center gap-1.5 whitespace-nowrap text-xs"
                  title={dict.nav.login}
                >
                  <User className="w-[18px] h-[18px]" strokeWidth={1.6} />
                  <span className="hidden md:inline">
                    {locale === "fa" ? "ورود" : "Sign In"}
                  </span>
                </Link>
                <Link
                  href="/auth?mode=register"
                  className="hidden sm:inline-flex items-center px-3 py-1.5 text-[11px] hasti-btn-outline whitespace-nowrap"
                >
                  {locale === "fa" ? "ثبت‌نام" : "Register"}
                </Link>
              </div>
            )}

            <button
              type="button"
              onClick={() => setMiniCartOpen(true)}
              className="relative p-2 text-[var(--hasti-fg)] hover:text-[var(--hasti-gold)] transition cursor-pointer inline-flex items-center gap-1.5"
              aria-label={dict.nav.cart}
            >
              <ShoppingBag className="w-[19px] h-[19px]" strokeWidth={1.6} />
              {itemCount > 0 && (
                <span className="min-w-[18px] h-[18px] px-1 inline-flex items-center justify-center rounded-full bg-[var(--hasti-gold)] text-[var(--hasti-accent-fg)] text-[10px] font-semibold tabular-nums">
                  {formatLocalizedNumber(itemCount, locale)}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden no-print">
          <div
            className="absolute inset-0 bg-black/75 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-[82%] max-w-xs h-full bg-[var(--hasti-surface)] border-e border-[var(--hasti-border)] pt-24 px-6 pb-8 flex flex-col justify-between overflow-y-auto">
            <nav className="flex flex-col gap-1">
              {navLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  className="py-3.5 border-b border-[var(--hasti-border-subtle)] text-sm text-[var(--hasti-fg)] hover:text-[var(--hasti-gold)] transition flex items-center justify-between"
                >
                  <span>{link.label}</span>
                  <ArrowUpRight className="w-3.5 h-3.5 opacity-40" />
                </Link>
              ))}
            </nav>

            <div className="pt-6 space-y-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setLocale(locale === "fa" ? "en" : "fa")}
                  className="flex-1 py-2.5 text-xs border border-[var(--hasti-border)] text-[var(--hasti-fg)] hover:border-[var(--hasti-gold)] cursor-pointer"
                >
                  {locale === "fa" ? "Switch to English" : "تغییر به فارسی"}
                </button>
                <button
                  type="button"
                  onClick={toggleTheme}
                  className="px-3 py-2.5 border border-[var(--hasti-border)] text-[var(--hasti-fg)] cursor-pointer"
                >
                  {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                </button>
              </div>
              {user ? (
                <Link
                  href="/account"
                  onClick={() => setMobileOpen(false)}
                  className="block w-full text-center py-2.5 text-xs btn-gold-luxury font-medium"
                >
                  {user.fullName}
                </Link>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Link
                    href="/auth"
                    onClick={() => setMobileOpen(false)}
                    className="block text-center py-2.5 text-xs border border-[var(--hasti-border)] text-[var(--hasti-fg)]"
                  >
                    {locale === "fa" ? "ورود" : "Sign In"}
                  </Link>
                  <Link
                    href="/auth?mode=register"
                    onClick={() => setMobileOpen(false)}
                    className="block text-center py-2.5 text-xs btn-gold-luxury font-medium"
                  >
                    {locale === "fa" ? "ثبت‌نام مشتری" : "Register"}
                  </Link>
                </div>
              )}
            </div>
          </aside>
        </div>
      )}

      {/* Search Overlay Modal */}
      {searchOpen && (
        <div className="fixed inset-0 z-[70] flex items-start justify-center pt-20 px-4 no-print">
          <div
            className="absolute inset-0 bg-black/80 backdrop-blur-md"
            onClick={() => setSearchOpen(false)}
          />
          <div className="relative w-full max-w-2xl bg-[var(--hasti-surface)] border border-[var(--hasti-border)] p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs uppercase tracking-[0.2em] text-[var(--hasti-gold)]">
                {dict.nav.search} — HASTI BAGS
              </span>
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="p-1 text-[var(--hasti-fg-muted)] hover:text-[var(--hasti-fg)] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSearchSubmit} className="flex gap-2">
              <input
                autoFocus
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={dict.nav.searchPlaceholder}
                className="flex-1 bg-[var(--hasti-input-bg)] border border-[var(--hasti-border)] px-4 py-3 text-sm text-[var(--hasti-fg)] placeholder:text-[var(--hasti-fg-muted)]/60 focus:outline-none focus:border-[var(--hasti-gold)]"
              />
              <button
                type="submit"
                className="btn-gold-luxury px-6 text-xs font-medium tracking-wider uppercase cursor-pointer"
              >
                {dict.nav.search}
              </button>
            </form>

            {searching && (
              <p className="text-xs text-[var(--hasti-fg-muted)] mt-4">
                {dict.admin.loading}
              </p>
            )}

            {!searching && results.length > 0 && (
              <div className="mt-5 divide-y divide-[var(--hasti-border-subtle)] max-h-80 overflow-y-auto">
                {results.map((item) => {
                  const img =
                    item.gallery?.find((g) => g.isPrimary)?.url ||
                    item.gallery?.[0]?.url ||
                    "/images/bag-aurelia-black.jpg";
                  const effPrice =
                    item.salePriceRial && item.salePriceRial < item.regularPriceRial
                      ? item.salePriceRial
                      : item.regularPriceRial;
                  return (
                    <Link
                      key={item.id}
                      href={`/product/${item.slug}`}
                      onClick={() => setSearchOpen(false)}
                      className="flex items-center gap-4 py-3 hover:bg-[var(--hasti-surface-elevated)] px-2 transition"
                    >
                      <img
                        src={img}
                        alt={locale === "fa" ? item.nameFa : item.nameEn}
                        className="w-12 h-14 object-cover bg-[#151515] border border-[var(--hasti-border-subtle)]"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-[var(--hasti-fg)] truncate">
                          {locale === "fa" ? item.nameFa : item.nameEn}
                        </p>
                        <p className="text-[11px] text-[var(--hasti-fg-muted)]">{item.sku}</p>
                      </div>
                      <span className="text-xs text-[var(--hasti-gold)] tabular-nums whitespace-nowrap">
                        {formatPrice(effPrice)}
                      </span>
                    </Link>
                  );
                })}
              </div>
            )}

            {!searching && query.trim().length > 1 && results.length === 0 && (
              <p className="text-xs text-[var(--hasti-fg-muted)] mt-5 text-center py-6">
                {dict.shop.noResults}
              </p>
            )}
          </div>
        </div>
      )}
    </>
  );
}
