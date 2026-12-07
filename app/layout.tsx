import type { Metadata } from "next";
import type { ReactNode } from "react";
import { cookies } from "next/headers";
import { Vazirmatn, Cormorant_Garamond, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { StorefrontProvider } from "@/components/StorefrontProvider";
import type { AppLocale } from "@/lib/currency";
import { LOCALE_COOKIE_NAME } from "@/lib/auth";
import { loadServerSiteConfig } from "@/lib/site-config-server";

const vazirmatn = Vazirmatn({
  subsets: ["arabic", "latin"],
  weight: ["200", "300", "400", "500", "600", "700"],
  variable: "--font-vazirmatn",
  display: "swap",
});

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  title: "HASTI BAGS | کیف هستی — The Art of Carrying Elegance",
  description:
    "کیف هستی — زیبایی در جزئیات، اصالت در انتخاب | HASTI BAGS luxury handcrafted leather handbags.",
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const [cookieStore, siteConfig] = await Promise.all([
    cookies(),
    loadServerSiteConfig(),
  ]);
  const savedLocale = cookieStore.get(LOCALE_COOKIE_NAME)?.value;
  const initialLocale: AppLocale = savedLocale === "en" ? "en" : "fa";
  const dir = initialLocale === "fa" ? "rtl" : "ltr";

  return (
    <html
      lang={initialLocale}
      dir={dir}
      data-theme="dark"
      data-palette={siteConfig.appearance.themePalette}
      data-image-shape={siteConfig.appearance.imageShape}
      className={`${vazirmatn.variable} ${cormorant.variable} ${jakarta.variable}`}
      suppressHydrationWarning
    >
      <body className="min-h-screen antialiased">
        <StorefrontProvider
          initialLocale={initialLocale}
          initialAppearance={siteConfig.appearance}
          initialSiteTexts={siteConfig.siteTexts}
        >
          {children}
        </StorefrontProvider>
      </body>
    </html>
  );
}
