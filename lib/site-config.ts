export type ThemePaletteId =
  | "gold-black"
  | "cobalt-black"
  | "crimson-black"
  | "pink-black";

export type ImageShapeId = "square" | "circle" | "arch";

export type DisplayCurrencyId = "TOMAN" | "USD";

export interface SiteAppearanceConfig {
  themePalette: ThemePaletteId;
  imageShape: ImageShapeId;
  displayCurrency: DisplayCurrencyId;
  usdRateToman: number;
  heroBgUrl: string;
  atelierBgUrl: string;
  siteBgImageUrl: string;
  siteBgOpacity: number; // 0 to 40 (%)
  shopBannerUrl: string;
  newsletterBgUrl: string;
}

export const DEFAULT_APPEARANCE: SiteAppearanceConfig = {
  themePalette: "gold-black",
  imageShape: "square",
  displayCurrency: "TOMAN",
  usdRateToman: 85000,
  heroBgUrl: "/images/hero-campaign.jpg",
  atelierBgUrl: "/images/atelier-craft.jpg",
  siteBgImageUrl: "",
  siteBgOpacity: 12,
  shopBannerUrl: "",
  newsletterBgUrl: "",
};

export interface PaletteMeta {
  id: ThemePaletteId;
  nameFa: string;
  nameEn: string;
  descFa: string;
  descEn: string;
  bgHex: string;
  surfaceHex: string;
  accentHex: string;
  highlightHex: string;
  accentFgHex: string;
}

export const THEME_PALETTES: PaletteMeta[] = [
  {
    id: "gold-black",
    nameFa: "طلایی و مشکی",
    nameEn: "Gold & Matte Black",
    descFa: "پالت کلاسیک و امضای اصلی کیف هستی — مشکی مات با طلایی شامپاینی",
    descEn: "Signature matte obsidian paired with brushed champagne gold",
    bgHex: "#080808",
    surfaceHex: "#141414",
    accentHex: "#C6A15B",
    highlightHex: "#E5D0A0",
    accentFgHex: "#080808",
  },
  {
    id: "cobalt-black",
    nameFa: "آبی کاربنی و مشکی",
    nameEn: "Cobalt Blue & Black",
    descFa: "ترکیب مشکی شبانه با آبی کاربنی سلطنتی و درخشش یاقوتی",
    descEn: "Deep midnight black accented with royal cobalt sapphire blue",
    bgHex: "#06080F",
    surfaceHex: "#0D1322",
    accentHex: "#2563EB",
    highlightHex: "#7FB0FF",
    accentFgHex: "#FFFFFF",
  },
  {
    id: "crimson-black",
    nameFa: "قرمز جیگری و مشکی",
    nameEn: "Oxblood Crimson & Black",
    descFa: "مشکی مخملی همراه با قرمز جیگری (شرابی) اشرافی و رزگلد ملایم",
    descEn: "Velvet noir accented with rich oxblood burgundy crimson",
    bgHex: "#0A0506",
    surfaceHex: "#170B0E",
    accentHex: "#9F1D32",
    highlightHex: "#E88B99",
    accentFgHex: "#FAF5F5",
  },
  {
    id: "pink-black",
    nameFa: "صورتی و مشکی",
    nameEn: "Luxe Rose Pink & Black",
    descFa: "تضاد مدرن مشکی عمیق با صورتی رز لوکس و پاستلی شامپاینی",
    descEn: "Modern deep black contrasted with couture rose-blush pink",
    bgHex: "#0A0609",
    surfaceHex: "#170F15",
    accentHex: "#D96696",
    highlightHex: "#F5B8D1",
    accentFgHex: "#0A0609",
  },
];

