"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ShieldAlert, Lock, LogIn } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { useStorefront } from "@/components/StorefrontProvider";

/**
 * Layer 1 of three-layer admin enforcement:
 * 1. UI AuthGuard (requires role === "admin")
 * 2. Database / entity role scoping
 * 3. requireAdmin() in every /api/admin/* route handler (401 unauth, 403 non-admin)
 */
export function AdminAuthGuardView({
  currentRole,
  currentEmail,
}: {
  currentRole: string | null;
  currentEmail: string | null;
}) {
  const router = useRouter();
  const { locale, refreshAuth, logout } = useStorefront();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleAdminSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || (locale === "fa" ? "اطلاعات ورود نادرست است." : "Invalid credentials."));
        return;
      }
      if (data.user?.role !== "admin") {
        setError(
          locale === "fa"
            ? "این حساب کاربری فاقد مجوز مدیر فروشگاه (admin) است."
            : "This account does not have store administrator privileges."
        );
        return;
      }
      await refreshAuth();
      router.refresh();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#080808] text-[#F5F1E9] flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-[#111111] border border-[color-mix(in_srgb,#C6A15B_30%,transparent)] p-8 space-y-6">
        <div className="text-center space-y-3">
          <div className="flex justify-center">
            <BrandLogo />
          </div>
          <div className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.22em] text-[#C6A15B] pt-2">
            <Lock className="w-3.5 h-3.5" />
            <span>/store-admin • AuthGuard</span>
          </div>
          <h1 className="text-xl font-light">
            {locale === "fa" ? "ورود به پنل مدیریت فروشگاه" : "Store Admin Access"}
          </h1>
          <p className="text-xs text-[#A39E93] leading-relaxed">
            {locale === "fa"
              ? "دسترسی به این بخش در سه لایه (AuthGuard، مجوز Entity و requireAdmin سمت سرور) محافظت می‌شود."
              : "Protected by three-layer enforcement: UI AuthGuard, admin entity policy, and server requireAdmin()."}
          </p>
        </div>

        {currentRole && currentRole !== "admin" && (
          <div className="p-3.5 bg-amber-950/40 border border-amber-500/35 text-amber-200 text-xs space-y-2">
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              <span>
                {locale === "fa"
                  ? `شما با حساب عادی (${currentEmail}) وارد شده‌اید (کد ۴۰۳).`
                  : `Signed in as non-admin (${currentEmail}) — 403 Forbidden.`}
              </span>
            </div>
            <button
              type="button"
              onClick={async () => {
                await logout();
                router.refresh();
              }}
              className="text-[11px] underline text-[#E5D0A0] cursor-pointer"
            >
              {locale === "fa" ? "خروج و ورود با حساب مدیر" : "Sign out and switch account"}
            </button>
          </div>
        )}

        {error && (
          <div className="p-3 bg-red-950/60 border border-red-500/40 text-red-200 text-xs">
            {error}
          </div>
        )}

        <form onSubmit={handleAdminSignIn} className="space-y-4">
          <div>
            <label className="hasti-label">
              {locale === "fa" ? "ایمیل مدیر" : "Administrator Email"}
            </label>
            <input
              type="email"
              required
              dir="ltr"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@hastibags.ir"
              className="hasti-field"
            />
          </div>
          <div>
            <label className="hasti-label">
              {locale === "fa" ? "رمز عبور" : "Password"}
            </label>
            <input
              type="password"
              required
              dir="ltr"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="hasti-field"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full btn-gold-luxury py-3 text-xs font-medium uppercase tracking-[0.16em] inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <LogIn className="w-3.5 h-3.5" />
            <span>
              {loading
                ? "..."
                : locale === "fa"
                  ? "احراز هویت و ورود"
                  : "Authenticate & Enter"}
            </span>
          </button>
        </form>

        <div className="pt-4 border-t border-white/10 text-center">
          <Link
            href="/"
            className="text-xs text-[#A39E93] hover:text-[#E5D0A0] transition"
          >
            {locale === "fa" ? "← بازگشت به فروشگاه کیف هستی" : "← Return to Storefront"}
          </Link>
        </div>
      </div>
    </div>
  );
}
