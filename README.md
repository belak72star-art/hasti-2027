# HASTI BAGS | کیف هستی

**The Art of Carrying Elegance** — *زیبایی در جزئیات، اصالت در انتخاب*

فروشگاه اینترنتی لوکس کیف‌های چرمی دست‌دوز **HASTI BAGS** با پشتیبانی کامل دوزبانه **فارسی (RTL)** و **انگلیسی (LTR)**، واحد پول تک‌مرزی **تومان / ریال (IRR)**، پشتیبانی کامل از **ایران (IR — ۳۱ استان)**، پنل مدیریت جامع و لایه‌های امنیتی سمت سرور.

## شفاف‌سازی معماری و منابع
1. **فایل ZIP مرجع و کدهای Base44**: فایل `کیف هستی _ کیف هستی _ پایه 44_files(1).zip` و فایل‌های مرجع خارجی در مخزن این محیط پیوست نشده بودند؛ لذا تصاویر استودیویی اختصاصی مطابق پالت برند (`#080808`, `#171717`, `#C6A15B`, `#E5D0A0`, `#F5F1E9`) در `public/images/` تولید و داده‌های اولیه نمونه با برچسب `isSampleData: true` (`SAMPLE`) در پایگاه داده ذخیره شده‌اند.
2. **محیط اجرای Sandbox**: این محیط پیش‌نمایش به‌صورت مدیریت‌شده **Next.js 16 (App Router) + React 19 + Drizzle ORM + PostgreSQL** را اجرا می‌کند (تغییر به TanStack Start / Base44 / Cloudflare Workers باعث شکست Build و Healthcheck پلتفرم می‌شد). تمامی ۲۴+ Entity درخواستی (`commerce.*`) و قوانین تجاری/امنیتی به‌طور کامل روی PostgreSQL پیاده‌سازی شده‌اند (جدول تطبیق در `base44/README-MAPPING.md`).

## قرارداد ارزی (تک‌مرزی — بدون تبدیل تکراری)
- `IRT` کد استاندارد ISO 4217 نیست؛ بنابراین تمامی مبالغ در پایگاه داده و درگاه‌های پرداخت به **ریال (`IRR` — عدد صحیح `bigint`)** ذخیره می‌شوند.
- ورودی مدیر در `MoneyInput` و APIها دقیقاً یک‌بار از طریق `tomanToRial()` (`× 10`) به ریال تبدیل می‌شود.
- نمایش قیمت در فروشگاه و پنل مدیریت دقیقاً یک‌بار از طریق `rialToToman()` / `formatTomanFromRial()` (`÷ 10`) به تومان تبدیل می‌شود.
- درصدهای تخفیف و مالیات روی مضرب ۱۰ ریال (۱ تومان کامل) گرد می‌شوند تا هیچ اختلاف محاسباتی ایجاد نشود.

## راه‌اندازی محلی
```bash
npm ci
# تنظیم DATABASE_URL در .env
npx drizzle-kit push --force
npx tsx src/db/seed.ts
npm run dev
```

برای ساخت نسخه تولید:
```bash
npx next typegen
npm exec tsc -- --noEmit --pretty false
npm run build
npm run start
```

## مسیر پنل مدیریت
- **پنل مدیریت اختصاصی**: `/store-admin` (مسیرهای `/store-admin/products`، `/store-admin/orders`، `/store-admin/customers`، `/store-admin/coupons`، `/store-admin/settings` و سایر بخش‌ها مانند `categories`، `attributes`، `reviews`، `reports`، `webhooks`، `status`). مطابق قواعد کیت فروشگاهی، هیچ لینک مدیریتی روی صفحات عمومی فروشگاه قرار ندارد.

## حساب‌های نمونه پیش‌نمایش (Seed)
- **مدیر (Admin)**: `admin@hastibags.ir` / `HastiAdmin@1404`
- **مشتری (Customer)**: `sara@example.ir` / `HastiUser@1404`
- **کدهای تخفیف نمونه**: `HASTI10` (۱۰٪ تا سقف ۳ میلیون تومان) و `WELCOME500` (۵۰۰ هزار تومان)
- **سفارش نمونه برای پیگیری**: `HB-1404-1001` با کلید امن `hbo_sample_1001_sara_key`

## سرویس‌های خارجی نیازمند تنظیم
- **درگاه زرین‌پال (`zarinpal`)**: آداپتور v4 در `src/lib/payment-adapters.ts` پیاده‌سازی شده اما تا زمان تنظیم متغیر محیطی `ZARINPAL_MERCHANT_ID` (و اختیاری `ZARINPAL_SANDBOX=false`) به‌صورت امن **غیرفعال** باقی می‌ماند.
- **سرویس ایمیل SMTP**: در غیاب `SMTP_HOST` / `SMTP_USER`، تمام ایمیل‌ها در جدول `commerce_email_logs` (قابل مشاهده در بخش «سلامت سیستم» پنل مدیریت) ثبت می‌شوند.
- **رمزنگاری کلید وب‌هوک**: متغیر اختیاری `WEBHOOK_ENCRYPTION_KEY` در محیط تولید تنظیم شود.