export const IMAGE_SHAPES: Array<{
  id: ImageShapeId;
  nameFa: string;
  nameEn: string;
  descFa: string;
  descEn: string;
}> = [
  {
    id: "square",
    nameFa: "مربعی / کلاسیک",
    nameEn: "Square / Classic",
    descFa: "قاب صاف با لبه‌های دقیق معماری (کلاسیک لوکس)",
    descEn: "Sharp architectural edges with classic proportions",
  },
  {
    id: "circle",
    nameFa: "دایره‌ای",
    nameEn: "Circular",
    descFa: "نمایش تصاویر محصولات و دسته‌بندی‌ها در قاب کاملاً دایره‌ای",
    descEn: "Full circular gallery frames for a sculptural boutique feel",
  },
  {
    id: "arch",
    nameFa: "گنبدی شکل (طاقی)",
    nameEn: "Arched / Dome",
    descFa: "قاب گنبدی با قوس بالایی الهام‌گرفته از معماری اصیل",
    descEn: "Signature domed arch silhouette inspired by heritage vaults",
  },
];

export function isValidPalette(val: unknown): val is ThemePaletteId {
  return (
    val === "gold-black" ||
    val === "cobalt-black" ||
    val === "crimson-black" ||
    val === "pink-black"
  );
}

export function isValidImageShape(val: unknown): val is ImageShapeId {
  return val === "square" || val === "circle" || val === "arch";
}

export function isValidDisplayCurrency(val: unknown): val is DisplayCurrencyId {
  return val === "TOMAN" || val === "USD";
}

export interface EditableTextFieldDef {
  key: string;
  labelFa: string;
  labelEn: string;
  multiline?: boolean;
  defaultFa: string;
  defaultEn: string;
}

export interface EditableTextSectionDef {
  sectionKey: string;
  titleFa: string;
  titleEn: string;
  descFa: string;
  descEn: string;
  fields: EditableTextFieldDef[];
}

