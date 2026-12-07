"use client";

import React, { useState } from "react";
import { Mail, MapPin, Phone, Clock, Send } from "lucide-react";
import { StorefrontShell } from "@/components/StorefrontShell";
import { useStorefront } from "@/components/StorefrontProvider";

export default function ContactPage() {
  const { locale, dict, tText, showToast } = useStorefront();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/storefront/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, phone, subject, message }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || dict.common.errorGeneric, "error");
      } else {
        setSent(true);
        setName("");
        setEmail("");
        setPhone("");
        setSubject("");
        setMessage("");
        showToast(
          locale === "fa" ? "پیام شما با موفقیت ثبت شد." : "Your message has been sent.",
          "success"
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  const infoCards = [
    {
      icon: MapPin,
      title: locale === "fa" ? "آتلیه و گالری" : "Private Atelier",
      val: tText("contact_footer", "address", "تهران، خیابان فرشته، گالری کیف هستی"),
    },
    {
      icon: Phone,
      title: locale === "fa" ? "تلفن مشاوره مشتریان" : "Concierge Phone",
      val: tText("contact_footer", "phone", "۰۲۱-۲۲۰۴۸۹۱۰"),
    },
    {
      icon: Mail,
      title: locale === "fa" ? "ایمیل رسمی" : "Official Email",
      val: tText("contact_footer", "email", "concierge@hastibags.ir"),
    },
    {
      icon: Clock,
      title: locale === "fa" ? "ساعات پاسخگویی" : "Hours",
      val: tText("contact_footer", "hours", "شنبه تا پنج‌شنبه — ۱۰:۰۰ تا ۱۹:۰۰"),
    },
  ];

  return (
    <StorefrontShell>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-14 md:py-20">
        <div className="text-center max-w-xl mx-auto mb-14 space-y-3">
          <p className="hasti-eyebrow">CONCIERGE — HASTI BAGS</p>
          <h1
            className={`text-3xl sm:text-4xl font-light text-[var(--hasti-fg)] ${
              locale === "en" ? "font-serif-luxury text-5xl" : ""
            }`}
          >
            {tText("contact_footer", "contactTitle", dict.nav.contact)}
          </h1>
          <p className="text-xs sm:text-sm text-[var(--hasti-fg-muted)] leading-relaxed">
            {tText("contact_footer", "contactSubtitle", "")}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-5 space-y-4">
            {infoCards.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="p-5 hasti-panel flex items-start gap-4">
                  <Icon className="w-4 h-4 text-[var(--hasti-gold)] shrink-0 mt-1" />
                  <div>
                    <h2 className="text-xs font-medium text-[var(--hasti-gold)] mb-1">
                      {item.title}
                    </h2>
                    <p className="text-xs text-[var(--hasti-fg-muted)] leading-relaxed">
                      {item.val}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          <form onSubmit={handleSubmit} className="lg:col-span-7 p-6 sm:p-8 hasti-panel-gold space-y-4">
            {sent && (
              <div className="p-4 bg-emerald-950/50 border border-emerald-500/40 text-emerald-200 text-xs">
                {locale === "fa"
                  ? "سپاسگزاریم. پیام شما در سیستم ثبت شد و کارشناسان کیف هستی در اولین فرصت پاسخ خواهند داد."
                  : "Thank you. Your inquiry has been logged and our concierge team will respond shortly."}
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={dict.auth.fullName}
                className="hasti-field py-3"
              />
              <input
                type="email"
                required
                dir="ltr"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={dict.auth.email}
                className="hasti-field py-3"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <input
                type="tel"
                dir="ltr"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder={dict.auth.phone}
                className="hasti-field py-3"
              />
              <input
                type="text"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder={locale === "fa" ? "موضوع پیام" : "Subject"}
                className="hasti-field py-3"
              />
            </div>
            <textarea
              rows={5}
              required
              minLength={10}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={locale === "fa" ? "متن پیام شما..." : "Your message..."}
              className="hasti-field py-3"
            />
            <button
              type="submit"
              disabled={submitting}
              className="btn-gold-luxury px-8 py-3.5 text-xs font-medium uppercase tracking-[0.16em] inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{locale === "fa" ? "ارسال پیام" : "Send Message"}</span>
            </button>
          </form>
        </div>
      </div>
    </StorefrontShell>
  );
}
