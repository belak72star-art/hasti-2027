"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity,
  BarChart3,
  FileText,
  FolderTree,
  Globe,
  LayoutDashboard,
  LogOut,
  Mail,
  MessageSquare,
  Package,
  Palette,
  Plus,
  RefreshCw,
  Save,
  Settings,
  ShoppingBag,
  Sliders,
  Star,
  Store,
  Tag,
  Trash2,
  Users,
  Webhook,
  Edit3,
  AlertTriangle,
  Menu,
  X,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  BarChart,
  Bar,
} from "recharts";
import { BrandLogo } from "@/components/BrandLogo";
import { useStorefront } from "@/components/StorefrontProvider";
import { StatusBadge } from "@/components/StatusBadge";
import {
  formatDateLocalized,
  formatLocalizedNumber,
  formatTomanFromRial,
  rialToToman,
} from "@/lib/currency";
import { EmptyState, MediaUploader, MoneyInput, PageHeader } from "./AdminPrimitives";
import {
  AdminProductEditor,
  type AdminCategoryOption,
  type AdminProductRecord,
} from "./AdminProductEditor";
import { AdminOrdersSection } from "./AdminOrdersSection";
import {
  AdminSettingsSection,
  AdminWebhooksSection,
} from "./AdminSettingsAndWebhooks";
import { AdminAppearanceSection } from "./AdminAppearanceSection";
import { AdminTextsSection } from "./AdminTextsSection";

export type AdminSectionKey =
  | "dashboard"
  | "appearance"
  | "texts"
  | "products"
  | "categories"
  | "attributes"
  | "orders"
  | "customers"
  | "coupons"
  | "reviews"
  | "reports"
  | "settings"
  | "webhooks"
  | "status";

type SectionKey = AdminSectionKey;

export const ADMIN_SECTION_PATHS: Record<AdminSectionKey, string> = {
  dashboard: "/store-admin",
  appearance: "/store-admin/appearance",
  texts: "/store-admin/texts",
  products: "/store-admin/products",
  orders: "/store-admin/orders",
  customers: "/store-admin/customers",
  coupons: "/store-admin/coupons",
  settings: "/store-admin/settings",
  categories: "/store-admin/categories",
  attributes: "/store-admin/attributes",
  reviews: "/store-admin/reviews",
  reports: "/store-admin/reports",
  webhooks: "/store-admin/webhooks",
  status: "/store-admin/status",
};

interface DashboardPayload {
  kpis: {
    grossRevenueRial: number;
    pendingRevenueRial: number;
    totalDiscountRial: number;
    avgOrderValueRial: number;
    totalOrders: number;
    paidOrdersCount: number;
    totalProducts: number;
    totalCustomers: number;
    pendingReviews: number;
    newMessages: number;
    newsletterCount: number;
    sampleProducts: number;
    sampleOrdersCount: number;
  };
  revenueSeries: Array<{ date: string; revenueRial: number; ordersCount: number }>;
  statusCounts: Record<string, number>;
  topProducts: Array<{
    productId: number;
    nameFa: string;
    nameEn: string;
    sku: string;
    units: number;
    revenueRial: number;
  }>;
  lowStockProducts: Array<{
    id: number;
    nameFa: string;
    nameEn: string;
    sku: string;
    stockQuantity: number;
    stockStatus: string;
  }>;
  recentOrders: Array<{
    id: number;
    orderNumber: string;
    customerName: string;
    status: string;
    paymentStatus: string;
    totalRial: number;
    isSampleData: boolean;
    createdAt: string;
  }>;
}

