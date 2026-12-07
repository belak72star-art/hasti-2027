"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  ChevronDown,
  Package,
  ShieldCheck,
  Sparkles,
  Truck,
} from "lucide-react";
import { StorefrontShell } from "./StorefrontShell";
import { useStorefront } from "./StorefrontProvider";
import { ProductCard, type ProductCardData } from "./ProductCard";
import { ScrollReveal } from "./ScrollReveal";
import { formatLocalizedNumber } from "@/lib/currency";

interface CategoryItem {
  id: number;
  slug: string;
  nameFa: string;
  nameEn: string;
  descriptionFa: string | null;
  descriptionEn: string | null;
  imageUrl: string | null;
  productCount: number;
}

interface HomeViewProps {
  categories: CategoryItem[];
  featuredProducts: ProductCardData[];
  newProducts: ProductCardData[];
  saleProducts: ProductCardData[];
}

export function HomeView({
  categories,
  featuredProducts,
  newProducts,
  saleProducts,
}: HomeViewProps) {
  const { locale, dict, tText, appearance, showToast } = useStorefront();
  const [scrollY, setScrollY] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [activeTab, setActiveTab] = useState<"new" | "sale">("new");
  const [newsletterEmail, setNewsletterEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const onScroll = () => {
      if (!mq.matches && window.scrollY < 950) {
        setScrollY(window.scrollY);
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const ArrowIcon = locale === "fa" ? ArrowLeft : ArrowRight;

  const pillars = [
    {
      icon: Award,
      title: tText("pillars", "p1Title", dict.home.pillar1Title),
      desc: tText("pillars", "p1Desc", dict.home.pillar1Desc),
    },
    {
      icon: Package,
      title: tText("pillars", "p2Title", dict.home.pillar2Title),
      desc: tText("pillars", "p2Desc", dict.home.pillar2Desc),
    },
    {
      icon: Truck,
      title: tText("pillars", "p3Title", dict.home.pillar3Title),
      desc: tText("pillars", "p3Desc", dict.home.pillar3Desc),
    },
    {
      icon: ShieldCheck,
      title: tText("pillars", "p4Title", dict.home.pillar4Title),
      desc: tText("pillars", "p4Desc", dict.home.pillar4Desc),
    },
  ];

  const tabProducts = activeTab === "new" ? newProducts : saleProducts;
  const heroBg = appearance.heroBgUrl || "/images/hero-campaign.jpg";
  const atelierBg = appearance.atelierBgUrl || "/images/atelier-craft.jpg";
  const isCircle = appearance.imageShape === "circle";

  const handleNewsletter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/storefront/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: newsletterEmail.trim(), locale }),
      });
      const data = await res.json();
      if (!res.ok) showToast(data.error || dict.common.errorGeneric, "error");
      else {
        setNewsletterEmail("");
        showToast(dict.home.newsletterSuccess, "success");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <StorefrontShell overlayHero>
      {/* 1. CINEMATIC FULL-BLEED HERO */}
      <section className="relative w-full h-[94svh] min-h-[620px] max-h-[960px] overflow-hidden bg-[var(--hasti-bg)] flex items-center">
        <div
          className="absolute inset-0 will-change-transform"
          style={{
            transform: reducedMotion
              ? "none"
              : `translate3d(0, ${scrollY * 0.22}px, 0) scale(${1 + scrollY * 0.00018})`,
          }}
        >
          <img
            src={heroBg}
            alt="HASTI BAGS — The Art of Carrying Elegance"
            className={`w-full h-full object-cover object-center transition-transform duration-700 ${
              locale === "en" && heroBg === "/images/hero-campaign.jpg" ? "-scale-x-100" : ""
            }`}
          />
        </div>

        {/* Directional dark editorial gradients inheriting active palette base */}
        <div
          className="absolute inset-0"
          style={{
            background:
              locale === "fa"
                ? "linear-gradient(to left, color-mix(in srgb, var(--hasti-bg) 94%, transparent) 0%, color-mix(in srgb, var(--hasti-bg) 60%, transparent) 55%, color-mix(in srgb, var(--hasti-bg) 18%, transparent) 100%)"
                : "linear-gradient(to right, color-mix(in srgb, var(--hasti-bg) 94%, transparent) 0%, color-mix(in srgb, var(--hasti-bg) 60%, transparent) 55%, color-mix(in srgb, var(--hasti-bg) 18%, transparent) 100%)",
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(to top, var(--hasti-bg) 0%, transparent 45%, color-mix(in srgb, var(--hasti-bg) 48%, transparent) 100%)",
          }}
        />
        {/* Dynamic palette ambient radial glow */}
        <div
          className="absolute inset-0 pointer-events-none opacity-30"
          style={{
            background:
              "radial-gradient(circle at 28% 50%, color-mix(in srgb, var(--hasti-gold) 30%, transparent), transparent 55%)",
          }}
        />

        {/* Hero Typography & Actions */}
        <div className="relative z-10 max-w-[1440px] mx-auto w-full px-6 sm:px-10 lg:px-16 pt-20">
          <div className="max-w-xl space-y-6">
            <div className="inline-flex items-center gap-3">
              <span className="w-8 h-px bg-[var(--hasti-gold)]" />
              <span className="text-[11px] sm:text-xs uppercase tracking-[0.26em] text-[var(--hasti-champagne)]">
                {tText("hero", "eyebrow", dict.hero.eyebrow)}
              </span>
            </div>

            <div className="space-y-3">
              <h1
                className={
                  locale === "fa"
                    ? "text-3xl sm:text-5xl lg:text-[54px] font-light text-[#F5F1E9] leading-[1.3] tracking-tight"
                    : "font-serif-luxury text-4xl sm:text-6xl lg:text-[66px] font-light text-[#F5F1E9] leading-[1.08] tracking-[0.02em]"
                }
              >
                <span className="text-gold-metallic font-normal">
                  {tText("hero", "title", dict.hero.title)}
                </span>
              </h1>
              <p
                className={
                  locale === "fa"
                    ? "font-serif-luxury italic text-lg sm:text-2xl text-[var(--hasti-champagne)]/90 tracking-[0.06em]"
                    : "font-fa text-sm sm:text-base text-[var(--hasti-champagne)]/85"
                }
                dir={locale === "fa" ? "ltr" : "rtl"}
              >
                {tText(
                  "hero",
                  "secondaryTagline",
                  locale === "fa"
                    ? "The Art of Carrying Elegance"
                    : "زیبایی در جزئیات، اصالت در انتخاب"
                )}
              </p>
            </div>

            <p className="text-sm sm:text-[15px] text-[#E6E2DA]/90 leading-relaxed font-light max-w-md">
              {tText("hero", "subtitle", dict.hero.subtitle)}
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-3">
              <Link
                href="/shop"
                className="btn-gold-luxury px-8 py-3.5 text-xs sm:text-[13px] font-medium tracking-[0.12em] uppercase inline-flex items-center gap-2.5"
              >
                <span>{tText("hero", "ctaPrimary", dict.hero.ctaPrimary)}</span>
                <ArrowIcon className="w-4 h-4" />
              </Link>
              <Link
                href="/shop?isNew=true"
                className="px-7 py-3.5 text-xs sm:text-[13px] tracking-[0.12em] uppercase border border-[var(--hasti-champagne)]/45 text-[#F5F1E9] hover:border-[var(--hasti-gold)] hover:text-[var(--hasti-champagne)] transition backdrop-blur-sm"
              >
                {tText("hero", "ctaSecondary", dict.hero.ctaSecondary)}
              </Link>
            </div>
          </div>
        </div>

        {/* Bottom Scroll Cue */}
        <a
          href="#categories"
          className="absolute bottom-7 left-1/2 -translate-x-1/2 z-10 flex flex-col items-center gap-1.5 text-[10px] uppercase tracking-[0.25em] text-[var(--hasti-champagne)]/80 hover:text-[var(--hasti-champagne)] transition"
        >
          <span>{tText("hero", "scrollHint", dict.hero.scrollHint)}</span>
          <ChevronDown className="w-4 h-4 animate-bounce" />
        </a>
      </section>

      {/* 2. BRAND PROMISE PILLARS */}
      <section className="border-y border-[var(--hasti-border-subtle)] bg-[var(--hasti-surface)]">
        <div className="max-w-[1440px] mx-auto px-6 lg:px-12 py-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {pillars.map((p, idx) => {
            const Icon = p.icon;
            return (
              <ScrollReveal key={idx} delayMs={idx * 70}>
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 shrink-0 border border-[var(--hasti-border)] flex items-center justify-center text-[var(--hasti-gold)]">
                    <Icon className="w-4 h-4" strokeWidth={1.4} />
                  </div>
                  <div>
                    <h3 className="text-xs sm:text-[13px] font-medium text-[var(--hasti-fg)] mb-1">
                      {p.title}
                    </h3>
                    <p className="text-[11px] text-[var(--hasti-fg-muted)] leading-relaxed">
                      {p.desc}
                    </p>
                  </div>
                </div>
              </ScrollReveal>
            );
          })}
        </div>
      </section>

      {/* 3. SIGNATURE CATEGORIES LOOKBOOK (Dynamic square / circle / arch) */}
      <section id="categories" className="max-w-[1440px] mx-auto px-6 lg:px-12 py-20 md:py-28">
        <ScrollReveal>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
            <div>
              <p className="hasti-eyebrow mb-2.5">
                {tText("home_sections", "categoriesEyebrow", dict.home.categoriesEyebrow)}
              </p>
              <h2
                className={`text-2xl sm:text-4xl font-light text-[var(--hasti-fg)] ${
                  locale === "en" ? "font-serif-luxury tracking-wide" : ""
                }`}
              >
                {tText("home_sections", "categoriesTitle", dict.home.categoriesTitle)}
              </h2>
            </div>
            <Link
              href="/shop"
              className="inline-flex items-center gap-2 text-xs text-[var(--hasti-gold)] hover:text-[var(--hasti-champagne)] transition border-b border-[var(--hasti-border)] pb-1 w-fit"
            >
              <span>{tText("home_sections", "viewAllCta", dict.home.viewAll)}</span>
              <ArrowIcon className="w-3.5 h-3.5" />
            </Link>
          </div>
        </ScrollReveal>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {categories.map((cat, idx) => (
            <ScrollReveal key={cat.id} delayMs={idx * 80}>
              <Link href={`/shop?category=${cat.slug}`} className="group block">
                <div className="relative hasti-img-frame-cat bg-[#141414] border border-[var(--hasti-border-subtle)] group-hover:border-[var(--hasti-gold)] transition-all duration-500">
                  <img
                    src={cat.imageUrl || "/images/bag-aurelia-black.jpg"}
                    alt={locale === "fa" ? cat.nameFa : cat.nameEn}
                    loading="lazy"
                    className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                  />
                  {!isCircle && (
                    <>
                      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/25 to-transparent" />
                      <div className="absolute inset-x-0 bottom-0 p-6 flex flex-col gap-1.5">
                        <span className="text-[10px] uppercase tracking-[0.22em] text-[var(--hasti-champagne)] tabular-nums">
                          {formatLocalizedNumber(cat.productCount, locale)}{" "}
                          {locale === "fa" ? "اثر" : "PIECES"}
                        </span>
                        <h3 className="text-lg text-[#F5F1E9] group-hover:text-[var(--hasti-champagne)] transition font-light">
                          {locale === "fa" ? cat.nameFa : cat.nameEn}
                        </h3>
                        <p className="text-[11px] text-[#D6D1C7]/75 line-clamp-2 leading-relaxed">
                          {locale === "fa" ? cat.descriptionFa : cat.descriptionEn}
                        </p>
                        <div className="w-8 group-hover:w-16 h-px bg-[var(--hasti-gold)] transition-all duration-500 mt-2" />
                      </div>
                    </>
                  )}
                </div>

                {isCircle && (
                  <div className="text-center pt-4 space-y-1">
                    <span className="text-[10px] uppercase tracking-[0.22em] text-[var(--hasti-gold)] tabular-nums">
                      {formatLocalizedNumber(cat.productCount, locale)}{" "}
                      {locale === "fa" ? "اثر" : "PIECES"}
                    </span>
                    <h3 className="text-base text-[var(--hasti-fg)] group-hover:text-[var(--hasti-gold)] transition font-light">
                      {locale === "fa" ? cat.nameFa : cat.nameEn}
                    </h3>
                  </div>
                )}
              </Link>
            </ScrollReveal>
          ))}
        </div>
      </section>

      <div className="hairline-gold max-w-4xl mx-auto opacity-60" />

      {/* 4. FEATURED SIGNATURE CREATIONS */}
      <section className="max-w-[1440px] mx-auto px-6 lg:px-12 py-20 md:py-28">
        <ScrollReveal>
          <div className="text-center max-w-2xl mx-auto mb-14 space-y-3">
            <p className="hasti-eyebrow">
              {tText("home_sections", "featuredEyebrow", dict.home.featuredEyebrow)}
            </p>
            <h2
              className={`text-3xl sm:text-4xl lg:text-5xl font-light text-[var(--hasti-fg)] ${
                locale === "en" ? "font-serif-luxury" : ""
              }`}
            >
              {tText("home_sections", "featuredTitle", dict.home.featuredTitle)}
            </h2>
            <p className="text-xs sm:text-sm text-[var(--hasti-fg-muted)] leading-relaxed">
              {tText("home_sections", "featuredSubtitle", dict.home.featuredSubtitle)}
            </p>
          </div>
        </ScrollReveal>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {featuredProducts.map((product, idx) => (
            <ScrollReveal key={product.id} delayMs={idx * 75}>
              <ProductCard product={product} />
            </ScrollReveal>
          ))}
        </div>

        <div className="text-center mt-14">
          <Link
            href="/shop"
            className="inline-flex items-center gap-3 px-9 py-3.5 text-xs uppercase tracking-[0.18em] hasti-btn-outline"
          >
            <span>{tText("home_sections", "viewAllCta", dict.home.viewAll)}</span>
            <ArrowIcon className="w-4 h-4" />
          </Link>
        </div>
      </section>

      {/* 5. ATELIER CRAFTSMANSHIP EDITORIAL SPLIT */}
      <section className="bg-[var(--hasti-surface)] text-[var(--hasti-fg)] border-y border-[var(--hasti-border)]">
        <div className="max-w-[1440px] mx-auto grid grid-cols-1 lg:grid-cols-12 items-center">
          <div className="lg:col-span-7 relative aspect-[16/10] lg:aspect-auto lg:h-[580px] overflow-hidden">
            <img
              src={atelierBg}
              alt="HASTI BAGS Leathercraft Atelier"
              loading="lazy"
              className="w-full h-full object-cover"
            />
          </div>

          <div className="lg:col-span-5 px-6 sm:px-12 lg:px-16 py-16 lg:py-20 space-y-6">
            <ScrollReveal>
              <div className="inline-flex items-center gap-2.5 hasti-eyebrow mb-3">
                <Sparkles className="w-3.5 h-3.5" />
                <span>{tText("atelier", "eyebrow", dict.home.atelierEyebrow)}</span>
              </div>
              <h2
                className={`text-2xl sm:text-4xl font-light text-[var(--hasti-fg)] leading-snug ${
                  locale === "en" ? "font-serif-luxury" : ""
                }`}
              >
                {tText("atelier", "title", dict.home.atelierTitle)}
              </h2>
              <div className="w-12 h-px bg-[var(--hasti-gold)] my-6" />
              <p className="text-sm text-[var(--hasti-fg-muted)] leading-8 font-light">
                {tText("atelier", "body", dict.home.atelierBody)}
              </p>

              <div className="grid grid-cols-3 gap-4 py-7 border-y border-[var(--hasti-border-subtle)] my-7 text-center">
                <div>
                  <p className="text-xl sm:text-2xl font-serif-luxury text-[var(--hasti-gold)] tabular-nums">
                    {formatLocalizedNumber(100, locale)}٪
                  </p>
                  <p className="text-[10px] text-[var(--hasti-fg-muted)] mt-1">
                    {locale === "fa" ? "چرم طبیعی" : "Full-Grain"}
                  </p>
                </div>
                <div>
                  <p className="text-xl sm:text-2xl font-serif-luxury text-[var(--hasti-gold)] tabular-nums">
                    {formatLocalizedNumber(4, locale)}×
                  </p>
                  <p className="text-[10px] text-[var(--hasti-fg-muted)] mt-1">
                    {locale === "fa" ? "لبه‌پردازی دستی" : "Edge Burnish"}
                  </p>
                </div>
                <div>
                  <p className="text-xl sm:text-2xl font-serif-luxury text-[var(--hasti-gold)] tabular-nums">
                    {formatLocalizedNumber(31, locale)}
                  </p>
                  <p className="text-[10px] text-[var(--hasti-fg-muted)] mt-1">
                    {locale === "fa" ? "استان ارسال" : "IR Provinces"}
                  </p>
                </div>
              </div>

              <Link
                href="/about"
                className="inline-flex items-center gap-2.5 text-xs uppercase tracking-[0.2em] text-[var(--hasti-gold)] hover:text-[var(--hasti-champagne)] transition border-b border-[var(--hasti-border)] pb-1.5"
              >
                <span>{tText("atelier", "cta", dict.home.atelierCta)}</span>
                <ArrowIcon className="w-3.5 h-3.5" />
              </Link>
            </ScrollReveal>
          </div>
        </div>
      </section>

      {/* 6. NEW ARRIVALS / SPECIAL OFFERS TABBED SHOWCASE */}
      <section className="max-w-[1440px] mx-auto px-6 lg:px-12 py-20 md:py-28">
        <ScrollReveal>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-12">
            <div>
              <p className="hasti-eyebrow mb-2">
                {activeTab === "new" ? dict.home.newEyebrow : dict.home.saleEyebrow}
              </p>
              <h2
                className={`text-2xl sm:text-4xl font-light text-[var(--hasti-fg)] ${
                  locale === "en" ? "font-serif-luxury" : ""
                }`}
              >
                {activeTab === "new"
                  ? tText("home_sections", "newTitle", dict.home.newTitle)
                  : tText("home_sections", "saleTitle", dict.home.saleTitle)}
              </h2>
            </div>

            <div className="inline-flex border border-[var(--hasti-border)] p-1 bg-[var(--hasti-surface)] w-fit">
              <button
                type="button"
                onClick={() => setActiveTab("new")}
                className={`px-5 py-2 text-xs transition cursor-pointer whitespace-nowrap ${
                  activeTab === "new"
                    ? "bg-[var(--hasti-gold)] text-[var(--hasti-accent-fg)] font-medium"
                    : "text-[var(--hasti-fg-muted)] hover:text-[var(--hasti-fg)]"
                }`}
              >
                {dict.nav.newArrivals}
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("sale")}
                className={`px-5 py-2 text-xs transition cursor-pointer whitespace-nowrap ${
                  activeTab === "sale"
                    ? "bg-[var(--hasti-gold)] text-[var(--hasti-accent-fg)] font-medium"
                    : "text-[var(--hasti-fg-muted)] hover:text-[var(--hasti-fg)]"
                }`}
              >
                {dict.nav.sale}
              </button>
            </div>
          </div>
        </ScrollReveal>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {tabProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* 7. PRIVATE CLIENTELE NEWSLETTER BAND */}
      <section className="relative overflow-hidden bg-[var(--hasti-surface)] border-t border-[var(--hasti-border)]">
        {appearance.newsletterBgUrl && (
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-cover bg-center opacity-20"
            style={{ backgroundImage: `url(${appearance.newsletterBgUrl})` }}
          />
        )}
        <div className="relative z-10 max-w-3xl mx-auto px-6 py-20 text-center space-y-5">
          <ScrollReveal>
            <p className="hasti-eyebrow">
              {tText("home_sections", "newsletterEyebrow", dict.home.newsletterEyebrow)}
            </p>
            <h2
              className={`text-2xl sm:text-3xl font-light text-[var(--hasti-fg)] mt-2 ${
                locale === "en" ? "font-serif-luxury text-4xl" : ""
              }`}
            >
              {tText("home_sections", "newsletterTitle", dict.home.newsletterTitle)}
            </h2>
            <p className="text-xs sm:text-sm text-[var(--hasti-fg-muted)] max-w-md mx-auto mt-3">
              {tText("home_sections", "newsletterSubtitle", dict.home.newsletterSubtitle)}
            </p>

            <form
              onSubmit={handleNewsletter}
              className="flex flex-col sm:flex-row gap-3 max-w-md mx-auto pt-6"
            >
              <input
                type="email"
                required
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                placeholder={dict.home.newsletterPlaceholder}
                className="flex-1 hasti-field py-3"
              />
              <button
                type="submit"
                disabled={submitting}
                className="btn-gold-luxury px-8 py-3 text-xs font-medium uppercase tracking-[0.16em] cursor-pointer disabled:opacity-50"
              >
                {tText("home_sections", "newsletterButton", dict.home.newsletterButton)}
              </button>
            </form>
          </ScrollReveal>
        </div>
      </section>
    </StorefrontShell>
  );
}
