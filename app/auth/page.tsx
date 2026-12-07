"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { KeyRound, ShieldCheck, UserPlus, LogIn } from "lucide-react";
import { StorefrontShell } from "@/components/StorefrontShell";
import { useStorefront } from "@/components/StorefrontProvider";

type AuthMode = "login" | "register" | "forgot" | "reset";

function AuthPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { locale, dict, refreshAuth, refreshCart, showToast } = useStorefront();

  const initialMode: AuthMode =
    searchParams.get("mode") === "register"
      ? "register"
      : searchParams.get("mode") === "forgot"
        ? "forgot"
        : "login";

  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [token, setToken] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const m = searchParams.get("mode");
    if (m === "register") setMode("register");
    else if (m === "login") setMode("login");
    else if (m === "forgot") setMode("forgot");
  }, [searchParams]);

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setError("");
    setMessage("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setMessage("");
    setLoading(true);

    try {
      if (mode === "login") {
        const res = await fetch("/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: email.trim(), password }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || dict.common.errorGeneric);
          return;
        }
        await Promise.all([refreshAuth(), refreshCart()]);
        showToast(locale === "fa" ? "خوش آمدید!" : "Welcome back!", "success");
        router.push(data.user?.role === "admin" ? "/store-admin" : "/account");
        router.refresh();
        return;
      }

      if (mode === "register") {
        const res = await fetch("/api/auth/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            fullName: fullName.trim(),
            email: email.trim(),
            phone: phone.trim(),
            password,
            preferredLocale: locale,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || dict.common.errorGeneric);
          return;
        }
        await Promise.all([refreshAuth(), refreshCart()]);
        const isAdmin = data.user?.role === "admin";
        showToast(
          isAdmin
            ? locale === "fa"
              ? "خوش آمدید!"
              : "Welcome back!"
            : locale === "fa"
              ? "ثبت‌نام شما با موفقیت انجام شد."
              : "Your customer account has been created.",
          "success"
        );
        router.push(isAdmin ? "/store-admin" : "/account");
        router.refresh();
        return;
      }

      if (mode === "forgot") {
        const res = await fetch("/api/auth/forgot-password", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: email.trim() }),
        });
        const data = await res.json();
        if (!res.ok) setError(data.error);
        else {
          setMessage(locale === "fa" ? data.messageFa : data.messageEn);
          setMode("reset");
        }
        return;
      }

      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), token: token.trim(), newPassword: password }),
      });
      const data = await res.json();
      if (!res.ok) setError(data.error);
      else {
        setMessage(
          locale === "fa"
            ? "رمز عبور با موفقیت تغییر یافت. اکنون می‌توانید وارد شوید."
            : "Password updated. You may now sign in."
        );
        setPassword("");
        setMode("login");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 sm:px-6 py-14 md:py-22 space-y-6">
      <div className="hasti-panel-gold overflow-hidden">
        {/* Prominent Segmented Tabs: Login / Customer Registration */}
        {(mode === "login" || mode === "register") && (
          <div className="grid grid-cols-2 border-b border-[var(--hasti-border)]">
            <button
              type="button"
              onClick={() => switchMode("login")}
              className={`py-4 text-xs font-medium inline-flex items-center justify-center gap-2 transition cursor-pointer ${
                mode === "login"
                  ? "bg-[var(--hasti-gold)] text-[var(--hasti-accent-fg)]"
                  : "bg-[var(--hasti-surface)] text-[var(--hasti-fg-muted)] hover:text-[var(--hasti-fg)]"
              }`}
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>{locale === "fa" ? "ورود" : "Sign In"}</span>
            </button>
            <button
              type="button"
              onClick={() => switchMode("register")}
              className={`py-4 text-xs font-medium inline-flex items-center justify-center gap-2 transition cursor-pointer ${
                mode === "register"
                  ? "bg-[var(--hasti-gold)] text-[var(--hasti-accent-fg)]"
                  : "bg-[var(--hasti-surface)] text-[var(--hasti-fg-muted)] hover:text-[var(--hasti-fg)]"
              }`}
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>{locale === "fa" ? "ثبت‌نام مشتری" : "Register"}</span>
            </button>
          </div>
        )}

        <div className="p-7 sm:p-8 space-y-6">
          <div className="text-center space-y-2">
            {mode === "register" ? (
              <UserPlus className="w-7 h-7 mx-auto text-[var(--hasti-gold)]" strokeWidth={1.3} />
            ) : (
              <KeyRound className="w-7 h-7 mx-auto text-[var(--hasti-gold)]" strokeWidth={1.3} />
            )}
            <h1
              className={`text-2xl font-light text-[var(--hasti-fg)] ${
                locale === "en" ? "font-serif-luxury text-3xl" : ""
              }`}
            >
              {mode === "login"
                ? dict.auth.loginTitle
                : mode === "register"
                  ? dict.auth.registerTitle
                  : mode === "forgot"
                    ? dict.auth.forgotTitle
                    : dict.auth.resetTitle}
            </h1>
            <p className="text-xs text-[var(--hasti-fg-muted)]">
              {mode === "login"
                ? dict.auth.loginSubtitle
                : mode === "register"
                  ? dict.auth.registerSubtitle
                  : dict.auth.forgotSubtitle}
            </p>
          </div>

          {error && (
            <div className="p-3 bg-red-950/60 border border-red-500/40 text-red-200 text-xs">
              {error}
            </div>
          )}
          {message && (
            <div className="p-3 bg-emerald-950/50 border border-emerald-500/40 text-emerald-200 text-xs leading-relaxed">
              {message}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === "register" && (
              <>
                <div>
                  <label className="hasti-label">
                    {dict.auth.fullName}
                  </label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder={locale === "fa" ? "مثلاً نگار محمدی" : "e.g. Sara Farhadi"}
                    className="hasti-field"
                  />
                </div>
                <div>
                  <label className="hasti-label">
                    {dict.auth.phone} ({locale === "fa" ? "اختیاری" : "Optional"})
                  </label>
                  <input
                    type="tel"
                    dir="ltr"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="09121234567"
                    className="hasti-field"
                  />
                </div>
              </>
            )}

            <div>
              <label className="hasti-label">{dict.auth.email} *</label>
              <input
                type="email"
                required
                dir="ltr"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="hasti-field"
              />
            </div>

            {mode === "reset" && (
              <div>
                <label className="hasti-label">{dict.auth.token} *</label>
                <input
                  type="text"
                  required
                  dir="ltr"
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  className="hasti-field font-mono"
                />
              </div>
            )}

            {mode !== "forgot" && (
              <div>
                <label className="hasti-label">
                  {mode === "reset" ? dict.auth.newPassword : dict.auth.password} *
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  dir="ltr"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="hasti-field"
                />
                {mode === "register" && (
                  <p className="text-[10px] text-[var(--hasti-fg-muted)] mt-1">
                    {locale === "fa" ? "حداقل ۸ کاراکتر برای امنیت حساب" : "Minimum 8 characters"}
                  </p>
                )}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full btn-gold-luxury py-3.5 text-xs font-medium uppercase tracking-[0.16em] cursor-pointer disabled:opacity-50"
            >
              {loading
                ? dict.admin.loading
                : mode === "login"
                  ? dict.auth.submitLogin
                  : mode === "register"
                    ? dict.auth.submitRegister
                    : mode === "forgot"
                      ? dict.auth.submitForgot
                      : dict.auth.submitReset}
            </button>
          </form>

          <div className="pt-4 border-t border-[var(--hasti-border-subtle)] flex flex-col gap-2 text-center text-xs">
            {mode === "login" && (
              <>
                <button
                  type="button"
                  onClick={() => switchMode("forgot")}
                  className="text-[var(--hasti-fg-muted)] hover:text-[var(--hasti-gold)] cursor-pointer"
                >
                  {dict.auth.forgotLink}
                </button>
                <button
                  type="button"
                  onClick={() => switchMode("register")}
                  className="text-[var(--hasti-gold)] hover:underline cursor-pointer"
                >
                  {dict.auth.noAccount}
                </button>
              </>
            )}
            {mode !== "login" && (
              <button
                type="button"
                onClick={() => switchMode("login")}
                className="text-[var(--hasti-gold)] hover:underline cursor-pointer"
              >
                {dict.auth.haveAccount}
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="p-4 hasti-panel text-[11px] text-[var(--hasti-fg-muted)] flex items-start gap-2.5 leading-relaxed">
        <ShieldCheck className="w-4 h-4 text-[var(--hasti-gold)] shrink-0 mt-0.5" />
        <span>
          {locale === "fa"
            ? "تمامی اطلاعات مشتریان با رمزنگاری امن محافظت می‌شود. با عضویت می‌توانید سفارش‌ها و نشانی‌های خود را مدیریت کنید."
            : "All client data is protected with industry-standard encryption. Sign up to manage saved addresses and track order history."}
        </span>
      </div>
    </div>
  );
}

export default function AuthPage() {
  return (
    <StorefrontShell>
      <Suspense fallback={<div className="min-h-[60vh]" />}>
        <AuthPageContent />
      </Suspense>
    </StorefrontShell>
  );
}
