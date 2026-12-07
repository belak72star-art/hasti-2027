"use client";

import React, { useEffect, useState } from "react";
import { FileText, RotateCcw, Save, Search } from "lucide-react";
import {
  EDITABLE_TEXT_SECTIONS,
  type SiteTextsMap,
} from "@/lib/site-config";
import type { AppLocale } from "@/lib/currency";
import { useStorefront } from "@/components/StorefrontProvider";
import { PageHeader } from "./AdminPrimitives";

export function AdminTextsSection({
  locale,
  notify,
}: {
  locale: AppLocale;
  notify: (msg: string, tone?: "gold" | "error" | "success") => void;
}) {
  const { siteTexts, setSiteTextsLocal } = useStorefront();
  const [draft, setDraft] = useState<SiteTextsMap>(siteTexts);
  const [activeKey, setActiveKey] = useState<string>(EDITABLE_TEXT_SECTIONS[0].sectionKey);
  const [search, setSearch] = useState("");
  const [savingKey, setSavingKey] = useState<string | null>(null);

  useEffect(() => {
    setDraft(siteTexts);
  }, [siteTexts]);

  const updateField = (sectionKey: string, lang: "fa" | "en", fieldKey: string, val: string) => {
    setDraft((prev) => ({
      ...prev,
      [sectionKey]: {
        fa: { ...(prev[sectionKey]?.fa ?? {}), ...(lang === "fa" ? { [fieldKey]: val } : {}) },
        en: { ...(prev[sectionKey]?.en ?? {}), ...(lang === "en" ? { [fieldKey]: val } : {}) },
      },
    }));
  };

  const saveSection = async (sectionKey: string) => {
    setSavingKey(sectionKey);
    try {
      const secData = draft[sectionKey] ?? { fa: {}, en: {} };
      const res = await fetch("/api/admin/customization", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "site_texts",
          sectionKey,
          fa: secData.fa,
          en: secData.en,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error || "خطا در ذخیره متن‌ها", "error");
        return;
      }
      if (data.siteTexts) {
        setDraft(data.siteTexts);
        setSiteTextsLocal(data.siteTexts);
      }
      notify(
        locale === "fa"
          ? "متن‌های این بخش ذخیره و روی سایت اعمال شد."
          : "Section copy saved and published live.",
        "success"
      );
    } finally {
      setSavingKey(null);
    }
  };

  const resetSection = async (sectionKey: string) => {
    if (
      !confirm(
        locale === "fa"
          ? "متن‌های این بخش به حالت پیش‌فرض برند بازگردانی شوند؟"
          : "Reset this section's text to defaults?"
      )
    ) {
      return;
    }
    setSavingKey(sectionKey);
    try {
      const res = await fetch("/api/admin/customization", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: "reset_texts", sectionKey }),
      });
      const data = await res.json();
      if (res.ok && data.siteTexts) {
        setDraft(data.siteTexts);
        setSiteTextsLocal(data.siteTexts);
        notify(locale === "fa" ? "بازگردانی به پیش‌فرض انجام شد." : "Reset to defaults.", "gold");
      }
    } finally {
      setSavingKey(null);
    }
  };

  const trimmedQuery = search.trim().toLowerCase();
  const visibleSections = trimmedQuery
    ? EDITABLE_TEXT_SECTIONS.filter(
        (sec) =>
          sec.titleFa.toLowerCase().includes(trimmedQuery) ||
          sec.titleEn.toLowerCase().includes(trimmedQuery) ||
          sec.fields.some(
            (f) =>
              f.labelFa.toLowerCase().includes(trimmedQuery) ||
              f.labelEn.toLowerCase().includes(trimmedQuery) ||
              (draft[sec.sectionKey]?.fa?.[f.key] ?? "").toLowerCase().includes(trimmedQuery) ||
              (draft[sec.sectionKey]?.en?.[f.key] ?? "").toLowerCase().includes(trimmedQuery)
          )
      )
    : EDITABLE_TEXT_SECTIONS.filter((s) => s.sectionKey === activeKey);

  return (
    <div className="space-y-6">
      <PageHeader
        title={locale === "fa" ? "ویرایش تمام متن‌های سایت" : "Edit All Site Texts"}
        subtitle={
          locale === "fa"
            ? "ویرایش زنده تمام تیترها، توضیحات، شعارها، دکمه‌ها، فوتر، صفحه درباره ما و تماس با ما (فارسی و انگلیسی)"
            : "Live-edit every headline, tagline, CTA button, pillar, story, footer, and contact text in both languages"
        }
      />

      {/* Search bar */}
      <div className="relative max-w-md">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={
            locale === "fa"
              ? "جستجو در تمام متن‌های سایت (مثلاً فرشته، کالکشن، خبرنامه)..."
              : "Search across all site texts..."
          }
          className="hasti-field pe-9"
        />
        <Search className="w-3.5 h-3.5 text-[var(--hasti-fg-muted)] absolute top-1/2 -translate-y-1/2 end-3" />
      </div>

      {/* Section tabs (when not searching globally) */}
      {!trimmedQuery && (
        <div className="flex flex-wrap gap-2 pb-2 border-b border-[var(--hasti-border-subtle)] text-xs">
          {EDITABLE_TEXT_SECTIONS.map((sec) => {
            const active = activeKey === sec.sectionKey;
            return (
              <button
                key={sec.sectionKey}
                type="button"
                onClick={() => setActiveKey(sec.sectionKey)}
                className={`px-3.5 py-2 border transition cursor-pointer inline-flex items-center gap-1.5 ${
                  active
                    ? "border-[var(--hasti-gold)] bg-[color-mix(in_srgb,var(--hasti-gold)_15%,transparent)] text-[var(--hasti-gold)]"
                    : "border-[var(--hasti-border-subtle)] text-[var(--hasti-fg-muted)] hover:text-[var(--hasti-fg)]"
                }`}
              >
                <FileText className="w-3 h-3" />
                <span>{locale === "fa" ? sec.titleFa : sec.titleEn}</span>
              </button>
            );
          })}
        </div>
      )}

      <div className="space-y-6">
        {visibleSections.map((sec) => {
          const isSaving = savingKey === sec.sectionKey;
          return (
            <div key={sec.sectionKey} className="p-6 hasti-panel space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[var(--hasti-border-subtle)]">
                <div>
                  <h2 className="text-base font-medium text-[var(--hasti-gold)]">
                    {locale === "fa" ? sec.titleFa : sec.titleEn}
                  </h2>
                  <p className="text-xs text-[var(--hasti-fg-muted)] mt-0.5">
                    {locale === "fa" ? sec.descFa : sec.descEn}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={() => void resetSection(sec.sectionKey)}
                    className="px-3 py-2 text-xs border border-[var(--hasti-border-subtle)] text-[var(--hasti-fg-muted)] hover:text-[var(--hasti-fg)] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{locale === "fa" ? "پیش‌فرض" : "Reset"}</span>
                  </button>
                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={() => void saveSection(sec.sectionKey)}
                    className="btn-gold-luxury px-5 py-2 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>
                      {isSaving
                        ? "..."
                        : locale === "fa"
                          ? "ذخیره این بخش"
                          : "Save Section"}
                    </span>
                  </button>
                </div>
              </div>

              <div className="space-y-4">
                {sec.fields.map((field) => {
                  const valFa = draft[sec.sectionKey]?.fa?.[field.key] ?? field.defaultFa;
                  const valEn = draft[sec.sectionKey]?.en?.[field.key] ?? field.defaultEn;
                  return (
                    <div
                      key={field.key}
                      className="grid grid-cols-1 lg:grid-cols-2 gap-4 p-4 border border-[var(--hasti-border-subtle)] bg-[var(--hasti-input-bg)]"
                    >
                      <div>
                        <label className="hasti-label">
                          {field.labelFa} <span className="opacity-60">(فارسی)</span>
                        </label>
                        {field.multiline ? (
                          <textarea
                            rows={3}
                            value={valFa}
                            onChange={(e) =>
                              updateField(sec.sectionKey, "fa", field.key, e.target.value)
                            }
                            className="hasti-field leading-relaxed"
                          />
                        ) : (
                          <input
                            type="text"
                            value={valFa}
                            onChange={(e) =>
                              updateField(sec.sectionKey, "fa", field.key, e.target.value)
                            }
                            className="hasti-field"
                          />
                        )}
                      </div>
                      <div>
                        <label className="hasti-label">
                          {field.labelEn} <span className="opacity-60">(English)</span>
                        </label>
                        {field.multiline ? (
                          <textarea
                            rows={3}
                            dir="ltr"
                            value={valEn}
                            onChange={(e) =>
                              updateField(sec.sectionKey, "en", field.key, e.target.value)
                            }
                            className="hasti-field leading-relaxed"
                          />
                        ) : (
                          <input
                            type="text"
                            dir="ltr"
                            value={valEn}
                            onChange={(e) =>
                              updateField(sec.sectionKey, "en", field.key, e.target.value)
                            }
                            className="hasti-field"
                          />
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
