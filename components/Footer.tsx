"use client";

import React, { useState } from "react";
import Link from "next/link";
import { MapPin, Mail, Phone, ShieldCheck } from "lucide-react";
import { BrandLogo } from "./BrandLogo";
import { useStorefront } from "./StorefrontProvider";

export function Footer() {
  const { locale, dict, tText, appearance, showToast } = useStorefront();
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleNewsletter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/storefront/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), locale }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || dict.common.errorGeneric, "error");
      } else {
        setEmail("");
        showToast(dict.home.newsletterSuccess, "success");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <footer className="bg-[var(--hasti-footer-bg)] text-[#F5F1E9] border-t border-[var(--hasti-border)] no-print">
      <div className="max-w-[1440px] mx-auto px-6 lg:px-12 py-16 md:py-20 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-12">
        {/* Brand Identity */}
        <div className="lg:col-span-4 space-y-5">
          <BrandLogo persianLabel={tText("brand_header", "brandNameFa", "کیف هستی")} />
          <p
            className="font-serif-luxury italic text-lg text-[var(--hasti-champagne)] tracking-wide"
            dir="ltr"
          >
            {tText("brand_header", "brandSubtitle", "The Art of Carrying Elegance")}
          </p>
          <p className="text-xs text-[#A39E93] leading-relaxed max-w-sm">
            {tText(
              "contact_footer",
              "footerBio",
              locale === "fa"
                ? "زیبایی در جزئیات، اصالت در انتخاب. خانه طراحی کیف‌های چرم طبیعی دست‌دوز با فرم‌های معماری، دوخت زین‌دوز و یراق‌آلات برنجی اصیل."
                : "Minimalist handcrafted full-grain leather handbags designed with architectural geometry and brushed solid brass hardware."
            )}
          </p>
          <div className="flex items-center gap-2 text-[11px] text-[#A39E93]/85 pt-1">
            <ShieldCheck className="w-3.5 h-3.5 text-[var(--hasti-gold)] shrink-0" />
            <span>
              {appearance.displayCurrency === "USD"
                ? locale === "fa"
                  ? "واحد نمایش: دلار آمریکا ($) | تسویه پایه: ریال (IRR)"
                  : "Display unit: USD ($) | Base settlement: IRR"
                : locale === "fa"
                  ? "واحد نمایش: تومان | تسویه استاندارد ISO: ریال (IRR)"
                  : "Display unit: Toman | Canonical ISO settlement: IRR"}
            </span>
          </div>
        </div>

        {/* Store Links */}
        <div className="lg:col-span-2 space-y-4">
          <h3 className="text-xs uppercase tracking-[0.2em] text-[var(--hasti-gold)]">
            {dict.nav.shop}
          </h3>
          <ul className="space-y-2.5 text-xs text-[#A39E93]">
            <li>
              <Link href="/shop" className="hover:text-[var(--hasti-champagne)] transition">
                {tText("home_sections", "viewAllCta", dict.home.viewAll)}
              </Link>
            </li>
            <li>
              <Link href="/shop?isNew=true" className="hover:text-[var(--hasti-champagne)] transition">
                {dict.nav.newArrivals}
              </Link>
            </li>
            <li>
              <Link href="/shop?isFeatured=true" className="hover:text-[var(--hasti-champagne)] transition">
                {dict.home.featuredEyebrow}
              </Link>
            </li>
            <li>
              <Link href="/shop?isOnSale=true" className="hover:text-[var(--hasti-champagne)] transition">
                {dict.nav.sale}
              </Link>
            </li>
          </ul>
        </div>

        {/* Client Care — zero admin links */}
        <div className="lg:col-span-2 space-y-4">
          <h3 className="text-xs uppercase tracking-[0.2em] text-[var(--hasti-gold)]">
            {locale === "fa" ? "خدمات مشتریان" : "Client Care"}
          </h3>
          <ul className="space-y-2.5 text-xs text-[#A39E93]">
            <li>
              <Link href="/auth?mode=register" className="hover:text-[var(--hasti-champagne)] transition">
                {locale === "fa" ? "ثبت‌نام مشتری" : "Customer Registration"}
              </Link>
            </li>
            <li>
              <Link href="/track-order" className="hover:text-[var(--hasti-champagne)] transition">
                {dict.nav.trackOrder}
              </Link>
            </li>
            <li>
              <Link href="/account" className="hover:text-[var(--hasti-champagne)] transition">
                {dict.nav.account}
              </Link>
            </li>
            <li>
              <Link href="/about" className="hover:text-[var(--hasti-champagne)] transition">
                {dict.nav.about}
              </Link>
            </li>
            <li>
              <Link href="/contact" className="hover:text-[var(--hasti-champagne)] transition">
                {dict.nav.contact}
              </Link>
            </li>
          </ul>
        </div>

        {/* Newsletter & Atelier Contact */}
        <div className="lg:col-span-4 space-y-5">
          <h3 className="text-xs uppercase tracking-[0.2em] text-[var(--hasti-gold)]">
            {tText("home_sections", "newsletterEyebrow", dict.home.newsletterEyebrow)}
          </h3>
          <p className="text-xs text-[#A39E93] leading-relaxed">
            {tText("home_sections", "newsletterSubtitle", dict.home.newsletterSubtitle)}
          </p>
          <form onSubmit={handleNewsletter} className="flex gap-2">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={dict.home.newsletterPlaceholder}
              className="flex-1 bg-[#0F0F0F] border border-[var(--hasti-border)] px-3.5 py-2.5 text-xs text-[#F5F1E9] placeholder:text-[#A39E93]/50 focus:outline-none focus:border-[var(--hasti-gold)]"
            />
            <button
              type="submit"
              disabled={submitting}
              className="btn-gold-luxury px-5 text-xs font-medium whitespace-nowrap cursor-pointer disabled:opacity-50"
            >
              {tText("home_sections", "newsletterButton", dict.home.newsletterButton)}
            </button>
          </form>

          <div className="pt-3 space-y-2 text-[11px] text-[#A39E93]">
            <div className="flex items-center gap-2">
              <MapPin className="w-3.5 h-3.5 text-[var(--hasti-gold)] shrink-0" />
              <span>
                {tText(
                  "contact_footer",
                  "address",
                  locale === "fa"
                    ? "تهران، خیابان فرشته، آتلیه کیف هستی (بازدید با هماهنگی)"
                    : "Fereshteh Ave, Tehran — Private Atelier (By Appointment)"
                )}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Phone className="w-3.5 h-3.5 text-[var(--hasti-gold)] shrink-0" />
              <span dir="ltr">
                {tText("contact_footer", "phone", locale === "fa" ? "۰۲۱-۲۲۰۴۸۹۱۰" : "+98 21 2204 8910")}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Mail className="w-3.5 h-3.5 text-[var(--hasti-gold)] shrink-0" />
              <span dir="ltr">
                {tText("contact_footer", "email", "concierge@hastibags.ir")}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="border-t border-white/10">
        <div className="max-w-[1440px] mx-auto px-6 lg:px-12 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-[#A39E93]">
          <span>{tText("contact_footer", "copyright", dict.brand.copyright)}</span>
          <span className="text-[#A39E93]/70">
            {locale === "fa"
              ? "پشتیبانی کامل ایران (IR) • ارسال بیمه‌شده سراسری"
              : "Iran (IR) Supported • Insured Nationwide Delivery"}
          </span>
        </div>
      </div>
    </footer>
  );
}
