"use client";

import React from "react";
import type { AppLocale } from "@/lib/currency";
import { getDictionary } from "@/lib/i18n";

const STYLE_MAP: Record<string, string> = {
  published: "bg-emerald-950/70 text-emerald-300 border-emerald-500/30",
  approved: "bg-emerald-950/70 text-emerald-300 border-emerald-500/30",
  delivered: "bg-emerald-950/70 text-emerald-300 border-emerald-500/30",
  paid: "bg-emerald-950/70 text-emerald-300 border-emerald-500/30",
  instock: "bg-emerald-950/70 text-emerald-300 border-emerald-500/30",
  processing: "bg-[#2C2415] text-[#E5D0A0] border-[#C6A15B]/45",
  shipped: "bg-sky-950/70 text-sky-300 border-sky-500/35",
  awaiting_verification: "bg-amber-950/70 text-amber-300 border-amber-500/35",
  pending_payment: "bg-amber-950/70 text-amber-300 border-amber-500/35",
  pending: "bg-amber-950/70 text-amber-300 border-amber-500/35",
  draft: "bg-stone-800 text-stone-300 border-stone-600/40",
  unpaid: "bg-stone-800 text-stone-300 border-stone-600/40",
  new: "bg-[#2C2415] text-[#E5D0A0] border-[#C6A15B]/45",
  read: "bg-stone-800 text-stone-300 border-stone-600/40",
  replied: "bg-emerald-950/70 text-emerald-300 border-emerald-500/30",
  cancelled: "bg-red-950/70 text-red-300 border-red-500/35",
  failed: "bg-red-950/70 text-red-300 border-red-500/35",
  rejected: "bg-red-950/70 text-red-300 border-red-500/35",
  outofstock: "bg-red-950/70 text-red-300 border-red-500/35",
  refunded: "bg-purple-950/70 text-purple-300 border-purple-500/35",
  partially_refunded: "bg-purple-950/70 text-purple-300 border-purple-500/35",
  archived: "bg-stone-900 text-stone-400 border-stone-700/40",
  logged: "bg-sky-950/70 text-sky-300 border-sky-500/35",
};

const EXTRA_LABELS: Record<string, { fa: string; en: string }> = {
  published: { fa: "منتشرشده", en: "Published" },
  draft: { fa: "پیش‌نویس", en: "Draft" },
  archived: { fa: "بایگانی", en: "Archived" },
  approved: { fa: "تأییدشده", en: "Approved" },
  rejected: { fa: "ردشده", en: "Rejected" },
  instock: { fa: "موجود", en: "In Stock" },
  outofstock: { fa: "ناموجود", en: "Out of Stock" },
  backorder: { fa: "پیش‌فروش", en: "Backorder" },
  new: { fa: "جدید", en: "New" },
  read: { fa: "خوانده‌شده", en: "Read" },
  replied: { fa: "پاسخ‌داده‌شده", en: "Replied" },
  logged: { fa: "ثبت‌شده محلی", en: "Logged Locally" },
  sent: { fa: "ارسال‌شده", en: "Sent" },
};

export function StatusBadge({
  status,
  locale = "fa",
  kind = "order",
}: {
  status: string;
  locale?: AppLocale;
  kind?: "order" | "payment" | "generic";
}) {
  const dict = getDictionary(locale);
  let label = status;
  if (kind === "order" && status in dict.order.statuses) {
    label = dict.order.statuses[status as keyof typeof dict.order.statuses];
  } else if (kind === "payment" && status in dict.order.paymentStatuses) {
    label = dict.order.paymentStatuses[status as keyof typeof dict.order.paymentStatuses];
  } else if (status in EXTRA_LABELS) {
    label = locale === "fa" ? EXTRA_LABELS[status].fa : EXTRA_LABELS[status].en;
  }

  const cls = STYLE_MAP[status] ?? "bg-stone-800 text-stone-200 border-stone-600/40";
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 text-[11px] border whitespace-nowrap ${cls}`}>
      {label}
    </span>
  );
}