export const EDITABLE_TEXT_SECTIONS: EditableTextSectionDef[] = [
  {
    sectionKey: "brand_header",
    titleFa: "هویت برند و نوار بالای هدر",
    titleEn: "Brand Identity & Top Bar",
    descFa: "نام برند، شعار اصلی و متن نوار اطلاع‌رسانی بالای صفحه",
    descEn: "Brand name, tagline, and top announcement bar text",
    fields: [
      {
        key: "brandNameFa",
        labelFa: "نام فارسی برند",
        labelEn: "Brand Name",
        defaultFa: "کیف هستی",
        defaultEn: "HASTI BAGS",
      },
      {
        key: "brandSubtitle",
        labelFa: "زیرعنوان شعار انگلیسی/فارسی",
        labelEn: "Tagline Subtitle",
        defaultFa: "زیبایی در جزئیات، اصالت در انتخاب",
        defaultEn: "The Art of Carrying Elegance",
      },
      {
        key: "announcementBar",
        labelFa: "متن نوار اطلاع‌رسانی بالای هدر",
        labelEn: "Top Announcement Bar",
        defaultFa: "زیبایی در جزئیات، اصالت در انتخاب — ارسال بیمه‌شده به سراسر ایران",
        defaultEn: "The Art of Carrying Elegance — Insured Nationwide Delivery Across Iran",
      },
    ],
  },
  {
    sectionKey: "hero",
    titleFa: "بخش اصلی صفحه اول (Hero)",
    titleEn: "Homepage Hero Banner",
    descFa: "تیتر اصلی، زیرتیتر، توضیحات و متن دکمه‌های اسلاید اول",
    descEn: "Main headline, subtitle, body copy, and call-to-action labels",
    fields: [
      {
        key: "eyebrow",
        labelFa: "برچسب بالای تیتر (Eyebrow)",
        labelEn: "Eyebrow Label",
        defaultFa: "کالکشن اختصاصی پاییز و زمستان",
        defaultEn: "AUTUMN / WINTER ATELIER EDITION",
      },
      {
        key: "title",
        labelFa: "تیتر اصلی Hero",
        labelEn: "Hero Headline",
        defaultFa: "زیبایی در جزئیات، اصالت در انتخاب",
        defaultEn: "The Art of Carrying Elegance",
      },
      {
        key: "secondaryTagline",
        labelFa: "شعار دوم زیر تیتر",
        labelEn: "Secondary Script Tagline",
        defaultFa: "The Art of Carrying Elegance",
        defaultEn: "زیبایی در جزئیات، اصالت در انتخاب",
      },
      {
        key: "subtitle",
        labelFa: "توضیحات Hero",
        labelEn: "Hero Description",
        multiline: true,
        defaultFa:
          "هنر حمل وقار — کیف‌های چرم طبیعی دست‌دوز با یراق‌آلات برنجی شامپاینی، طراحی‌شده برای حضوری ماندگار.",
        defaultEn:
          "Sculpted full-grain Italian leather handbags finished with minimal champagne-gold brass hardware. Quiet luxury, crafted to endure.",
      },
      {
        key: "ctaPrimary",
        labelFa: "متن دکمه اول",
        labelEn: "Primary Button",
        defaultFa: "مشاهده کالکشن",
        defaultEn: "Explore Collection",
      },
      {
        key: "ctaSecondary",
        labelFa: "متن دکمه دوم",
        labelEn: "Secondary Button",
        defaultFa: "جدیدترین طراحی‌ها",
        defaultEn: "New Arrivals",
      },
      {
        key: "scrollHint",
        labelFa: "متن راهنمای اسکرول پایین",
        labelEn: "Scroll Hint Label",
        defaultFa: "کشف کالکشن",
        defaultEn: "Discover",
      },
    ],
  },
  {
    sectionKey: "pillars",
    titleFa: "۴ اصل و مزیت برند (زیر Hero)",
    titleEn: "Brand Promise Pillars",
    descFa: "چهار کارت مزیت رقابتی نمایش‌داده‌شده در نوار زیر Hero",
    descEn: "Four feature highlights below the hero banner",
    fields: [
      { key: "p1Title", labelFa: "عنوان مزیت ۱", labelEn: "Pillar 1 Title", defaultFa: "چرم طبیعی منتخب", defaultEn: "Selected Full-Grain Leather" },
      { key: "p1Desc", labelFa: "توضیح مزیت ۱", labelEn: "Pillar 1 Desc", defaultFa: "چرم گوساله و بره درجه یک با بافت اصیل و ماندگاری بالا.", defaultEn: "Italian-grade calfskin and lambskin prized for natural patina and structure." },
      { key: "p2Title", labelFa: "عنوان مزیت ۲", labelEn: "Pillar 2 Title", defaultFa: "بسته‌بندی اختصاصی", defaultEn: "Signature Presentation" },
      { key: "p2Desc", labelFa: "توضیح مزیت ۲", labelEn: "Pillar 2 Desc", defaultFa: "جعبه کلکسیونی مشکی مات، کیسه پارچه‌ای محافظ و کارت اصالت.", defaultEn: "Matte black rigid gift box, cotton dust bag, and authenticity certificate." },
      { key: "p3Title", labelFa: "عنوان مزیت ۳", labelEn: "Pillar 3 Title", defaultFa: "ارسال بیمه‌شده سراسری", defaultEn: "Insured Nationwide Delivery" },
      { key: "p3Desc", labelFa: "توضیح مزیت ۳", labelEn: "Pillar 3 Desc", defaultFa: "ارسال ویژه تهران و پست بیمه‌شده به تمامی ۳۱ استان ایران.", defaultEn: "Same-day Tehran courier and insured dispatch across all 31 Iranian provinces." },
      { key: "p4Title", labelFa: "عنوان مزیت ۴", labelEn: "Pillar 4 Title", defaultFa: "خدمات و گارانتی آتلیه", defaultEn: "Atelier Care & Warranty" },
      { key: "p4Desc", labelFa: "توضیح مزیت ۴", labelEn: "Pillar 4 Desc", defaultFa: "پشتیبانی دوخت، واکس تخصصی و مراقبت مادام‌العمر از چرم.", defaultEn: "Complimentary stitching support, conditioning guidance, and lifetime care." },
    ],
  },
  {
    sectionKey: "home_sections",
    titleFa: "عنوان بخش‌های صفحه اصلی",
    titleEn: "Homepage Section Headings",
    descFa: "عنوان دسته‌بندی‌ها، آثار شاخص، جدیدترین‌ها و خبرنامه",
    descEn: "Headings for categories, featured, new arrivals, sale, and newsletter",
    fields: [
      { key: "categoriesEyebrow", labelFa: "برچسب دسته‌بندی‌ها", labelEn: "Categories Eyebrow", defaultFa: "دسته‌بندی‌های منتخب", defaultEn: "SHOP BY SILHOUETTE" },
      { key: "categoriesTitle", labelFa: "عنوان دسته‌بندی‌ها", labelEn: "Categories Title", defaultFa: "کاوش بر اساس سبک", defaultEn: "Signature Categories" },
      { key: "featuredEyebrow", labelFa: "برچسب آثار شاخص", labelEn: "Featured Eyebrow", defaultFa: "انتخاب‌های برجسته", defaultEn: "CURATED SIGNATURES" },
      { key: "featuredTitle", labelFa: "عنوان آثار شاخص", labelEn: "Featured Title", defaultFa: "آثار شاخص هستی", defaultEn: "Featured Creations" },
      { key: "featuredSubtitle", labelFa: "زیرعنوان آثار شاخص", labelEn: "Featured Subtitle", defaultFa: "ترکیبی دقیق از هندسه معماری، چرم گوساله تمام‌دانه و ظرافت طلایی کنترل‌شده.", defaultEn: "Architectural proportions balanced with supple calfskin and restrained metallic detail." },
      { key: "viewAllCta", labelFa: "دکمه مشاهده همه", labelEn: "View All CTA", defaultFa: "مشاهده همه محصولات", defaultEn: "View Full Collection" },
      { key: "newTitle", labelFa: "عنوان جدیدترین‌ها", labelEn: "New Arrivals Title", defaultFa: "جدیدترین طراحی‌ها", defaultEn: "New Arrivals" },
      { key: "saleTitle", labelFa: "عنوان تخفیف‌دارها", labelEn: "Sale Title", defaultFa: "محصولات تخفیف‌دار", defaultEn: "Special Offers" },
      { key: "newsletterEyebrow", labelFa: "برچسب خبرنامه", labelEn: "Newsletter Eyebrow", defaultFa: "عضویت در باشگاه اختصاصی", defaultEn: "PRIVATE CLIENTELE" },
      { key: "newsletterTitle", labelFa: "عنوان خبرنامه", labelEn: "Newsletter Title", defaultFa: "نخستین نفر برای مشاهده کالکشن‌های محدود باشید", defaultEn: "Receive Early Access to Limited Editions" },
      { key: "newsletterSubtitle", labelFa: "توضیح خبرنامه", labelEn: "Newsletter Subtitle", defaultFa: "دعوت‌نامه رویدادهای خصوصی و رونمایی مدل‌های جدید را مستقیماً دریافت کنید.", defaultEn: "Private previews, atelier releases, and seasonal invitations." },
      { key: "newsletterButton", labelFa: "دکمه خبرنامه", labelEn: "Newsletter Button", defaultFa: "عضویت", defaultEn: "Join" },
    ],
  },
  {
    sectionKey: "atelier",
    titleFa: "بخش داستان آتلیه (صفحه اول)",
    titleEn: "Atelier Craftsmanship Section",
    descFa: "متن معرفی هنر چرم‌دوزی در صفحه اصلی",
    descEn: "Editorial split storytelling section on homepage",
    fields: [
      { key: "eyebrow", labelFa: "برچسب آتلیه", labelEn: "Atelier Eyebrow", defaultFa: "آتلیه کیف هستی", defaultEn: "THE HASTI ATELIER" },
      { key: "title", labelFa: "عنوان آتلیه", labelEn: "Atelier Title", defaultFa: "ساخته‌شده با دست، ماندگار در زمان", defaultEn: "Crafted by Hand, Built for Decades" },
      {
        key: "body",
        labelFa: "متن اصلی داستان",
        labelEn: "Atelier Body",
        multiline: true,
        defaultFa:
          "هر کیف هستی حاصل ساعت‌ها برش دقیق، دوخت زین‌دوز دستی و انتخاب وسواس‌گونه چرم طبیعی و یراق‌آلات برنجی با آبکاری طلایی شامپاینی است. ما به لوکس بودن آرام، بدون اغراق و با دوام نسل‌ها باور داریم.",
        defaultEn:
          "Every Hasti handbag undergoes hours of precise pattern cutting, hand saddle-stitching, and edge burnishing using selected full-grain calfskin and brushed champagne-gold hardware. We believe in quiet elegance, never excess.",
      },
      { key: "cta", labelFa: "متن لینک آشنایی", labelEn: "CTA Link Label", defaultFa: "آشنایی با هنر ساخت", defaultEn: "Discover Our Craft" },
    ],
  },
  {
    sectionKey: "shop_page",
    titleFa: "صفحه فروشگاه (کالکشن)",
    titleEn: "Shop / Collection Page",
    descFa: "عنوان و توضیحات بالای صفحه /shop",
    descEn: "Header title and description on /shop",
    fields: [
      { key: "title", labelFa: "عنوان صفحه فروشگاه", labelEn: "Shop Title", defaultFa: "کالکشن کیف هستی", defaultEn: "The Hasti Collection" },
      { key: "subtitle", labelFa: "توضیح زیر عنوان", labelEn: "Shop Subtitle", defaultFa: "مجموعه کامل کیف‌های چرمی لوکس با اصالت طراحی و دوخت", defaultEn: "Luxury leather handbags defined by precision, restraint, and permanence" },
    ],
  },
  {
    sectionKey: "about_page",
    titleFa: "صفحه درباره ما (/about)",
    titleEn: "About Page (/about)",
    descFa: "متون صفحه داستان برند و ۳ مرحله ساخت",
    descEn: "Brand story intro and three craftsmanship steps",
    fields: [
      { key: "title", labelFa: "تیتر اصلی", labelEn: "Page Headline", defaultFa: "زیبایی در جزئیات، اصالت در انتخاب", defaultEn: "The Art of Carrying Elegance" },
      {
        key: "intro",
        labelFa: "مقدمه داستان برند",
        labelEn: "Brand Story Intro",
        multiline: true,
        defaultFa:
          "کیف هستی با هدف خلق کیف‌های چرمی جاودانه، دور از هیاهوی مدهای زودگذر و با تکیه بر هندسه دقیق، چرم طبیعی منتخب و یراق‌آلات اصیل بنیان‌گذاری شد.",
        defaultEn:
          "HASTI BAGS was conceived as a quiet counterpoint to fleeting trends—uniting architectural proportion, selected full-grain leather, and restrained solid brass hardware.",
      },
      { key: "step1Title", labelFa: "عنوان مرحله ۰۱", labelEn: "Step 01 Title", defaultFa: "انتخاب چرم تمام‌دانه", defaultEn: "Full-Grain Selection" },
      { key: "step1Body", labelFa: "توضیح مرحله ۰۱", labelEn: "Step 01 Body", multiline: true, defaultFa: "هر پوست چرم گوساله و بره پیش از برش از نظر یکنواختی بافت، انعطاف و دوام رنگ توسط متخصصان آتلیه بازرسی می‌شود.", defaultEn: "Every hide of Italian calfskin and supple lambskin is individually inspected for grain uniformity, tensile strength, and natural patina potential." },
      { key: "step2Title", labelFa: "عنوان مرحله ۰۲", labelEn: "Step 02 Title", defaultFa: "دوخت زین‌دوز و لبه‌پردازی", defaultEn: "Saddle-Stitch & Burnishing" },
      { key: "step2Body", labelFa: "توضیح مرحله ۰۲", labelEn: "Step 02 Body", multiline: true, defaultFa: "لبه‌های چرم در چهار مرحله متوالی سنباده‌کاری، رنگ‌آمیزی و پرداخت حرارتی می‌شوند تا در برابر رطوبت و گذر زمان مقاوم بمانند.", defaultEn: "Edges undergo four successive cycles of beveling, hand-painting, and heated burnishing to seal the leather against moisture and wear." },
      { key: "step3Title", labelFa: "عنوان مرحله ۰۳", labelEn: "Step 03 Title", defaultFa: "یراق‌آلات فلزی اصیل", defaultEn: "Restrained Metallic Tone" },
      { key: "step3Body", labelFa: "توضیح مرحله ۰۳", labelEn: "Step 03 Body", multiline: true, defaultFa: "قفل‌ها، حلقه‌ها و پایه‌های کف از برنج توپر با آبکاری مقاوم تولید می‌شوند تا جلوه‌ای ظریف، اصیل و به‌دور از اغراق داشته باشند.", defaultEn: "Locks, buckles, and protective base feet are machined from solid brass finished in refined brushed tones—never harsh or overstated." },
    ],
  },
  {
    sectionKey: "contact_footer",
    titleFa: "فوتر و صفحه تماس با ما",
    titleEn: "Footer & Contact Information",
    descFa: "نشانی، تلفن، ایمیل، ساعات کاری، بیوگرافی فوتر و کپی‌رایت",
    descEn: "Address, phone, email, hours, footer bio, and copyright",
    fields: [
      {
        key: "footerBio",
        labelFa: "متن معرفی برند در فوتر",
        labelEn: "Footer Bio",
        multiline: true,
        defaultFa:
          "زیبایی در جزئیات، اصالت در انتخاب. خانه طراحی کیف‌های چرم طبیعی دست‌دوز با فرم‌های معماری، دوخت زین‌دوز و یراق‌آلات برنجی اصیل.",
        defaultEn:
          "Minimalist handcrafted full-grain leather handbags designed with architectural geometry and brushed solid brass hardware.",
      },
      { key: "contactTitle", labelFa: "عنوان صفحه تماس", labelEn: "Contact Page Title", defaultFa: "تماس با ما", defaultEn: "Contact" },
      {
        key: "contactSubtitle",
        labelFa: "توضیح صفحه تماس",
        labelEn: "Contact Subtitle",
        multiline: true,
        defaultFa: "برای مشاوره خرید، هماهنگی بازدید خصوصی از آتلیه تهران یا پیگیری سفارش با ما در ارتباط باشید.",
        defaultEn: "Reach our client concierge for bespoke consultations, private Tehran atelier appointments, or order support.",
      },
      { key: "address", labelFa: "نشانی آتلیه", labelEn: "Atelier Address", defaultFa: "تهران، خیابان فرشته، آتلیه کیف هستی (بازدید با هماهنگی)", defaultEn: "Fereshteh Ave, Tehran — Private Atelier (By Appointment)" },
      { key: "phone", labelFa: "شماره تلفن", labelEn: "Phone", defaultFa: "۰۲۱-۲۲۰۴۸۹۱۰", defaultEn: "+98 21 2204 8910" },
      { key: "email", labelFa: "ایمیل رسمی", labelEn: "Official Email", defaultFa: "concierge@hastibags.ir", defaultEn: "concierge@hastibags.ir" },
      { key: "hours", labelFa: "ساعات پاسخگویی", labelEn: "Working Hours", defaultFa: "شنبه تا پنج‌شنبه — ۱۰:۰۰ تا ۱۹:۰۰", defaultEn: "Saturday – Thursday, 10:00 – 19:00 IRST" },
      { key: "copyright", labelFa: "متن کپی‌رایت فوتر", labelEn: "Footer Copyright", defaultFa: "© ۱۴۰۴ کیف هستی (HASTI BAGS). تمامی حقوق محفوظ است.", defaultEn: "© 2025 HASTI BAGS. All rights reserved." },
    ],
  },
];

