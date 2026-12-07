"use client";

import React from "react";
import Link from "next/link";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="min-h-screen bg-[#080808] text-[#F5F1E9] flex flex-col items-center justify-center px-6 text-center space-y-5">
      <p className="text-xs uppercase tracking-[0.26em] text-[#C6A15B]">HASTI BAGS</p>
      <h1 className="text-2xl font-light">خطای غیرمنتظره رخ داد</h1>
      <p className="text-xs text-[#A39E93] max-w-md">
        {error.message || "لطفاً صفحه را مجدداً بارگذاری کنید."}
      </p>
      <div className="flex gap-3">
        <button
          type="button"
          onClick={reset}
          className="btn-gold-luxury px-6 py-2.5 text-xs font-medium cursor-pointer"
        >
          تلاش مجدد
        </button>
        <Link
          href="/"
          className="px-6 py-2.5 text-xs border border-[rgba(198,161,91,0.4)] text-[#E5D0A0]"
        >
          صفحه اصلی
        </Link>
      </div>
    </div>
  );
}