export function AdminConsole({
  initialSection = "dashboard",
}: {
  initialSection?: AdminSectionKey;
}) {
  const router = useRouter();
  const { locale, dict, setLocale, user, logout, showToast } = useStorefront();
  const [section, setSection] = useState<SectionKey>(initialSection);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    setSection(initialSection);
  }, [initialSection]);

  const navigateSection = (key: SectionKey) => {
    setSection(key);
    setEditingProduct(null);
    setSidebarOpen(false);
    const targetPath = ADMIN_SECTION_PATHS[key] || "/store-admin";
    router.push(targetPath);
  };

  // Dashboard / Reports
  const [dash, setDash] = useState<DashboardPayload | null>(null);

  // Products
  const [productsList, setProductsList] = useState<AdminProductRecord[]>([]);
  const [prodSearch, setProdSearch] = useState("");
  const [editingProduct, setEditingProduct] = useState<AdminProductRecord | "new" | null>(null);

  // Categories (Create + Inline Edit existing category image, names & descriptions)
  const [categories, setCategories] = useState<
    Array<
      AdminCategoryOption & {
        descriptionFa: string | null;
        descriptionEn: string | null;
        imageUrl: string | null;
        sortOrder: number;
        isActive: boolean;
      }
    >
  >([]);
  const [catSlug, setCatSlug] = useState("");
  const [catNameFa, setCatNameFa] = useState("");
  const [catNameEn, setCatNameEn] = useState("");
  const [catDescFa, setCatDescFa] = useState("");
  const [catImg, setCatImg] = useState("/images/bag-aurelia-black.jpg");
  const [editingCat, setEditingCat] = useState<{
    id: number;
    slug: string;
    nameFa: string;
    nameEn: string;
    descriptionFa: string;
    descriptionEn: string;
    imageUrl: string;
    sortOrder: number;
    isActive: boolean;
  } | null>(null);

  // Attributes
  const [attributes, setAttributes] = useState<
    Array<{
      id: number;
      slug: string;
      nameFa: string;
      nameEn: string;
      type: string;
      terms: Array<{ id: number; slug: string; nameFa: string; nameEn: string; swatchHex: string | null }>;
    }>
  >([]);
  const [attrSlug, setAttrSlug] = useState("");
  const [attrFa, setAttrFa] = useState("");
  const [attrEn, setAttrEn] = useState("");
  const [termDrafts, setTermDrafts] = useState<Record<number, { slug: string; fa: string; en: string; hex: string }>>({});

  // Customers
  const [customers, setCustomers] = useState<
    Array<{ id: number; fullName: string; email: string; phone: string | null; totalOrders: number; totalSpentRial: number; notes: string | null; createdAt: string }>
  >([]);

  // Coupons
  const [coupons, setCoupons] = useState<
    Array<{ id: number; code: string; descriptionFa: string | null; discountType: string; amount: number; minOrderRial: number; usageLimit: number | null; usageCount: number; isActive: boolean }>
  >([]);
  const [cpCode, setCpCode] = useState("");
  const [cpType, setCpType] = useState<"percent" | "fixed_rial">("percent");
  const [cpAmount, setCpAmount] = useState<number | null>(15);
  const [cpMinToman, setCpMinToman] = useState<number | null>(0);
  const [cpDescFa, setCpDescFa] = useState("");

  // Reviews
  const [reviews, setReviews] = useState<
    Array<{ id: number; productNameFa: string; productNameEn: string; authorName: string; authorEmail: string; rating: number; title: string | null; comment: string; status: string; isVerifiedPurchase: boolean; adminReply: string | null; createdAt: string }>
  >([]);

  // Status & Logs
  const [statusData, setStatusData] = useState<{
    health: {
      databaseConnected: boolean;
      databaseEngine: string;
      runtime: string;
      canonicalCurrency: string;
      smtpConfigured: boolean;
      externalZipAttached: boolean;
      paymentAdapters: Array<{ code: string; configured: boolean; missingEnvKeys: string[] }>;
      counts: Record<string, number>;
    };
    emailLogs: Array<{ id: number; recipient: string; subject: string; templateCode: string; status: string; errorMessage: string | null; createdAt: string }>;
    auditLogs: Array<{ id: number; actorEmail: string | null; action: string; entityType: string; entityId: string | null; ipAddress: string | null; createdAt: string }>;
    contactMessages: Array<{ id: number; name: string; email: string; phone: string | null; subject: string; message: string; status: string; createdAt: string }>;
    newsletterSignups: Array<{ id: number; email: string; locale: string; createdAt: string }>;
  } | null>(null);

  const loadDashboard = useCallback(async () => {
    const res = await fetch("/api/admin/dashboard", { cache: "no-store" });
    if (res.ok) setDash(await res.json());
  }, []);

  const loadProducts = useCallback(async () => {
    const res = await fetch(
      `/api/admin/products${prodSearch ? `?q=${encodeURIComponent(prodSearch)}` : ""}`,
      { cache: "no-store" }
    );
    if (res.ok) setProductsList((await res.json()).items ?? []);
  }, [prodSearch]);

  const loadCategories = useCallback(async () => {
    const res = await fetch("/api/admin/categories", { cache: "no-store" });
    if (res.ok) setCategories((await res.json()).items ?? []);
  }, []);

  const loadAttributes = useCallback(async () => {
    const res = await fetch("/api/admin/attributes", { cache: "no-store" });
    if (res.ok) setAttributes((await res.json()).items ?? []);
  }, []);

  const loadCustomers = useCallback(async () => {
    const res = await fetch("/api/admin/customers", { cache: "no-store" });
    if (res.ok) setCustomers((await res.json()).items ?? []);
  }, []);

  const loadCoupons = useCallback(async () => {
    const res = await fetch("/api/admin/coupons", { cache: "no-store" });
    if (res.ok) setCoupons((await res.json()).items ?? []);
  }, []);

  const loadReviews = useCallback(async () => {
    const res = await fetch("/api/admin/reviews", { cache: "no-store" });
    if (res.ok) setReviews((await res.json()).items ?? []);
  }, []);

  const loadStatus = useCallback(async () => {
    const res = await fetch("/api/admin/status", { cache: "no-store" });
    if (res.ok) setStatusData(await res.json());
  }, []);

  useEffect(() => {
    if (section === "dashboard" || section === "reports") void loadDashboard();
    if (section === "products") {
      void loadProducts();
      void loadCategories();
    }
    if (section === "categories") void loadCategories();
    if (section === "attributes") void loadAttributes();
    if (section === "customers") void loadCustomers();
    if (section === "coupons") void loadCoupons();
    if (section === "reviews") void loadReviews();
    if (section === "status") void loadStatus();
  }, [
    section,
    loadDashboard,
    loadProducts,
    loadCategories,
    loadAttributes,
    loadCustomers,
    loadCoupons,
    loadReviews,
    loadStatus,
  ]);

  const navItems: Array<{ key: SectionKey; label: string; icon: React.ElementType; badge?: number }> = [
    { key: "dashboard", label: dict.admin.dashboard, icon: LayoutDashboard },
    {
      key: "appearance",
      label: locale === "fa" ? "تم، فرم تصاویر و ارز" : "Theme, Shapes & Currency",
      icon: Palette,
    },
    {
      key: "texts",
      label: locale === "fa" ? "ویرایش متن‌های سایت" : "Site Texts Editor",
      icon: FileText,
    },
    { key: "products", label: dict.admin.products, icon: ShoppingBag },
    { key: "categories", label: dict.admin.categories, icon: FolderTree },
    { key: "attributes", label: dict.admin.attributes, icon: Sliders },
    { key: "orders", label: dict.admin.orders, icon: Package },
    { key: "customers", label: dict.admin.customers, icon: Users },
    { key: "coupons", label: dict.admin.coupons, icon: Tag },
    { key: "reviews", label: dict.admin.reviews, icon: MessageSquare, badge: dash?.kpis.pendingReviews },
    { key: "reports", label: dict.admin.reports, icon: BarChart3 },
    { key: "settings", label: dict.admin.settings, icon: Settings },
    { key: "webhooks", label: dict.admin.webhooks, icon: Webhook },
    { key: "status", label: dict.admin.status, icon: Activity, badge: dash?.kpis.newMessages },
  ];

  const chartSeries = (dash?.revenueSeries ?? []).map((pt) => ({
    date: pt.date.slice(5),
    revenueToman: rialToToman(pt.revenueRial),
    ordersCount: pt.ordersCount,
  }));

  const sidebarContent = (
    <div className="h-full flex flex-col bg-[var(--hasti-surface)] text-[var(--hasti-fg)] border-e border-[var(--hasti-border)]">
      <div className="p-5 border-b border-white/10 flex items-center justify-between">
        <Link href="/">
          <BrandLogo compact={false} showPersianSub={false} />
        </Link>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden p-1 text-[#A39E93]"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = section === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => navigateSection(item.key)}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 text-xs transition cursor-pointer ${
                active
                  ? "bg-[color-mix(in_srgb,var(--hasti-gold)_18%,transparent)] text-[var(--hasti-gold)] border-s-2 border-[var(--hasti-gold)] font-medium"
                  : "text-[var(--hasti-fg-muted)] hover:text-[var(--hasti-fg)] hover:bg-white/5"
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Icon className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                <span className="truncate">{item.label}</span>
              </span>
              {item.badge && item.badge > 0 ? (
                <span className="px-1.5 py-0.5 text-[10px] bg-[var(--hasti-gold)] text-[var(--hasti-accent-fg)] tabular-nums">
                  {formatLocalizedNumber(item.badge, locale)}
                </span>
              ) : null}
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-white/10 space-y-2 text-xs">
        <div className="text-[11px] text-[#A39E93] truncate">{user?.email}</div>
        <div className="flex gap-2">
          <Link
            href="/"
            className="flex-1 py-2 text-center border border-[rgba(198,161,91,0.3)] text-[#E5D0A0] hover:bg-[#C6A15B] hover:text-[#080808] transition inline-flex items-center justify-center gap-1"
          >
            <Store className="w-3.5 h-3.5" />
            <span>{locale === "fa" ? "فروشگاه" : "Store"}</span>
          </Link>
          <button
            type="button"
            onClick={() => setLocale(locale === "fa" ? "en" : "fa")}
            className="px-2.5 py-2 border border-white/15 text-[#A39E93] hover:text-white cursor-pointer"
            title="Switch language"
          >
            <Globe className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={async () => {
              await logout();
              router.push("/store-admin");
              router.refresh();
            }}
            className="px-2.5 py-2 border border-white/15 text-[#A39E93] hover:text-red-400 cursor-pointer"
            title={dict.nav.logout}
          >
            <LogOut className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[var(--hasti-bg)] text-[var(--hasti-fg)]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Sidebar */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="absolute inset-0 bg-black/75" onClick={() => setSidebarOpen(false)} />
          <div className="relative w-64 h-full">{sidebarContent}</div>
        </div>
      )}

      {/* Main Admin Workspace */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="lg:hidden h-14 px-4 border-b border-[var(--hasti-border)] bg-[var(--hasti-surface)] flex items-center justify-between">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="p-2 text-[var(--hasti-fg)]"
          >
            <Menu className="w-5 h-5" />
          </button>
          <span className="text-xs font-medium text-[var(--hasti-gold)]">{dict.admin.title}</span>
          <Link href="/" className="text-xs text-[var(--hasti-fg-muted)]">
            {locale === "fa" ? "فروشگاه" : "Store"}
          </Link>
        </header>

        <main className="flex-1 p-5 sm:p-8 lg:p-10 max-w-[1400px] w-full mx-auto">
          {/* 1. DASHBOARD */}
          {section === "dashboard" && (
            <div className="space-y-6">
              <PageHeader
                title={dict.admin.dashboard}
                subtitle={
                  locale === "fa"
                    ? "خلاصه عملکرد زنده فروشگاه کیف هستی — محاسبه‌شده از PostgreSQL (واحد پایه IRR / نمایش تومان)"
                    : "Live telemetry calculated directly from PostgreSQL (canonical IRR displayed in Toman)"
                }
                action={
                  <button
                    type="button"
                    onClick={() => void loadDashboard()}
                    className="px-3.5 py-2 text-xs border border-[var(--hasti-border)] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>{locale === "fa" ? "بروزرسانی" : "Refresh"}</span>
                  </button>
                }
              />

              {dash && (dash.kpis.sampleProducts > 0 || dash.kpis.sampleOrdersCount > 0) && (
                <div className="p-3.5 bg-amber-950/35 border border-amber-500/35 text-amber-200 text-xs flex items-start gap-2.5">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>
                    {locale === "fa"
                      ? `شفافیت داده: ${formatLocalizedNumber(dash.kpis.sampleProducts, locale)} محصول و ${formatLocalizedNumber(
                          dash.kpis.sampleOrdersCount,
                          locale
                        )} سفارش اولیه با برچسب SAMPLE به‌عنوان داده‌های نمونه پیش‌نمایش ثبت شده‌اند و می‌توانید آن‌ها را ویرایش یا حذف کنید. درگاه زرین‌پال نیز تا زمان تنظیم ZARINPAL_MERCHANT_ID غیرفعال است.`
                      : `Data transparency: ${dash.kpis.sampleProducts} products and ${dash.kpis.sampleOrdersCount} orders are seeded preview samples labeled SAMPLE (editable/deletable). Zarinpal remains disabled until ZARINPAL_MERCHANT_ID is set.`}
                  </span>
                </div>
              )}

              {/* Quick Customization Launchpad */}
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 text-xs">
                {[
                  {
                    key: "appearance" as SectionKey,
                    icon: Palette,
                    titleFa: "تم، فرم تصاویر و واحد پول",
                    titleEn: "Theme, Shapes & Currency",
                    descFa: "۴ پالت رنگی • مربع/دایره/گنبدی • دلار/تومان • پس‌زمینه‌ها",
                    descEn: "4 palettes • Square/Circle/Dome • USD/Toman • Backgrounds",
                  },
                  {
                    key: "texts" as SectionKey,
                    icon: FileText,
                    titleFa: "ویرایش تمام متن‌های سایت",
                    titleEn: "Edit All Site Texts",
                    descFa: "تیترها، شعارها، آتلیه، درباره ما، تماس و فوتر",
                    descEn: "Hero, pillars, atelier, about, contact & footer copy",
                  },
                  {
                    key: "products" as SectionKey,
                    icon: ShoppingBag,
                    titleFa: "محصولات (حداقل ۳ تصویر)",
                    titleEn: "Products (3+ Images)",
                    descFa: "افزودن/ویرایش نام، قیمت، توضیحات و گالری ۳+ تصویری",
                    descEn: "Add/edit name, price, description & 3+ gallery photos",
                  },
                  {
                    key: "categories" as SectionKey,
                    icon: FolderTree,
                    titleFa: "تغییر تصاویر دسته‌بندی‌ها",
                    titleEn: "Category Images",
                    descFa: "ویرایش تصویر، نام و توضیحات هر دسته‌بندی",
                    descEn: "Update cover image, title & description per category",
                  },
                ].map((card) => {
                  const Icon = card.icon;
                  return (
                    <button
                      key={card.key}
                      type="button"
                      onClick={() => navigateSection(card.key)}
                      className="text-start p-4 hasti-panel-gold hover:border-[var(--hasti-gold)] hover:bg-[color-mix(in_srgb,var(--hasti-gold)_8%,transparent)] transition cursor-pointer space-y-1.5"
                    >
                      <div className="flex items-center gap-2 text-[var(--hasti-gold)] font-medium">
                        <Icon className="w-4 h-4 shrink-0" />
                        <span>{locale === "fa" ? card.titleFa : card.titleEn}</span>
                      </div>
                      <p className="text-[11px] text-[var(--hasti-fg-muted)] leading-relaxed">
                        {locale === "fa" ? card.descFa : card.descEn}
                      </p>
                    </button>
                  );
                })}
              </div>

              {dash && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                    {[
                      {
                        label: locale === "fa" ? "درآمد تأییدشده (پرداخت‌شده)" : "Verified Paid Revenue",
                        value: formatTomanFromRial(dash.kpis.grossRevenueRial, locale),
                        sub: `${formatLocalizedNumber(dash.kpis.paidOrdersCount, locale)} ${
                          locale === "fa" ? "سفارش پرداخت‌شده" : "paid orders"
                        }`,
                      },
                      {
                        label: locale === "fa" ? "کل سفارش‌ها" : "Total Orders",
                        value: formatLocalizedNumber(dash.kpis.totalOrders, locale),
                        sub: `${locale === "fa" ? "در انتظار تأیید:" : "Pending:"} ${formatTomanFromRial(
                          dash.kpis.pendingRevenueRial,
                          locale
                        )}`,
                      },
                      {
                        label: locale === "fa" ? "محصولات کاتالوگ" : "Catalog Products",
                        value: formatLocalizedNumber(dash.kpis.totalProducts, locale),
                        sub: `${formatLocalizedNumber(dash.lowStockProducts.length, locale)} ${
                          locale === "fa" ? "کالای کم‌موجودی" : "low stock"
                        }`,
                      },
                      {
                        label: locale === "fa" ? "مشتریان ثبت‌شده" : "Customers",
                        value: formatLocalizedNumber(dash.kpis.totalCustomers, locale),
                        sub: `${formatLocalizedNumber(dash.kpis.newsletterCount, locale)} ${
                          locale === "fa" ? "عضو خبرنامه" : "newsletter"
                        }`,
                      },
                    ].map((kpi) => (
                      <div
                        key={kpi.label}
                        className="p-5 bg-[var(--hasti-surface)] border border-[var(--hasti-border-subtle)] space-y-2"
                      >
                        <p className="text-[11px] text-[var(--hasti-fg-muted)]">{kpi.label}</p>
                        <p className="text-xl font-medium text-[var(--hasti-gold)] tabular-nums">
                          {kpi.value}
                        </p>
                        <p className="text-[10px] text-[var(--hasti-fg-muted)] tabular-nums">{kpi.sub}</p>
                      </div>
                    ))}
                  </div>

                  {/* 14-Day Revenue Chart + Low Stock */}
                  <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
                    <div className="xl:col-span-8 p-5 bg-[var(--hasti-surface)] border border-[var(--hasti-border-subtle)]">
                      <h2 className="text-xs uppercase tracking-wider text-[var(--hasti-gold)] mb-4">
                        {locale === "fa"
                          ? "روند فروش ۱۴ روز اخیر (تومان)"
                          : "14-Day Paid Revenue (Toman)"}
                      </h2>
                      <div className="h-64 w-full" dir="ltr">
                        <ResponsiveContainer width="100%" height="100%">
                          <AreaChart data={chartSeries}>
                            <defs>
                              <linearGradient id="goldFill" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="#C6A15B" stopOpacity={0.45} />
                                <stop offset="100%" stopColor="#C6A15B" stopOpacity={0.02} />
                              </linearGradient>
                            </defs>
                            <CartesianGrid stroke="rgba(255,255,255,0.06)" strokeDasharray="3 3" />
                            <XAxis dataKey="date" stroke="#A39E93" fontSize={11} />
                            <YAxis
                              stroke="#A39E93"
                              fontSize={10}
                              tickFormatter={(v) => `${Math.round(v / 1_000_000)}M`}
                            />
                            <Tooltip
                              contentStyle={{
                                backgroundColor: "#141414",
                                border: "1px solid rgba(198,161,91,0.4)",
                                color: "#F5F1E9",
                                fontSize: 12,
                              }}
                              formatter={(val) => [
                                `${Number(val ?? 0).toLocaleString("en-US")} Toman`,
                                "Revenue",
                              ]}
                            />
                            <Area
                              type="monotone"
                              dataKey="revenueToman"
                              stroke="#C6A15B"
                              strokeWidth={2}
                              fill="url(#goldFill)"
                            />
                          </AreaChart>
                        </ResponsiveContainer>
                      </div>
                    </div>

                    <div className="xl:col-span-4 p-5 bg-[var(--hasti-surface)] border border-[var(--hasti-border-subtle)] space-y-3">
                      <h2 className="text-xs uppercase tracking-wider text-[var(--hasti-gold)]">
                        {locale === "fa" ? "هشدار کمبود موجودی" : "Low Stock Alerts"}
                      </h2>
                      <ul className="divide-y divide-[var(--hasti-border-subtle)] text-xs">
                        {dash.lowStockProducts.map((p) => (
                          <li key={p.id} className="py-2.5 flex items-center justify-between gap-2">
                            <div className="min-w-0">
                              <p className="truncate text-[var(--hasti-fg)]">
                                {locale === "fa" ? p.nameFa : p.nameEn}
                              </p>
                              <p className="text-[10px] text-[var(--hasti-fg-muted)] font-mono">{p.sku}</p>
                            </div>
                            <span
                              className={`px-2 py-0.5 text-[11px] tabular-nums border ${
                                p.stockQuantity <= 2
                                  ? "border-red-500/40 text-red-300 bg-red-950/50"
                                  : "border-amber-500/40 text-amber-300 bg-amber-950/40"
                              }`}
                            >
                              {formatLocalizedNumber(p.stockQuantity, locale)}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* Recent Orders */}
                  <div className="bg-[var(--hasti-surface)] border border-[var(--hasti-border-subtle)] p-5">
                    <div className="flex items-center justify-between mb-4">
                      <h2 className="text-xs uppercase tracking-wider text-[var(--hasti-gold)]">
                        {locale === "fa" ? "آخرین سفارش‌ها" : "Recent Orders"}
                      </h2>
                      <button
                        type="button"
                        onClick={() => setSection("orders")}
                        className="text-xs text-[var(--hasti-gold)] hover:underline cursor-pointer"
                      >
                        {locale === "fa" ? "مشاهده همه" : "View All"}
                      </button>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs">
                        <thead>
                          <tr className="border-b border-[var(--hasti-border-subtle)] text-[var(--hasti-fg-muted)]">
                            <th className="py-2 text-start">#</th>
                            <th className="py-2 text-start">{locale === "fa" ? "مشتری" : "Customer"}</th>
                            <th className="py-2 text-start">{locale === "fa" ? "وضعیت" : "Status"}</th>
                            <th className="py-2 text-start">{locale === "fa" ? "پرداخت" : "Payment"}</th>
                            <th className="py-2 text-end">{locale === "fa" ? "مبلغ" : "Total"}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[var(--hasti-border-subtle)]">
                          {dash.recentOrders.map((o) => (
                            <tr key={o.id}>
                              <td className="py-2.5 font-mono text-[var(--hasti-gold)]" dir="ltr">
                                {o.orderNumber}
                                {o.isSampleData && (
                                  <span className="ms-1.5 text-[9px] text-amber-300">[SAMPLE]</span>
                                )}
                              </td>
                              <td className="py-2.5">{o.customerName}</td>
                              <td className="py-2.5">
                                <StatusBadge status={o.status} locale={locale} kind="order" />
                              </td>
                              <td className="py-2.5">
                                <StatusBadge status={o.paymentStatus} locale={locale} kind="payment" />
                              </td>
                              <td className="py-2.5 text-end tabular-nums">
                                {formatTomanFromRial(o.totalRial, locale)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </>
              )}
            </div>
          )}

          {/* 1B. APPEARANCE: THEME PALETTES, IMAGE SHAPES, BACKGROUNDS, CURRENCY (TOMAN / USD) */}
          {section === "appearance" && (
            <AdminAppearanceSection locale={locale} notify={showToast} />
          )}

          {/* 1C. ALL SITE TEXTS EDITOR */}
          {section === "texts" && (
            <AdminTextsSection locale={locale} notify={showToast} />
          )}

          {/* 2. PRODUCTS */}
          {section === "products" &&
            (editingProduct !== null ? (
              <AdminProductEditor
                initial={editingProduct === "new" ? null : editingProduct}
                categories={categories}
                locale={locale}
                notify={showToast}
                onCancel={() => setEditingProduct(null)}
                onSaved={() => {
                  setEditingProduct(null);
                  void loadProducts();
                }}
              />
            ) : (
              <div className="space-y-5">
                <PageHeader
                  title={dict.admin.products}
                  subtitle={
                    locale === "fa"
                      ? "ایجاد، ویرایش، گالری تصاویر، موجودی و تنوع محصولات"
                      : "Manage catalog pieces, media galleries, stock, and variations"
                  }
                  action={
                    <button
                      type="button"
                      onClick={() => setEditingProduct("new")}
                      className="btn-gold-luxury px-4 py-2 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{locale === "fa" ? "افزودن محصول" : "New Product"}</span>
                    </button>
                  }
                />

                <input
                  value={prodSearch}
                  onChange={(e) => setProdSearch(e.target.value)}
                  placeholder={dict.admin.search}
                  className="w-full max-w-sm bg-[var(--hasti-surface)] border border-[var(--hasti-border)] px-3.5 py-2 text-xs"
                />

                <div className="bg-[var(--hasti-surface)] border border-[var(--hasti-border-subtle)] overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-[var(--hasti-border)] text-[var(--hasti-fg-muted)]">
                        <th className="p-3 text-start">{locale === "fa" ? "محصول" : "Product"}</th>
                        <th className="p-3 text-start">SKU</th>
                        <th className="p-3 text-start">{locale === "fa" ? "وضعیت" : "Status"}</th>
                        <th className="p-3 text-center">{locale === "fa" ? "موجودی" : "Stock"}</th>
                        <th className="p-3 text-end">{locale === "fa" ? "قیمت (تومان)" : "Price"}</th>
                        <th className="p-3 text-end">{locale === "fa" ? "عملیات" : "Actions"}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--hasti-border-subtle)]">
                      {productsList.map((p) => {
                        const img = p.gallery?.[0]?.url || "/images/bag-aurelia-black.jpg";
                        return (
                          <tr key={p.id} className="hover:bg-[var(--hasti-surface-elevated)]">
                            <td className="p-3 flex items-center gap-3">
                              <img src={img} alt="" className="w-10 h-12 object-cover bg-[#141414]" />
                              <div>
                                <p className="text-[var(--hasti-fg)] font-medium">
                                  {locale === "fa" ? p.nameFa : p.nameEn}
                                  {p.isSampleData && (
                                    <span className="ms-1.5 text-[9px] text-amber-300">[SAMPLE]</span>
                                  )}
                                </p>
                                <p className="text-[10px] text-[var(--hasti-fg-muted)] flex items-center gap-2 mt-0.5">
                                  <span>
                                    {p.productType === "variable"
                                      ? `${p.variations?.length ?? 0} تنوع`
                                      : "ساده"}
                                  </span>
                                  <span
                                    className={
                                      (p.gallery?.length ?? 0) >= 3
                                        ? "text-emerald-400"
                                        : "text-amber-300"
                                    }
                                  >
                                    • {formatLocalizedNumber(p.gallery?.length ?? 0, locale)}{" "}
                                    {locale === "fa" ? "تصویر" : "imgs"}
                                  </span>
                                </p>
                              </div>
                            </td>
                            <td className="p-3 font-mono text-[11px]" dir="ltr">{p.sku}</td>
                            <td className="p-3">
                              <StatusBadge status={p.status} locale={locale} kind="generic" />
                            </td>
                            <td className="p-3 text-center tabular-nums">
                              {formatLocalizedNumber(p.stockQuantity, locale)}
                            </td>
                            <td className="p-3 text-end tabular-nums text-[var(--hasti-gold)]">
                              {formatTomanFromRial(p.salePriceRial ?? p.regularPriceRial, locale)}
                            </td>
                            <td className="p-3 text-end whitespace-nowrap space-x-2 space-x-reverse">
                              <button
                                type="button"
                                onClick={() => setEditingProduct(p)}
                                className="px-2.5 py-1 border border-[var(--hasti-gold)]/50 text-[var(--hasti-gold)] inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Edit3 className="w-3 h-3" />
                                <span>{dict.admin.edit}</span>
                              </button>
                              <button
                                type="button"
                                onClick={async () => {
                                  if (!confirm(locale === "fa" ? "حذف این محصول؟" : "Delete product?")) return;
                                  await fetch(`/api/admin/products/${p.id}`, { method: "DELETE" });
                                  showToast(locale === "fa" ? "حذف شد" : "Deleted", "gold");
                                  void loadProducts();
                                }}
                                className="p-1 text-red-400 hover:underline cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5 inline" />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}

          {/* 3. CATEGORIES (Full Create + Edit Image / Name / Description + Delete) */}
          {section === "categories" && (
            <div className="space-y-6">
              <PageHeader
                title={dict.admin.categories}
                subtitle={
                  locale === "fa"
                    ? "تغییر تصویر، نام و توضیحات دسته‌بندی‌های موجود یا افزودن دسته‌بندی جدید"
                    : "Edit existing category images, titles & descriptions, or add new categories"
                }
              />

              {editingCat && (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const res = await fetch("/api/admin/categories", {
                      method: "PATCH",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify(editingCat),
                    });
                    if (res.ok) {
                      showToast(
                        locale === "fa"
                          ? "تصویر و اطلاعات دسته‌بندی ذخیره شد."
                          : "Category updated successfully.",
                        "success"
                      );
                      setEditingCat(null);
                      void loadCategories();
                    } else showToast("خطا در ویرایش دسته‌بندی", "error");
                  }}
                  className="p-6 hasti-panel-gold space-y-4 text-xs"
                >
                  <div className="flex items-center justify-between pb-3 border-b border-[var(--hasti-border-subtle)]">
                    <h3 className="text-sm font-medium text-[var(--hasti-gold)]">
                      {locale === "fa"
                        ? `ویرایش دسته‌بندی: ${editingCat.nameFa}`
                        : `Edit Category: ${editingCat.nameEn}`}
                    </h3>
                    <button
                      type="button"
                      onClick={() => setEditingCat(null)}
                      className="text-[var(--hasti-fg-muted)] hover:text-[var(--hasti-fg)] cursor-pointer"
                    >
                      {dict.admin.cancel}
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
                    <div className="md:col-span-3">
                      <div className="hasti-img-frame-cat bg-[#141414] border border-[var(--hasti-border)]">
                        {editingCat.imageUrl && (
                          <img
                            src={editingCat.imageUrl}
                            alt={editingCat.nameEn}
                            className="w-full h-full object-cover"
                          />
                        )}
                      </div>
                    </div>

                    <div className="md:col-span-9 space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                          <label className="hasti-label">نام فارسی *</label>
                          <input
                            required
                            value={editingCat.nameFa}
                            onChange={(e) =>
                              setEditingCat({ ...editingCat, nameFa: e.target.value })
                            }
                            className="hasti-field"
                          />
                        </div>
                        <div>
                          <label className="hasti-label">Name EN *</label>
                          <input
                            required
                            dir="ltr"
                            value={editingCat.nameEn}
                            onChange={(e) =>
                              setEditingCat({ ...editingCat, nameEn: e.target.value })
                            }
                            className="hasti-field"
                          />
                        </div>
                        <div>
                          <label className="hasti-label">Slug *</label>
                          <input
                            required
                            dir="ltr"
                            pattern="[a-z0-9-]+"
                            value={editingCat.slug}
                            onChange={(e) =>
                              setEditingCat({
                                ...editingCat,
                                slug: e.target.value.toLowerCase(),
                              })
                            }
                            className="hasti-field font-mono"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="hasti-label">توضیح فارسی</label>
                          <input
                            value={editingCat.descriptionFa}
                            onChange={(e) =>
                              setEditingCat({ ...editingCat, descriptionFa: e.target.value })
                            }
                            className="hasti-field"
                          />
                        </div>
                        <div>
                          <label className="hasti-label">Description EN</label>
                          <input
                            dir="ltr"
                            value={editingCat.descriptionEn}
                            onChange={(e) =>
                              setEditingCat({ ...editingCat, descriptionEn: e.target.value })
                            }
                            className="hasti-field"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="hasti-label">
                          {locale === "fa" ? "آدرس تصویر دسته‌بندی" : "Category Image URL"}
                        </label>
                        <input
                          dir="ltr"
                          value={editingCat.imageUrl}
                          onChange={(e) =>
                            setEditingCat({ ...editingCat, imageUrl: e.target.value })
                          }
                          className="hasti-field font-mono text-[11px]"
                        />
                      </div>

                      <MediaUploader
                        compact
                        locale={locale}
                        selectedUrls={editingCat.imageUrl ? [editingCat.imageUrl] : []}
                        onSelectUrl={(url) => setEditingCat({ ...editingCat, imageUrl: url })}
                      />

                      <div className="flex items-center gap-3 pt-2">
                        <button
                          type="submit"
                          className="btn-gold-luxury px-6 py-2.5 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Save className="w-3.5 h-3.5" />
                          <span>{locale === "fa" ? "ذخیره تغییرات دسته‌بندی" : "Save Category"}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingCat(null)}
                          className="px-4 py-2.5 text-xs border border-[var(--hasti-border-subtle)] cursor-pointer"
                        >
                          {dict.admin.cancel}
                        </button>
                      </div>
                    </div>
                  </div>
                </form>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {categories.map((c) => (
                  <div
                    key={c.id}
                    className="hasti-panel overflow-hidden flex flex-col justify-between"
                  >
                    <div className="hasti-img-frame-wrap">
                      <div className="hasti-img-frame-cat bg-[#141414]">
                        {c.imageUrl && (
                          <img src={c.imageUrl} alt={c.nameEn} className="w-full h-full object-cover" />
                        )}
                      </div>
                    </div>
                    <div className="p-4 space-y-3 text-xs">
                      <div>
                        <p className="text-[var(--hasti-fg)] font-medium">{c.nameFa}</p>
                        <p className="text-[10px] text-[var(--hasti-fg-muted)]">
                          {c.nameEn} ({c.slug})
                        </p>
                      </div>
                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--hasti-border-subtle)]">
                        <button
                          type="button"
                          onClick={() =>
                            setEditingCat({
                              id: c.id,
                              slug: c.slug,
                              nameFa: c.nameFa,
                              nameEn: c.nameEn,
                              descriptionFa: c.descriptionFa || "",
                              descriptionEn: c.descriptionEn || "",
                              imageUrl: c.imageUrl || "/images/bag-aurelia-black.jpg",
                              sortOrder: c.sortOrder,
                              isActive: c.isActive,
                            })
                          }
                          className="px-3 py-1.5 hasti-btn-outline inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Edit3 className="w-3 h-3" />
                          <span>{locale === "fa" ? "تغییر تصویر / ویرایش" : "Edit"}</span>
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            if (!confirm(locale === "fa" ? "حذف این دسته‌بندی؟" : "Delete category?"))
                              return;
                            await fetch(`/api/admin/categories?id=${c.id}`, { method: "DELETE" });
                            void loadCategories();
                          }}
                          className="text-red-400 p-1.5 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const res = await fetch("/api/admin/categories", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      slug: catSlug,
                      nameFa: catNameFa,
                      nameEn: catNameEn,
                      descriptionFa: catDescFa,
                      imageUrl: catImg,
                      sortOrder: categories.length + 1,
                      isActive: true,
                    }),
                  });
                  if (res.ok) {
                    setCatSlug("");
                    setCatNameFa("");
                    setCatNameEn("");
                    setCatDescFa("");
                    showToast(dict.common.successSaved, "success");
                    void loadCategories();
                  } else showToast("خطا در ایجاد دسته‌بندی", "error");
                }}
                className="p-5 hasti-panel-gold space-y-4 text-xs"
              >
                <h3 className="text-[var(--hasti-gold)] font-medium">
                  {locale === "fa" ? "افزودن دسته‌بندی جدید" : "Add New Category"}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <input
                    required
                    value={catNameFa}
                    onChange={(e) => setCatNameFa(e.target.value)}
                    placeholder="نام فارسی *"
                    className="hasti-field"
                  />
                  <input
                    required
                    dir="ltr"
                    value={catNameEn}
                    onChange={(e) => setCatNameEn(e.target.value)}
                    placeholder="Name EN *"
                    className="hasti-field"
                  />
                  <input
                    required
                    dir="ltr"
                    pattern="[a-z0-9-]+"
                    value={catSlug}
                    onChange={(e) => setCatSlug(e.target.value.toLowerCase())}
                    placeholder="slug (e.g. evening-bags) *"
                    className="hasti-field font-mono"
                  />
                  <input
                    value={catDescFa}
                    onChange={(e) => setCatDescFa(e.target.value)}
                    placeholder="توضیح کوتاه (اختیاری)"
                    className="hasti-field"
                  />
                </div>
                <div className="flex items-center gap-3">
                  {catImg && (
                    <img
                      src={catImg}
                      alt=""
                      className="w-12 h-14 object-cover border border-[var(--hasti-border)]"
                    />
                  )}
                  <MediaUploader
                    compact
                    locale={locale}
                    selectedUrls={[catImg]}
                    onSelectUrl={setCatImg}
                  />
                </div>
                <button
                  type="submit"
                  className="btn-gold-luxury px-5 py-2 text-xs font-medium cursor-pointer inline-flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{dict.admin.create}</span>
                </button>
              </form>
            </div>
          )}

          {/* 4. ATTRIBUTES & TERMS */}
          {section === "attributes" && (
            <div className="space-y-6">
              <PageHeader title={dict.admin.attributes} />
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const res = await fetch("/api/admin/attributes", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ kind: "attribute", slug: attrSlug, nameFa: attrFa, nameEn: attrEn, type: "select" }),
                  });
                  if (res.ok) {
                    setAttrSlug("");
                    setAttrFa("");
                    setAttrEn("");
                    void loadAttributes();
                  }
                }}
                className="p-4 bg-[var(--hasti-surface)] border border-[var(--hasti-border)] flex flex-wrap gap-3 text-xs"
              >
                <input required value={attrFa} onChange={(e) => setAttrFa(e.target.value)} placeholder="نام ویژگی (مثلاً نوع چرم)" className="bg-[var(--hasti-input-bg)] border border-[var(--hasti-border)] px-3 py-2" />
                <input required dir="ltr" value={attrEn} onChange={(e) => setAttrEn(e.target.value)} placeholder="Name EN" className="bg-[var(--hasti-input-bg)] border border-[var(--hasti-border)] px-3 py-2" />
                <input required dir="ltr" value={attrSlug} onChange={(e) => setAttrSlug(e.target.value.toLowerCase())} placeholder="slug" className="bg-[var(--hasti-input-bg)] border border-[var(--hasti-border)] px-3 py-2 font-mono" />
                <button type="submit" className="btn-gold-luxury px-5 py-2 text-xs font-medium cursor-pointer">
                  {dict.admin.create}
                </button>
              </form>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {attributes.map((a) => {
                  const td = termDrafts[a.id] ?? { slug: "", fa: "", en: "", hex: "#C6A15B" };
                  return (
                    <div key={a.id} className="p-5 bg-[var(--hasti-surface)] border border-[var(--hasti-border-subtle)] space-y-4 text-xs">
                      <div className="flex items-center justify-between">
                        <div>
                          <strong className="text-[var(--hasti-gold)]">{a.nameFa}</strong> — {a.nameEn} ({a.slug})
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            await fetch(`/api/admin/attributes?kind=attribute&id=${a.id}`, { method: "DELETE" });
                            void loadAttributes();
                          }}
                          className="text-red-400 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {a.terms.map((t) => (
                          <span key={t.id} className="inline-flex items-center gap-1.5 px-2.5 py-1 border border-[var(--hasti-border-subtle)] bg-[var(--hasti-input-bg)]">
                            {t.swatchHex && <span className="w-3 h-3 rounded-full" style={{ backgroundColor: t.swatchHex }} />}
                            <span>{locale === "fa" ? t.nameFa : t.nameEn}</span>
                            <button
                              type="button"
                              onClick={async () => {
                                await fetch(`/api/admin/attributes?kind=term&id=${t.id}`, { method: "DELETE" });
                                void loadAttributes();
                              }}
                              className="text-red-400 ms-1 cursor-pointer"
                            >
                              ×
                            </button>
                          </span>
                        ))}
                      </div>
                      <div className="flex flex-wrap gap-2 pt-2 border-t border-[var(--hasti-border-subtle)]">
                        <input value={td.fa} onChange={(e) => setTermDrafts((p) => ({ ...p, [a.id]: { ...td, fa: e.target.value } }))} placeholder="مقدار فارسی" className="w-28 bg-[var(--hasti-input-bg)] border border-[var(--hasti-border)] px-2 py-1" />
                        <input dir="ltr" value={td.en} onChange={(e) => setTermDrafts((p) => ({ ...p, [a.id]: { ...td, en: e.target.value } }))} placeholder="EN" className="w-24 bg-[var(--hasti-input-bg)] border border-[var(--hasti-border)] px-2 py-1" />
                        <input dir="ltr" value={td.slug} onChange={(e) => setTermDrafts((p) => ({ ...p, [a.id]: { ...td, slug: e.target.value.toLowerCase() } }))} placeholder="slug" className="w-24 bg-[var(--hasti-input-bg)] border border-[var(--hasti-border)] px-2 py-1 font-mono" />
                        <button
                          type="button"
                          onClick={async () => {
                            if (!td.slug || !td.fa) return;
                            await fetch("/api/admin/attributes", {
                              method: "POST",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify({
                                kind: "term",
                                attributeId: a.id,
                                slug: td.slug,
                                nameFa: td.fa,
                                nameEn: td.en || td.fa,
                                swatchHex: a.type === "color" ? td.hex : null,
                              }),
                            });
                            setTermDrafts((p) => ({ ...p, [a.id]: { slug: "", fa: "", en: "", hex: "#C6A15B" } }));
                            void loadAttributes();
                          }}
                          className="px-3 py-1 border border-[var(--hasti-gold)] text-[var(--hasti-gold)] cursor-pointer"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 5. ORDERS */}
          {section === "orders" && <AdminOrdersSection locale={locale} notify={showToast} />}

          {/* 6. CUSTOMERS */}
          {section === "customers" && (
            <div className="space-y-5">
              <PageHeader title={dict.admin.customers} />
              <div className="bg-[var(--hasti-surface)] border border-[var(--hasti-border-subtle)] overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-[var(--hasti-border)] text-[var(--hasti-fg-muted)]">
                      <th className="p-3 text-start">{locale === "fa" ? "نام" : "Name"}</th>
                      <th className="p-3 text-start">{locale === "fa" ? "ایمیل / تماس" : "Contact"}</th>
                      <th className="p-3 text-center">{locale === "fa" ? "سفارش‌ها" : "Orders"}</th>
                      <th className="p-3 text-end">{locale === "fa" ? "مجموع خرید" : "Total Spent"}</th>
                      <th className="p-3 text-start">{locale === "fa" ? "یادداشت مدیر" : "Notes"}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--hasti-border-subtle)]">
                    {customers.map((c) => (
                      <tr key={c.id}>
                        <td className="p-3 font-medium">{c.fullName}</td>
                        <td className="p-3">
                          <p>{c.email}</p>
                          <p className="text-[10px] text-[var(--hasti-fg-muted)]">{c.phone || "—"}</p>
                        </td>
                        <td className="p-3 text-center tabular-nums">{formatLocalizedNumber(c.totalOrders, locale)}</td>
                        <td className="p-3 text-end tabular-nums text-[var(--hasti-gold)]">
                          {formatTomanFromRial(c.totalSpentRial, locale)}
                        </td>
                        <td className="p-3">
                          <input
                            defaultValue={c.notes || ""}
                            onBlur={async (e) => {
                              await fetch("/api/admin/customers", {
                                method: "PATCH",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({ id: c.id, notes: e.target.value }),
                              });
                              showToast(dict.common.successSaved, "gold");
                            }}
                            placeholder="یادداشت..."
                            className="w-full bg-[var(--hasti-input-bg)] border border-[var(--hasti-border-subtle)] px-2 py-1 text-[11px]"
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 7. COUPONS */}
          {section === "coupons" && (
            <div className="space-y-6">
              <PageHeader title={dict.admin.coupons} />
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const res = await fetch("/api/admin/coupons", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      code: cpCode,
                      discountType: cpType,
                      amountValue: cpAmount ?? 10,
                      minOrderToman: cpMinToman ?? 0,
                      descriptionFa: cpDescFa,
                      isActive: true,
                    }),
                  });
                  if (res.ok) {
                    setCpCode("");
                    setCpDescFa("");
                    showToast(dict.common.successSaved, "success");
                    void loadCoupons();
                  } else showToast("خطا در ایجاد کوپن", "error");
                }}
                className="p-5 bg-[var(--hasti-surface)] border border-[var(--hasti-border)] grid grid-cols-1 sm:grid-cols-5 gap-3 text-xs items-end"
              >
                <div>
                  <label className="block text-[10px] text-[var(--hasti-fg-muted)] mb-1">کد تخفیف *</label>
                  <input required dir="ltr" value={cpCode} onChange={(e) => setCpCode(e.target.value.toUpperCase())} placeholder="VIP15" className="w-full bg-[var(--hasti-input-bg)] border border-[var(--hasti-border)] px-3 py-2 font-mono" />
                </div>
                <div>
                  <label className="block text-[10px] text-[var(--hasti-fg-muted)] mb-1">نوع</label>
                  <select value={cpType} onChange={(e) => setCpType(e.target.value as "percent" | "fixed_rial")} className="w-full bg-[var(--hasti-input-bg)] border border-[var(--hasti-border)] px-3 py-2">
                    <option value="percent">درصدی (٪)</option>
                    <option value="fixed_rial">مبلغ ثابت (تومان)</option>
                  </select>
                </div>
                {cpType === "percent" ? (
                  <div>
                    <label className="block text-[10px] text-[var(--hasti-fg-muted)] mb-1">درصد (۱ تا ۱۰۰)</label>
                    <input type="number" min={1} max={100} value={cpAmount ?? 10} onChange={(e) => setCpAmount(Number(e.target.value))} className="w-full bg-[var(--hasti-input-bg)] border border-[var(--hasti-border)] px-3 py-2 tabular-nums" />
                  </div>
                ) : (
                  <MoneyInput label="مبلغ تخفیف" valueToman={cpAmount} onChangeToman={setCpAmount} locale={locale} required />
                )}
                <MoneyInput label="حداقل خرید" valueToman={cpMinToman} onChangeToman={setCpMinToman} locale={locale} />
                <button type="submit" className="btn-gold-luxury py-2 px-4 text-xs font-medium cursor-pointer h-[34px]">
                  {dict.admin.create}
                </button>
              </form>

              <div className="bg-[var(--hasti-surface)] border border-[var(--hasti-border-subtle)] overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-[var(--hasti-border)] text-[var(--hasti-fg-muted)]">
                      <th className="p-3 text-start">کد</th>
                      <th className="p-3 text-start">مقدار</th>
                      <th className="p-3 text-start">حداقل سفارش</th>
                      <th className="p-3 text-center">مصرف</th>
                      <th className="p-3 text-start">وضعیت</th>
                      <th className="p-3 text-end">حذف</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--hasti-border-subtle)]">
                    {coupons.map((c) => (
                      <tr key={c.id}>
                        <td className="p-3 font-mono text-[var(--hasti-gold)]">{c.code}</td>
                        <td className="p-3 tabular-nums">
                          {c.discountType === "percent"
                            ? `${formatLocalizedNumber(c.amount, locale)}٪`
                            : formatTomanFromRial(c.amount, locale)}
                        </td>
                        <td className="p-3 tabular-nums">{formatTomanFromRial(c.minOrderRial, locale)}</td>
                        <td className="p-3 text-center tabular-nums">
                          {formatLocalizedNumber(c.usageCount, locale)} / {c.usageLimit ?? "∞"}
                        </td>
                        <td className="p-3">
                          <button
                            type="button"
                            onClick={async () => {
                              await fetch("/api/admin/coupons", {
                                method: "PATCH",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({ id: c.id, isActive: !c.isActive }),
                              });
                              void loadCoupons();
                            }}
                            className={`px-2.5 py-0.5 border text-[11px] cursor-pointer ${
                              c.isActive ? "border-emerald-500/40 text-emerald-300" : "border-stone-600 text-stone-400"
                            }`}
                          >
                            {c.isActive ? "فعال" : "غیرفعال"}
                          </button>
                        </td>
                        <td className="p-3 text-end">
                          <button
                            type="button"
                            onClick={async () => {
                              await fetch(`/api/admin/coupons?id=${c.id}`, { method: "DELETE" });
                              void loadCoupons();
                            }}
                            className="text-red-400 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5 inline" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 8. REVIEWS */}
          {section === "reviews" && (
            <div className="space-y-5">
              <PageHeader title={dict.admin.reviews} />
              {reviews.length === 0 ? (
                <EmptyState title="دیدگاهی ثبت نشده است" />
              ) : (
                <div className="space-y-3">
                  {reviews.map((r) => (
                    <div key={r.id} className="p-5 bg-[var(--hasti-surface)] border border-[var(--hasti-border-subtle)] text-xs space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <strong className="text-[var(--hasti-gold)]">{locale === "fa" ? r.productNameFa : r.productNameEn}</strong>
                          <span>• {r.authorName} ({r.authorEmail})</span>
                          <span className="inline-flex items-center gap-0.5 text-[var(--hasti-gold)]">
                            <Star className="w-3 h-3 fill-current" /> {r.rating}
                          </span>
                        </div>
                        <StatusBadge status={r.status} locale={locale} kind="generic" />
                      </div>
                      <p className="text-[var(--hasti-fg)]">{r.comment}</p>
                      <div className="flex flex-wrap items-center gap-2 pt-2">
                        <button
                          type="button"
                          onClick={async () => {
                            await fetch("/api/admin/reviews", {
                              method: "PATCH",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify({ id: r.id, status: "approved" }),
                            });
                            void loadReviews();
                          }}
                          className="px-3 py-1 border border-emerald-500/40 text-emerald-300 cursor-pointer"
                        >
                          تأیید و انتشار
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await fetch("/api/admin/reviews", {
                              method: "PATCH",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify({ id: r.id, status: "rejected" }),
                            });
                            void loadReviews();
                          }}
                          className="px-3 py-1 border border-amber-500/40 text-amber-300 cursor-pointer"
                        >
                          رد دیدگاه
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await fetch(`/api/admin/reviews?id=${r.id}`, { method: "DELETE" });
                            void loadReviews();
                          }}
                          className="px-3 py-1 text-red-400 cursor-pointer"
                        >
                          حذف
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 9. REPORTS */}
          {section === "reports" && dash && (
            <div className="space-y-6">
              <PageHeader title={dict.admin.reports} />
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                <div className="p-5 bg-[var(--hasti-surface)] border border-[var(--hasti-border-subtle)]">
                  <p className="text-[var(--hasti-fg-muted)]">میانگین سبد خرید (AOV)</p>
                  <p className="text-lg text-[var(--hasti-gold)] font-medium mt-1 tabular-nums">
                    {formatTomanFromRial(dash.kpis.avgOrderValueRial, locale)}
                  </p>
                </div>
                <div className="p-5 bg-[var(--hasti-surface)] border border-[var(--hasti-border-subtle)]">
                  <p className="text-[var(--hasti-fg-muted)]">مجموع تخفیف‌های اعمال‌شده</p>
                  <p className="text-lg text-emerald-300 font-medium mt-1 tabular-nums">
                    {formatTomanFromRial(dash.kpis.totalDiscountRial, locale)}
                  </p>
                </div>
                <div className="p-5 bg-[var(--hasti-surface)] border border-[var(--hasti-border-subtle)]">
                  <p className="text-[var(--hasti-fg-muted)]">نرخ تکمیل پرداخت</p>
                  <p className="text-lg text-[var(--hasti-fg)] font-medium mt-1 tabular-nums">
                    {dash.kpis.totalOrders > 0
                      ? `${Math.round((dash.kpis.paidOrdersCount / dash.kpis.totalOrders) * 100)}٪`
                      : "۰٪"}
                  </p>
                </div>
              </div>

              <div className="p-5 bg-[var(--hasti-surface)] border border-[var(--hasti-border-subtle)]">
                <h2 className="text-xs uppercase tracking-wider text-[var(--hasti-gold)] mb-4">
                  تعداد سفارش روزانه (۱۴ روز اخیر)
                </h2>
                <div className="h-60" dir="ltr">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartSeries}>
                      <CartesianGrid stroke="rgba(255,255,255,0.06)" />
                      <XAxis dataKey="date" stroke="#A39E93" fontSize={11} />
                      <YAxis allowDecimals={false} stroke="#A39E93" fontSize={11} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "#141414",
                          border: "1px solid rgba(198,161,91,0.4)",
                          color: "#F5F1E9",
                        }}
                      />
                      <Bar dataKey="ordersCount" fill="#C6A15B" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="p-5 bg-[var(--hasti-surface)] border border-[var(--hasti-border-subtle)]">
                <h2 className="text-xs uppercase tracking-wider text-[var(--hasti-gold)] mb-3">
                  پرفروش‌ترین محصولات
                </h2>
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-[var(--hasti-border-subtle)] text-[var(--hasti-fg-muted)]">
                      <th className="py-2 text-start">محصول</th>
                      <th className="py-2 text-center">تعداد فروش</th>
                      <th className="py-2 text-end">درآمد</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--hasti-border-subtle)]">
                    {dash.topProducts.map((tp) => (
                      <tr key={tp.productId}>
                        <td className="py-2.5">{locale === "fa" ? tp.nameFa : tp.nameEn}</td>
                        <td className="py-2.5 text-center tabular-nums">{formatLocalizedNumber(tp.units, locale)}</td>
                        <td className="py-2.5 text-end tabular-nums text-[var(--hasti-gold)]">
                          {formatTomanFromRial(tp.revenueRial, locale)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 10. SETTINGS */}
          {section === "settings" && <AdminSettingsSection locale={locale} notify={showToast} />}

          {/* 11. WEBHOOKS */}
          {section === "webhooks" && <AdminWebhooksSection locale={locale} notify={showToast} />}

          {/* 12. SYSTEM STATUS, MESSAGES, EMAIL LOGS & AUDIT LOGS */}
          {section === "status" && statusData && (
            <div className="space-y-6">
              <PageHeader
                title={dict.admin.status}
                subtitle="وضعیت پایگاه داده، سرویس‌های خارجی، پیام‌های تماس، ایمیل‌های ثبت‌شده و لاگ امنیتی"
                action={
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await fetch("/api/admin/status", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ action: "prune_expired" }),
                      });
                      const d = await res.json();
                      showToast(d.message || "Done", "success");
                      void loadStatus();
                    }}
                    className="px-4 py-2 text-xs border border-[var(--hasti-gold)] text-[var(--hasti-gold)] cursor-pointer"
                  >
                    پاک‌سازی نشست‌ها و سبدهای منقضی
                  </button>
                }
              />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="p-5 bg-[var(--hasti-surface)] border border-[var(--hasti-border-subtle)] space-y-2">
                  <h3 className="text-[var(--hasti-gold)] uppercase tracking-wider">سلامت و محیط اجرا</h3>
                  <p>موتور اجرا: {statusData.health.runtime}</p>
                  <p>پایگاه داده: <span className="text-emerald-300">متصل ({statusData.health.databaseEngine})</span></p>
                  <p>واحد ارزی: {statusData.health.canonicalCurrency}</p>
                  <p>SMTP خارجی: {statusData.health.smtpConfigured ? "متصل" : "غیرفعال (ثبت محلی در EmailLog)"}</p>
                  <p>فایل ZIP مرجع پیوست‌شده: <span className="text-amber-300">در محیط مخزن یافت نشد</span></p>
                </div>

                <div className="p-5 bg-[var(--hasti-surface)] border border-[var(--hasti-border-subtle)] space-y-2">
                  <h3 className="text-[var(--hasti-gold)] uppercase tracking-wider">آمار رکوردها</h3>
                  <div className="grid grid-cols-3 gap-2 pt-1">
                    {Object.entries(statusData.health.counts).map(([k, v]) => (
                      <div key={k} className="p-2.5 bg-[var(--hasti-input-bg)] border border-[var(--hasti-border-subtle)]">
                        <p className="text-[10px] text-[var(--hasti-fg-muted)]">{k}</p>
                        <p className="text-base text-[var(--hasti-gold)] tabular-nums">{v}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Contact Messages */}
              <div className="p-5 bg-[var(--hasti-surface)] border border-[var(--hasti-border-subtle)] space-y-3 text-xs">
                <h3 className="text-[var(--hasti-gold)] uppercase tracking-wider flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5" />
                  <span>پیام‌های تماس با ما ({statusData.contactMessages.length})</span>
                </h3>
                {statusData.contactMessages.length === 0 ? (
                  <p className="text-[var(--hasti-fg-muted)]">پیامی وجود ندارد.</p>
                ) : (
                  <div className="divide-y divide-[var(--hasti-border-subtle)]">
                    {statusData.contactMessages.map((m) => (
                      <div key={m.id} className="py-3 space-y-1">
                        <div className="flex justify-between">
                          <strong>{m.subject} — {m.name} ({m.email})</strong>
                          <StatusBadge status={m.status} locale={locale} kind="generic" />
                        </div>
                        <p className="text-[var(--hasti-fg-muted)]">{m.message}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Email Logs & Audit Logs */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 text-[11px]">
                <div className="p-5 bg-[var(--hasti-surface)] border border-[var(--hasti-border-subtle)] space-y-2 max-h-80 overflow-y-auto">
                  <h3 className="text-xs text-[var(--hasti-gold)] uppercase tracking-wider">لاگ ایمیل‌ها (EmailLog)</h3>
                  {statusData.emailLogs.map((e) => (
                    <div key={e.id} className="py-2 border-b border-[var(--hasti-border-subtle)]">
                      <p className="text-[var(--hasti-fg)]">{e.subject}</p>
                      <p className="text-[var(--hasti-fg-muted)]">{e.recipient} • {e.templateCode} • {e.status}</p>
                    </div>
                  ))}
                </div>
                <div className="p-5 bg-[var(--hasti-surface)] border border-[var(--hasti-border-subtle)] space-y-2 max-h-80 overflow-y-auto">
                  <h3 className="text-xs text-[var(--hasti-gold)] uppercase tracking-wider">لاگ رویدادهای امنیتی (AuditLog)</h3>
                  {statusData.auditLogs.map((a) => (
                    <div key={a.id} className="py-2 border-b border-[var(--hasti-border-subtle)] flex justify-between gap-2">
                      <span><strong className="text-[var(--hasti-gold)]">{a.action}</strong> — {a.actorEmail || "guest"}</span>
                      <span className="text-[var(--hasti-fg-muted)] font-mono">{a.ipAddress}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