export type SiteTextsMap = Record<string, { fa: Record<string, string>; en: Record<string, string> }>;

export function buildDefaultSiteTexts(): SiteTextsMap {
  const map: SiteTextsMap = {};
  for (const sec of EDITABLE_TEXT_SECTIONS) {
    const fa: Record<string, string> = {};
    const en: Record<string, string> = {};
    for (const f of sec.fields) {
      fa[f.key] = f.defaultFa;
      en[f.key] = f.defaultEn;
    }
    map[sec.sectionKey] = { fa, en };
  }
  return map;
}

export function mergeSiteTexts(
  rows: Array<{ sectionKey: string; localeData: { fa: Record<string, string>; en: Record<string, string> } }>
): SiteTextsMap {
  const merged = buildDefaultSiteTexts();
  for (const row of rows) {
    const base = merged[row.sectionKey] ?? { fa: {}, en: {} };
    merged[row.sectionKey] = {
      fa: { ...base.fa, ...(row.localeData?.fa ?? {}) },
      en: { ...base.en, ...(row.localeData?.en ?? {}) },
    };
  }
  return merged;
}

export function extractAppearanceFromSettings(
  rows: Array<{ key: string; value: unknown }>
): SiteAppearanceConfig {
  const m = new Map(rows.map((r) => [r.key, r.value]));
  const rawPalette = m.get("theme_palette");
  const rawShape = m.get("image_shape");
  const rawCurr = m.get("display_currency");
  const rawRate = Number(m.get("usd_rate_toman"));
  const rawOpacity = Number(m.get("site_bg_opacity"));

  return {
    themePalette: isValidPalette(rawPalette) ? rawPalette : DEFAULT_APPEARANCE.themePalette,
    imageShape: isValidImageShape(rawShape) ? rawShape : DEFAULT_APPEARANCE.imageShape,
    displayCurrency: isValidDisplayCurrency(rawCurr)
      ? rawCurr
      : DEFAULT_APPEARANCE.displayCurrency,
    usdRateToman:
      Number.isFinite(rawRate) && rawRate >= 1000
        ? Math.round(rawRate)
        : DEFAULT_APPEARANCE.usdRateToman,
    heroBgUrl:
      typeof m.get("hero_bg_url") === "string" && String(m.get("hero_bg_url")).trim()
        ? String(m.get("hero_bg_url")).trim()
        : DEFAULT_APPEARANCE.heroBgUrl,
    atelierBgUrl:
      typeof m.get("atelier_bg_url") === "string" && String(m.get("atelier_bg_url")).trim()
        ? String(m.get("atelier_bg_url")).trim()
        : DEFAULT_APPEARANCE.atelierBgUrl,
    siteBgImageUrl:
      typeof m.get("site_bg_image_url") === "string"
        ? String(m.get("site_bg_image_url")).trim()
        : "",
    siteBgOpacity:
      Number.isFinite(rawOpacity) && rawOpacity >= 0 && rawOpacity <= 60
        ? Math.round(rawOpacity)
        : DEFAULT_APPEARANCE.siteBgOpacity,
    shopBannerUrl:
      typeof m.get("shop_banner_url") === "string"
        ? String(m.get("shop_banner_url")).trim()
        : "",
    newsletterBgUrl:
      typeof m.get("newsletter_bg_url") === "string"
        ? String(m.get("newsletter_bg_url")).trim()
        : "",
  };
}
