"use client";

import React from "react";
import Link from "next/link";
import { StorefrontShell } from "@/components/StorefrontShell";
import { useStorefront } from "@/components/StorefrontProvider";
import { ScrollReveal } from "@/components/ScrollReveal";

export default function AboutPage() {
  const { locale, dict, tText, appearance } = useStorefront();

  const steps = [
    {
      num: "01",
      title: tText(
        "about_page",
        "step1Title",
        locale === "fa" ? "انتخاب چرم تمام‌دانه" : "Full-Grain Selection"
      ),
      body: tText("about_page", "step1Body", ""),
    },
    {
      num: "02",
      title: tText(
        "about_page",
        "step2Title",
        locale === "fa" ? "دوخت زین‌دوز و لبه‌پردازی" : "Saddle-Stitch & Burnishing"
      ),
      body: tText("about_page", "step2Body", ""),
    },
    {
      num: "03",
      title: tText(
        "about_page",
        "step3Title",
        locale === "fa" ? "یراق‌آلات فلزی اصیل" : "Restrained Metallic Tone"
      ),
      body: tText("about_page", "step3Body", ""),
    },
  ];

  return (
    <StorefrontShell>
      <div className="max-w-[1280px] mx-auto px-6 py-14 md:py-24 space-y-20">
        <div className="text-center max-w-2xl mx-auto space-y-4">
          <p className="hasti-eyebrow">
            {tText("atelier", "eyebrow", dict.home.atelierEyebrow)}
          </p>
          <h1
            className={`text-3xl sm:text-5xl font-light text-[var(--hasti-fg)] ${
              locale === "en" ? "font-serif-luxury" : ""
            }`}
          >
            {tText(
              "about_page",
              "title",
              locale === "fa"
                ? "زیبایی در جزئیات، اصالت در انتخاب"
                : "The Art of Carrying Elegance"
            )}
          </h1>
          <p className="text-sm text-[var(--hasti-fg-muted)] leading-8">
            {tText("about_page", "intro", "")}
          </p>
        </div>

        <ScrollReveal>
          <div className="aspect-[16/8] w-full overflow-hidden border border-[var(--hasti-border)] bg-[#0C0C0C]">
            <img
              src={appearance.atelierBgUrl || "/images/atelier-craft.jpg"}
              alt="Hasti Bags Atelier"
              className="w-full h-full object-cover"
            />
          </div>
        </ScrollReveal>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {steps.map((step) => (
            <ScrollReveal key={step.num}>
              <div className="p-8 hasti-panel space-y-4 h-full">
                <span className="font-serif-luxury text-3xl text-[var(--hasti-gold)]">{step.num}</span>
                <h2 className="text-lg font-light text-[var(--hasti-fg)]">{step.title}</h2>
                <p className="text-xs sm:text-sm text-[var(--hasti-fg-muted)] leading-7">
                  {step.body}
                </p>
              </div>
            </ScrollReveal>
          ))}
        </div>

        <div className="text-center pt-6">
          <Link
            href="/shop"
            className="btn-gold-luxury inline-block px-10 py-3.5 text-xs font-medium uppercase tracking-[0.18em]"
          >
            {tText("hero", "ctaPrimary", dict.hero.ctaPrimary)}
          </Link>
        </div>
      </div>
    </StorefrontShell>
  );
}
