"use client";

import React, { useCallback, useEffect, useState } from "react";
import { ArrowRight, CheckCircle2, Eye, MessageSquarePlus, RotateCcw, Search } from "lucide-react";
import { StatusBadge } from "@/components/StatusBadge";
import { MoneyInput, PageHeader, EmptyState } from "./AdminPrimitives";
import {
  formatDateLocalized,
  formatIsoRial,
  formatLocalizedNumber,
  formatTomanFromRial,
  type AppLocale,
} from "@/lib/currency";
import type { AddressRecord, OrderLineItemSnapshot } from "@/db";

interface AdminOrderRow {
  id: number;
  orderNumber: string;
  orderKey: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  status: string;
  paymentStatus: string;
  paymentGatewayCode: string;
  paymentReference: string | null;
  subtotalRial: number;
  discountRial: number;
  shippingRial: number;
  taxRial: number;
  totalRial: number;
  couponCode: string | null;
  shippingMethodTitleFa: string | null;
  shippingMethodTitleEn: string | null;
  trackingCode: string | null;
  customerNote: string | null;
  shippingAddress: AddressRecord;
  lineItems: OrderLineItemSnapshot[];
  isSampleData: boolean;
  createdAt: string;
}

export function AdminOrdersSection({
  locale,
  notify,
}: {
  locale: AppLocale;
  notify: (msg: string, tone?: "gold" | "error" | "success") => void;
}) {
  const [orders, setOrders] = useState<AdminOrderRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  // Detail state
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [detail, setDetail] = useState<{
    order: AdminOrderRow;
    notes: Array<{ id: number; authorName: string; content: string; isCustomerNote: boolean; createdAt: string }>;
    refunds: Array<{ id: number; amountRial: number; reason: string; status: string; createdAt: string }>;
  } | null>(null);

  const [editStatus, setEditStatus] = useState("processing");
  const [editTracking, setEditTracking] = useState("");
  const [payRef, setPayRef] = useState("");
  const [noteText, setNoteText] = useState("");
  const [noteForCustomer, setNoteForCustomer] = useState(true);
  const [refundToman, setRefundToman] = useState<number | null>(null);
  const [refundReason, setRefundReason] = useState("");

  const loadList = useCallback(async () => {
    setLoading(true);
    try {
      const sp = new URLSearchParams();
      if (q.trim()) sp.set("q", q.trim());
      if (statusFilter !== "all") sp.set("status", statusFilter);
      const res = await fetch(`/api/admin/orders?${sp.toString()}`, { cache: "no-store" });
      if (res.ok) {
        const d = await res.json();
        setOrders(d.items ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, [q, statusFilter]);

  useEffect(() => {
    const t = setTimeout(() => void loadList(), 150);
    return () => clearTimeout(t);
  }, [loadList]);

  const loadDetail = async (id: number) => {
    setSelectedId(id);
    const res = await fetch(`/api/admin/orders/${id}`, { cache: "no-store" });
    if (res.ok) {
      const d = await res.json();
      setDetail(d);
      setEditStatus(d.order.status);
      setEditTracking(d.order.trackingCode || "");
    }
  };

  const patchOrder = async (body: Record<string, unknown>, okMsg: string) => {
    if (!selectedId) return;
    const res = await fetch(`/api/admin/orders/${selectedId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const d = await res.json();
    if (!res.ok) {
      notify(d.error || "خطا", "error");
      return;
    }
    notify(okMsg, "success");
    await Promise.all([loadDetail(selectedId), loadList()]);
  };

  if (selectedId && detail) {
    const o = detail.order;
    return (
      <div className="space-y-6">
        <PageHeader
          title={`${locale === "fa" ? "سفارش" : "Order"} ${o.orderNumber}`}
          subtitle={`${o.customerName} • ${o.customerEmail} • ${formatDateLocalized(o.createdAt, locale)}`}
          action={
            <button
              type="button"
              onClick={() => {
                setSelectedId(null);
                setDetail(null);
              }}
              className="px-4 py-2 text-xs border border-[var(--hasti-border)] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowRight className="w-3.5 h-3.5" />
              <span>{locale === "fa" ? "لیست سفارش‌ها" : "All Orders"}</span>
            </button>
          }
        />

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          {/* LineItemsTable & TotalsBox */}
          <div className="xl:col-span-8 space-y-6">
            <div className="p-5 bg-[var(--hasti-surface)] border border-[var(--hasti-border-subtle)] space-y-4">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <h2 className="text-xs uppercase tracking-wider text-[var(--hasti-gold)]">
                  {locale === "fa" ? "اقلام سفارش (LineItemsTable)" : "Line Items"}
                </h2>
                <div className="flex gap-2">
                  <StatusBadge status={o.status} locale={locale} kind="order" />
                  <StatusBadge status={o.paymentStatus} locale={locale} kind="payment" />
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-[var(--hasti-border-subtle)] text-[var(--hasti-fg-muted)] text-start">
                      <th className="py-2 text-start">{locale === "fa" ? "محصول" : "Product"}</th>
                      <th className="py-2 text-start">SKU</th>
                      <th className="py-2 text-center">{locale === "fa" ? "تعداد" : "Qty"}</th>
                      <th className="py-2 text-end">{locale === "fa" ? "قیمت واحد" : "Unit"}</th>
                      <th className="py-2 text-end">{locale === "fa" ? "جمع" : "Total"}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--hasti-border-subtle)]">
                    {o.lineItems.map((li) => (
                      <tr key={li.lineId}>
                        <td className="py-3 flex items-center gap-3">
                          <img src={li.imageUrl} alt="" className="w-10 h-12 object-cover bg-[#141414]" />
                          <div>
                            <p className="text-[var(--hasti-fg)]">{locale === "fa" ? li.nameFa : li.nameEn}</p>
                            {li.variationLabelFa && (
                              <p className="text-[10px] text-[var(--hasti-fg-muted)]">
                                {locale === "fa" ? li.variationLabelFa : li.variationLabelEn}
                              </p>
                            )}
                          </div>
                        </td>
                        <td className="py-3 font-mono text-[11px]" dir="ltr">{li.sku}</td>
                        <td className="py-3 text-center tabular-nums">{formatLocalizedNumber(li.quantity, locale)}</td>
                        <td className="py-3 text-end tabular-nums">{formatTomanFromRial(li.unitPriceRial, locale)}</td>
                        <td className="py-3 text-end tabular-nums text-[var(--hasti-gold)]">
                          {formatTomanFromRial(li.lineTotalRial, locale)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* TotalsBox */}
              <div className="pt-4 border-t border-[var(--hasti-border-subtle)] max-w-xs ms-auto space-y-1.5 text-xs">
                <div className="flex justify-between text-[var(--hasti-fg-muted)]">
                  <span>{locale === "fa" ? "جمع کل کالاها" : "Subtotal"}</span>
                  <span className="tabular-nums">{formatTomanFromRial(o.subtotalRial, locale)}</span>
                </div>
                {o.discountRial > 0 && (
                  <div className="flex justify-between text-emerald-400">
                    <span>{locale === "fa" ? `تخفیف (${o.couponCode || ""})` : "Discount"}</span>
                    <span className="tabular-nums">− {formatTomanFromRial(o.discountRial, locale)}</span>
                  </div>
                )}
                <div className="flex justify-between text-[var(--hasti-fg-muted)]">
                  <span>{locale === "fa" ? "ارسال" : "Shipping"}</span>
                  <span className="tabular-nums">{formatTomanFromRial(o.shippingRial, locale)}</span>
                </div>
                <div className="flex justify-between text-[var(--hasti-fg-muted)]">
                  <span>{locale === "fa" ? "مالیات" : "Tax"}</span>
                  <span className="tabular-nums">{formatTomanFromRial(o.taxRial, locale)}</span>
                </div>
                <div className="flex justify-between text-sm font-medium pt-2 border-t border-[var(--hasti-border)]">
                  <span>{locale === "fa" ? "مبلغ نهایی" : "Total"}</span>
                  <span className="text-[var(--hasti-gold)] tabular-nums">
                    {formatTomanFromRial(o.totalRial, locale)}
                  </span>
                </div>
                <p className="text-[10px] text-end text-[var(--hasti-fg-muted)] tabular-nums">
                  {formatIsoRial(o.totalRial, locale)}
                </p>
              </div>
            </div>

            {/* Shipping Address & OrderKey */}
            <div className="p-5 bg-[var(--hasti-surface)] border border-[var(--hasti-border-subtle)] grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="space-y-1">
                <p className="text-[var(--hasti-gold)] uppercase tracking-wider mb-1">
                  {locale === "fa" ? "نشانی ارسال" : "Shipping Address"}
                </p>
                <p>{o.customerName} — {o.customerPhone}</p>
                <p className="text-[var(--hasti-fg-muted)]">
                  {o.shippingAddress.provinceName}، {o.shippingAddress.city} — {o.shippingAddress.addressLine1}
                </p>
                <p className="text-[var(--hasti-fg-muted)] tabular-nums">
                  کد پستی: {o.shippingAddress.postalCode}
                </p>
                {o.customerNote && (
                  <p className="text-amber-300 pt-1">یادداشت مشتری: {o.customerNote}</p>
                )}
              </div>
              <div className="space-y-1">
                <p className="text-[var(--hasti-gold)] uppercase tracking-wider mb-1">
                  {locale === "fa" ? "امنیت و کلید سفارش" : "Security & Keys"}
                </p>
                <p className="text-[var(--hasti-fg-muted)] font-mono text-[11px] break-all" dir="ltr">
                  order_key: {o.orderKey}
                </p>
                <p className="text-[var(--hasti-fg-muted)]">
                  درگاه: {o.paymentGatewayCode} {o.paymentReference ? `• مرجع: ${o.paymentReference}` : ""}
                </p>
              </div>
            </div>

            {/* RefundPanel */}
            <div className="p-5 bg-[var(--hasti-surface)] border border-[var(--hasti-border-subtle)] space-y-4">
              <h3 className="text-xs uppercase tracking-wider text-[var(--hasti-gold)] flex items-center gap-2">
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{locale === "fa" ? "استرداد وجه (RefundPanel)" : "Refunds"}</span>
              </h3>
              {detail.refunds.length > 0 && (
                <ul className="space-y-2 text-xs">
                  {detail.refunds.map((r) => (
                    <li key={r.id} className="p-2.5 border border-purple-500/30 bg-purple-950/30 flex justify-between">
                      <span>{r.reason}</span>
                      <span className="tabular-nums text-purple-300">
                        {formatTomanFromRial(r.amountRial, locale)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                <MoneyInput
                  label={locale === "fa" ? "مبلغ استرداد" : "Refund Amount"}
                  valueToman={refundToman}
                  onChangeToman={setRefundToman}
                  locale={locale}
                  allowEmpty
                />
                <div>
                  <label className="block text-[11px] text-[var(--hasti-fg-muted)] mb-1">
                    {locale === "fa" ? "دلیل استرداد" : "Reason"}
                  </label>
                  <input
                    value={refundReason}
                    onChange={(e) => setRefundReason(e.target.value)}
                    className="w-full bg-[var(--hasti-input-bg)] border border-[var(--hasti-border)] px-3 py-2 text-xs"
                  />
                </div>
                <button
                  type="button"
                  disabled={!refundToman || refundReason.trim().length < 3}
                  onClick={async () => {
                    await patchOrder(
                      { action: "create_refund", amountToman: refundToman, reason: refundReason },
                      locale === "fa" ? "استرداد ثبت شد." : "Refund recorded."
                    );
                    setRefundToman(null);
                    setRefundReason("");
                  }}
                  className="px-4 py-2 text-xs border border-purple-400/50 text-purple-300 hover:bg-purple-950/60 cursor-pointer disabled:opacity-40"
                >
                  {locale === "fa" ? "ثبت استرداد" : "Issue Refund"}
                </button>
              </div>
            </div>
          </div>

          {/* Side Panels: Status, PaymentPanel, OrderNotesPanel */}
          <div className="xl:col-span-4 space-y-6">
            <div className="p-5 bg-[var(--hasti-surface)] border border-[var(--hasti-border)] space-y-3 text-xs">
              <h3 className="text-[var(--hasti-gold)] uppercase tracking-wider">
                {locale === "fa" ? "تغییر وضعیت و کد رهگیری" : "Status & Tracking"}
              </h3>
              <select
                value={editStatus}
                onChange={(e) => setEditStatus(e.target.value)}
                className="w-full bg-[var(--hasti-input-bg)] border border-[var(--hasti-border)] px-3 py-2"
              >
                <option value="pending_payment">pending_payment — در انتظار پرداخت</option>
                <option value="awaiting_verification">awaiting_verification — در انتظار تأیید واریز</option>
                <option value="processing">processing — در حال پردازش</option>
                <option value="shipped">shipped — ارسال شده</option>
                <option value="delivered">delivered — تحویل شده</option>
                <option value="cancelled">cancelled — لغو شده</option>
                <option value="refunded">refunded — مسترد شده</option>
              </select>
              <input
                type="text"
                dir="ltr"
                value={editTracking}
                onChange={(e) => setEditTracking(e.target.value)}
                placeholder={locale === "fa" ? "کد رهگیری پست / تیپاکس" : "Courier tracking code"}
                className="w-full bg-[var(--hasti-input-bg)] border border-[var(--hasti-border)] px-3 py-2"
              />
              <button
                type="button"
                onClick={() =>
                  void patchOrder(
                    { action: "update_status", status: editStatus, trackingCode: editTracking },
                    locale === "fa" ? "وضعیت سفارش به‌روزرسانی شد." : "Order status updated."
                  )
                }
                className="w-full btn-gold-luxury py-2.5 text-xs font-medium cursor-pointer"
              >
                {locale === "fa" ? "به‌روزرسانی سفارش" : "Update Order"}
              </button>
            </div>

            {/* PaymentPanel */}
            {o.paymentStatus !== "paid" && (
              <div className="p-5 bg-[var(--hasti-surface)] border border-emerald-500/35 space-y-3 text-xs">
                <h3 className="text-emerald-300 uppercase tracking-wider flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{locale === "fa" ? "تأیید دستی پرداخت (PaymentPanel)" : "Verify Payment"}</span>
                </h3>
                <p className="text-[11px] text-[var(--hasti-fg-muted)]">
                  {locale === "fa"
                    ? "پس از بررسی واریز بانکی یا دریافت در محل، شماره مرجع را ثبت و پرداخت را تأیید کنید."
                    : "Enter verified bank/POS reference to mark order paid server-side."}
                </p>
                <input
                  type="text"
                  dir="ltr"
                  value={payRef}
                  onChange={(e) => setPayRef(e.target.value)}
                  placeholder="REF-1404-..."
                  className="w-full bg-[var(--hasti-input-bg)] border border-[var(--hasti-border)] px-3 py-2"
                />
                <button
                  type="button"
                  disabled={payRef.trim().length < 3}
                  onClick={async () => {
                    await patchOrder(
                      { action: "verify_payment", paymentReference: payRef.trim() },
                      locale === "fa" ? "پرداخت تأیید و ثبت شد." : "Payment verified."
                    );
                    setPayRef("");
                  }}
                  className="w-full py-2.5 bg-emerald-700 hover:bg-emerald-600 text-white text-xs cursor-pointer disabled:opacity-40"
                >
                  {locale === "fa" ? "تأیید پرداخت سفارش" : "Mark Payment Verified"}
                </button>
              </div>
            )}

            {/* OrderNotesPanel */}
            <div className="p-5 bg-[var(--hasti-surface)] border border-[var(--hasti-border-subtle)] space-y-3 text-xs">
              <h3 className="text-[var(--hasti-gold)] uppercase tracking-wider flex items-center gap-1.5">
                <MessageSquarePlus className="w-3.5 h-3.5" />
                <span>{locale === "fa" ? "یادداشت‌های سفارش" : "Order Notes"}</span>
              </h3>
              <div className="space-y-2 max-h-56 overflow-y-auto">
                {detail.notes.map((n) => (
                  <div
                    key={n.id}
                    className={`p-2.5 border ${
                      n.isCustomerNote
                        ? "border-[var(--hasti-gold)]/35 bg-[var(--hasti-gold)]/5"
                        : "border-[var(--hasti-border-subtle)]"
                    }`}
                  >
                    <p className="text-[var(--hasti-fg)]">{n.content}</p>
                    <p className="text-[10px] text-[var(--hasti-fg-muted)] mt-1">
                      {n.authorName} • {n.isCustomerNote ? (locale === "fa" ? "قابل مشاهده برای مشتری" : "Customer visible") : (locale === "fa" ? "یادداشت داخلی" : "Private")}
                    </p>
                  </div>
                ))}
              </div>
              <textarea
                rows={2}
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                placeholder={locale === "fa" ? "متن یادداشت..." : "Add note..."}
                className="w-full bg-[var(--hasti-input-bg)] border border-[var(--hasti-border)] px-3 py-2"
              />
              <label className="flex items-center gap-2 text-[11px] cursor-pointer">
                <input
                  type="checkbox"
                  checked={noteForCustomer}
                  onChange={(e) => setNoteForCustomer(e.target.checked)}
                  className="accent-[#C6A15B]"
                />
                <span>{locale === "fa" ? "نمایش در صفحه پیگیری مشتری" : "Visible to customer"}</span>
              </label>
              <button
                type="button"
                disabled={noteText.trim().length < 2}
                onClick={async () => {
                  await patchOrder(
                    { action: "add_note", content: noteText.trim(), isCustomerNote: noteForCustomer },
                    locale === "fa" ? "یادداشت اضافه شد." : "Note added."
                  );
                  setNoteText("");
                }}
                className="w-full py-2 border border-[var(--hasti-gold)] text-[var(--hasti-gold)] hover:bg-[var(--hasti-gold)] hover:text-[#080808] cursor-pointer disabled:opacity-40"
              >
                {locale === "fa" ? "افزودن یادداشت" : "Add Note"}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title={locale === "fa" ? "مدیریت سفارش‌ها" : "Orders Management"}
        subtitle={
          locale === "fa"
            ? "مشاهده، تأیید پرداخت، تغییر وضعیت، کد رهگیری و ثبت استرداد"
            : "Inspect orders, verify payments, update shipping status, and process refunds"
        }
      />

      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={locale === "fa" ? "جستجو شماره سفارش، نام یا ایمیل..." : "Search order #, name, email..."}
            className="w-full bg-[var(--hasti-surface)] border border-[var(--hasti-border)] px-3.5 py-2 pe-9 text-xs"
          />
          <Search className="w-3.5 h-3.5 text-[var(--hasti-fg-muted)] absolute top-1/2 -translate-y-1/2 end-3" />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="bg-[var(--hasti-surface)] border border-[var(--hasti-border)] px-3 py-2 text-xs"
        >
          <option value="all">{locale === "fa" ? "همه وضعیت‌ها" : "All Statuses"}</option>
          <option value="awaiting_verification">{locale === "fa" ? "در انتظار تأیید واریز" : "Awaiting Verification"}</option>
          <option value="processing">{locale === "fa" ? "در حال پردازش" : "Processing"}</option>
          <option value="shipped">{locale === "fa" ? "ارسال شده" : "Shipped"}</option>
          <option value="delivered">{locale === "fa" ? "تحویل شده" : "Delivered"}</option>
          <option value="cancelled">{locale === "fa" ? "لغو شده" : "Cancelled"}</option>
          <option value="refunded">{locale === "fa" ? "مسترد شده" : "Refunded"}</option>
        </select>
      </div>

      {loading ? (
        <div className="h-48 bg-[var(--hasti-surface)] animate-pulse" />
      ) : orders.length === 0 ? (
        <EmptyState title={locale === "fa" ? "سفارشی یافت نشد" : "No orders found"} />
      ) : (
        <div className="bg-[var(--hasti-surface)] border border-[var(--hasti-border-subtle)] overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-[var(--hasti-border)] text-[var(--hasti-fg-muted)]">
                <th className="p-3.5 text-start">{locale === "fa" ? "شماره سفارش" : "Order #"}</th>
                <th className="p-3.5 text-start">{locale === "fa" ? "مشتری" : "Customer"}</th>
                <th className="p-3.5 text-start">{locale === "fa" ? "وضعیت" : "Status"}</th>
                <th className="p-3.5 text-start">{locale === "fa" ? "پرداخت" : "Payment"}</th>
                <th className="p-3.5 text-end">{locale === "fa" ? "مبلغ کل" : "Total"}</th>
                <th className="p-3.5 text-start">{locale === "fa" ? "تاریخ" : "Date"}</th>
                <th className="p-3.5 text-end">{locale === "fa" ? "عملیات" : "Action"}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--hasti-border-subtle)]">
              {orders.map((o) => (
                <tr key={o.id} className="hover:bg-[var(--hasti-surface-elevated)] transition">
                  <td className="p-3.5 font-mono text-[var(--hasti-gold)]" dir="ltr">
                    {o.orderNumber}
                    {o.isSampleData && (
                      <span className="ms-2 px-1.5 py-0.5 text-[9px] border border-amber-500/40 text-amber-300 font-sans">
                        SAMPLE
                      </span>
                    )}
                  </td>
                  <td className="p-3.5">
                    <p className="text-[var(--hasti-fg)]">{o.customerName}</p>
                    <p className="text-[10px] text-[var(--hasti-fg-muted)]">{o.customerEmail}</p>
                  </td>
                  <td className="p-3.5"><StatusBadge status={o.status} locale={locale} kind="order" /></td>
                  <td className="p-3.5"><StatusBadge status={o.paymentStatus} locale={locale} kind="payment" /></td>
                  <td className="p-3.5 text-end tabular-nums font-medium">
                    {formatTomanFromRial(o.totalRial, locale)}
                  </td>
                  <td className="p-3.5 text-[var(--hasti-fg-muted)] whitespace-nowrap">
                    {formatDateLocalized(o.createdAt, locale)}
                  </td>
                  <td className="p-3.5 text-end">
                    <button
                      type="button"
                      onClick={() => void loadDetail(o.id)}
                      className="px-3 py-1.5 border border-[var(--hasti-gold)]/50 text-[var(--hasti-gold)] hover:bg-[var(--hasti-gold)] hover:text-[#080808] inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>{locale === "fa" ? "مدیریت" : "Open"}</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
