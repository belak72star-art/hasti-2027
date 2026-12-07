import Link from "next/link";
import { BrandLogo } from "@/components/BrandLogo";

export default function NotFoundPage() {
  return (
    <div className="min-h-screen bg-[#080808] text-[#F5F1E9] flex flex-col items-center justify-center px-6 text-center space-y-6">
      <BrandLogo />
      <p className="font-serif-luxury text-7xl text-[#C6A15B] font-light">404</p>
      <div className="space-y-2 max-w-md">
        <h1 className="text-xl font-light">صفحه مورد نظر یافت نشد</h1>
        <p className="text-xs text-[#A39E93] leading-relaxed">
          نشانی درخواستی در گالری کیف هستی موجود نیست یا جابه‌جا شده است.
        </p>
      </div>
      <div className="flex gap-3">
        <Link href="/" className="btn-gold-luxury px-7 py-3 text-xs font-medium">
          بازگشت به خانه
        </Link>
        <Link
          href="/shop"
          className="px-6 py-3 text-xs border border-[rgba(198,161,91,0.4)] text-[#E5D0A0]"
        >
          مشاهده کالکشن
        </Link>
      </div>
    </div>
  );
}
