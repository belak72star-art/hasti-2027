import "dotenv/config";
import { eq } from "drizzle-orm";
import {
  db,
  pool,
  users,
  customers,
  productCategories,
  productRibbons,
  productAttributes,
  productAttributeTerms,
  products,
  productVariations,
  productReviews,
  coupons,
  shippingTaxLocations,
  paymentGateways,
  storeSettings,
  siteContents,
  orders,
  orderNotes,
  emailLogs,
  uploadedMedia,
} from "./index";
import { tomanToRial } from "../lib/currency";
import { hashPassword, generateOrderKey } from "../lib/security";

export async function runSeed() {
  console.log("Seeding HASTI BAGS / کیف هستی database...");

  // 1. Users (Owner Admin + Default Admin + Demo Customer)
  const ownerEmail = (process.env.OWNER_ADMIN_EMAIL || "belaksky99@gmail.com").toLowerCase();
  const ownerPassword = process.env.OWNER_ADMIN_PASSWORD || "Redwolf1372";
  const existingOwner = await db.select().from(users).where(eq(users.email, ownerEmail)).limit(1);
  if (!existingOwner[0]) {
    const ownerHash = await hashPassword(ownerPassword);
    await db.insert(users).values({
      email: ownerEmail,
      passwordHash: ownerHash,
      role: "admin",
      fullName: "مدیر اصلی کیف هستی",
      phone: "09120000001",
      preferredLocale: "fa",
      isActive: true,
    });
  } else if (existingOwner[0].role !== "admin") {
    const ownerHash = await hashPassword(ownerPassword);
    await db
      .update(users)
      .set({ role: "admin", passwordHash: ownerHash, isActive: true, updatedAt: new Date() })
      .where(eq(users.id, existingOwner[0].id));
  }

  const adminEmail = "admin@hastibags.ir";
  let [adminUser] = await db.select().from(users).where(eq(users.email, adminEmail)).limit(1);
  if (!adminUser) {
    const hash = await hashPassword("HastiAdmin@1404");
    [adminUser] = await db
      .insert(users)
      .values({
        email: adminEmail,
        passwordHash: hash,
        role: "admin",
        fullName: "هستی راد (مدیر آتلیه)",
        phone: "09120001404",
        preferredLocale: "fa",
      })
      .returning();
  }

  const customerEmail = "sara@example.ir";
  let [demoUser] = await db.select().from(users).where(eq(users.email, customerEmail)).limit(1);
  if (!demoUser) {
    const hash = await hashPassword("HastiUser@1404");
    [demoUser] = await db
      .insert(users)
      .values({
        email: customerEmail,
        passwordHash: hash,
        role: "customer",
        fullName: "سارا فرهادی",
        phone: "09123456789",
        preferredLocale: "fa",
      })
      .returning();
  }

  let [demoCustomer] = await db
    .select()
    .from(customers)
    .where(eq(customers.email, customerEmail))
    .limit(1);
  if (!demoCustomer) {
    const addr = {
      id: "addr-1",
      label: "منزل — فرشته",
      firstName: "سارا",
      lastName: "فرهادی",
      phone: "09123456789",
      countryCode: "IR",
      provinceCode: "TEH",
      provinceName: "تهران",
      city: "تهران",
      addressLine1: "خیابان فرشته، خیابان بوسنی، پلاک ۲۴",
      addressLine2: "طبقه ۴، واحد ۸",
      postalCode: "1964912345",
    };
    [demoCustomer] = await db
      .insert(customers)
      .values({
        userId: demoUser.id,
        email: customerEmail,
        fullName: "سارا فرهادی",
        phone: "09123456789",
        defaultBillingAddress: addr,
        defaultShippingAddress: addr,
        savedAddresses: [addr],
        totalOrders: 2,
        totalSpentRial: tomanToRial(31300000),
        notes: "مشتری نمونه برای تست پنل مدیریت",
      })
      .returning();
  }

  // 2. Ribbons
  const ribbonSeeds = [
    { code: "NEW", labelFa: "جدید", labelEn: "NEW", bgColor: "#C6A15B", textColor: "#080808" },
    { code: "SIGNATURE", labelFa: "شاخص", labelEn: "SIGNATURE", bgColor: "#171717", textColor: "#E5D0A0" },
    { code: "LIMITED", labelFa: "محدود", labelEn: "LIMITED", bgColor: "#292524", textColor: "#E5D0A0" },
    { code: "SALE", labelFa: "تخفیف ویژه", labelEn: "SALE", bgColor: "#7F1D1D", textColor: "#F5F1E9" },
  ];
  for (const r of ribbonSeeds) {
    await db.insert(productRibbons).values(r).onConflictDoNothing({ target: productRibbons.code });
  }

  // 3. Categories
  const categorySeeds = [
    {
      slug: "top-handle",
      nameFa: "کیف دستی کلاسیک",
      nameEn: "Top-Handle Bags",
      descriptionFa: "ساختار معماری دقیق با دسته چرمی تقویت‌شده و یراق برنجی شامپاینی.",
      descriptionEn: "Architectural silhouettes with sculpted leather handles and brushed gold hardware.",
      imageUrl: "/images/bag-aurelia-black.jpg",
      sortOrder: 1,
    },
    {
      slug: "shoulder-bags",
      nameFa: "کیف دوشی",
      nameEn: "Shoulder Bags",
      descriptionFa: "انحنای ظریف و انعطاف چرم طبیعی برای استایل روزمره تا رسمی.",
      descriptionEn: "Supple contours crafted for effortless day-to-evening elegance.",
      imageUrl: "/images/bag-ivory-shoulder.jpg",
      sortOrder: 2,
    },
    {
      slug: "tote-bags",
      nameFa: "توت و روزمره لوکس",
      nameEn: "Tote & Carryall",
      descriptionFa: "فضای داخلی جادار و فرم ایستای بی‌نقص برای جلسات و سفرهای کوتاه.",
      descriptionEn: "Generous structured volumes tailored for work, leisure, and travel.",
      imageUrl: "/images/bag-solstice-tote.jpg",
      sortOrder: 3,
    },
    {
      slug: "clutches-mini",
      nameFa: "کلاچ و مینی بگ",
      nameEn: "Clutches & Mini",
      descriptionFa: "جواهرات چرمی برای میهمانی‌های شبانه و حضورهای خاص.",
      descriptionEn: "Evening statements and compact silhouettes with jewelry-grade clasps.",
      imageUrl: "/images/bag-nocturne-clutch.jpg",
      sortOrder: 4,
    },
  ];

  const categoryMap = new Map<string, number>();
  for (const cat of categorySeeds) {
    await db
      .insert(productCategories)
      .values(cat)
      .onConflictDoNothing({ target: productCategories.slug });
    const [row] = await db
      .select()
      .from(productCategories)
      .where(eq(productCategories.slug, cat.slug))
      .limit(1);
    if (row) categoryMap.set(cat.slug, row.id);
  }

  // 4. Attributes & Terms
  const attrDefs = [
    {
      slug: "color",
      nameFa: "رنگ چرم",
      nameEn: "Leather Color",
      type: "color",
      sortOrder: 1,
      terms: [
        { slug: "matte-black", nameFa: "مشکی مات", nameEn: "Matte Black", swatchHex: "#121212" },
        { slug: "warm-ivory", nameFa: "عاجی گرم", nameEn: "Warm Ivory", swatchHex: "#F5F1E9" },
        { slug: "cognac", nameFa: "عسلی کنیاکی", nameEn: "Cognac Saddle", swatchHex: "#8B5A2B" },
        { slug: "burgundy", nameFa: "زرشکی شرابی", nameEn: "Oxblood Burgundy", swatchHex: "#4A151B" },
        { slug: "emerald", nameFa: "سبز زمردی تیره", nameEn: "Obsidian Emerald", swatchHex: "#0F2F24" },
        { slug: "taupe", nameFa: "طوسی بژ (تاپ)", nameEn: "Warm Taupe", swatchHex: "#9E9184" },
        { slug: "espresso", nameFa: "قهوه‌ای اسپرسو", nameEn: "Dark Espresso", swatchHex: "#2A1B14" },
      ],
    },
    {
      slug: "size",
      nameFa: "سایز",
      nameEn: "Size",
      type: "select",
      sortOrder: 2,
      terms: [
        { slug: "mini", nameFa: "مینی", nameEn: "Mini", swatchHex: null },
        { slug: "small", nameFa: "کوچک", nameEn: "Small", swatchHex: null },
        { slug: "medium", nameFa: "متوسط", nameEn: "Medium", swatchHex: null },
        { slug: "large", nameFa: "بزرگ", nameEn: "Large", swatchHex: null },
      ],
    },
    {
      slug: "hardware",
      nameFa: "آبکاری یراق",
      nameEn: "Hardware Finish",
      type: "select",
      sortOrder: 3,
      terms: [
        { slug: "champagne-gold", nameFa: "طلایی شامپاینی مات", nameEn: "Brushed Champagne Gold", swatchHex: "#C6A15B" },
        { slug: "aged-brass", nameFa: "برنج کهنه‌کاری‌شده", nameEn: "Aged Brass", swatchHex: "#9A7B3E" },
      ],
    },
  ];

  for (const ad of attrDefs) {
    await db
      .insert(productAttributes)
      .values({ slug: ad.slug, nameFa: ad.nameFa, nameEn: ad.nameEn, type: ad.type, sortOrder: ad.sortOrder })
      .onConflictDoNothing({ target: productAttributes.slug });
    const [attrRow] = await db
      .select()
      .from(productAttributes)
      .where(eq(productAttributes.slug, ad.slug))
      .limit(1);
    if (!attrRow) continue;
    for (let i = 0; i < ad.terms.length; i++) {
      const term = ad.terms[i];
      await db
        .insert(productAttributeTerms)
        .values({
          attributeId: attrRow.id,
          slug: term.slug,
          nameFa: term.nameFa,
          nameEn: term.nameEn,
          swatchHex: term.swatchHex,
          sortOrder: i + 1,
        })
        .onConflictDoNothing();
    }
  }

  // 5. Products (prices converted ONCE via tomanToRial)
  const productSeeds = [
    {
      slug: "aurelia-top-handle",
      sku: "HB-AUR-001",
      nameFa: "کیف دستی آئورلیا",
      nameEn: "Aurelia Structured Top-Handle",
      shortDescriptionFa: "فرم ذوزنقه‌ای معماری از چرم گوساله تمام‌دانه با قفل هندسی طلایی شامپاینی.",
      shortDescriptionEn: "Architectural trapezoid silhouette in full-grain Italian calfskin with champagne-gold turn lock.",
      descriptionFa:
        "آئورلیا امضای اصلی خانه طراحی کیف هستی است. این کیف با خطوط هندسی دقیق، لبه‌های رنگ‌کاری‌شده دستی در چهار لایه و دوخت زین‌دوز ابریشمی ساخته شده است. همراه با بند دوشی قابل تنظیم و جداشدنی، آستر جیر طبیعی و چهار پایه برنجی محافظ کف.",
      descriptionEn:
        "The signature silhouette of the Hasti atelier. Constructed from matte full-grain calfskin with four-coat hand-burnished edges and waxed linen saddle stitching. Complete with detachable adjustable crossbody strap, suede-lined interior compartments, and four brushed brass protective feet.",
      productType: "variable",
      regularPriceRial: tomanToRial(18500000),
      salePriceRial: null,
      stockQuantity: 11,
      weightGrams: 740,
      dimensionsCm: { width: 27, height: 21, depth: 11, strapDrop: 52 },
      materialFa: "چرم گوساله تمام‌دانه ایتالیایی (مات)",
      materialEn: "Full-grain Italian matte calfskin",
      liningFa: "جیر طبیعی بز رنگ عاجی",
      liningEn: "Warm ivory lamb suede",
      hardwareFa: "برنج آبکاری‌شده طلایی شامپاینی ضدخش",
      hardwareEn: "Brushed champagne-gold plated solid brass",
      originFa: "دست‌دوز در آتلیه کیف هستی — تهران",
      originEn: "Handcrafted at Hasti Atelier, Tehran",
      categorySlug: "top-handle",
      ribbonCode: "SIGNATURE",
      isFeatured: true,
      isNew: false,
      isOnSale: false,
      gallery: [
        { url: "/images/bag-aurelia-black.jpg", altFa: "کیف دستی آئورلیا مشکی مات", altEn: "Aurelia Top-Handle Matte Black", isPrimary: true },
        { url: "/images/hero-campaign.jpg", altFa: "نمای کمپین کیف آئورلیا", altEn: "Aurelia campaign side view" },
        { url: "/images/atelier-craft.jpg", altFa: "جزئیات دوخت دستی آتلیه هستی", altEn: "Hand-stitched atelier craft detail" },
      ],
      variations: [
        {
          sku: "HB-AUR-001-BLK",
          attributes: { color: "matte-black", size: "medium" },
          labelFa: "مشکی مات / متوسط",
          labelEn: "Matte Black / Medium",
          swatchHex: "#121212",
          regularPriceRial: tomanToRial(18500000),
          salePriceRial: null,
          stockQuantity: 6,
          imageUrl: "/images/bag-aurelia-black.jpg",
        },
        {
          sku: "HB-AUR-001-BRG",
          attributes: { color: "burgundy", size: "medium" },
          labelFa: "زرشکی شرابی / متوسط",
          labelEn: "Oxblood Burgundy / Medium",
          swatchHex: "#4A151B",
          regularPriceRial: tomanToRial(19200000),
          salePriceRial: null,
          stockQuantity: 3,
          imageUrl: "/images/bag-burgundy-satchel.jpg",
        },
        {
          sku: "HB-AUR-001-IVR",
          attributes: { color: "warm-ivory", size: "small" },
          labelFa: "عاجی گرم / کوچک",
          labelEn: "Warm Ivory / Small",
          swatchHex: "#F5F1E9",
          regularPriceRial: tomanToRial(17400000),
          salePriceRial: null,
          stockQuantity: 2,
          imageUrl: "/images/bag-ivory-shoulder.jpg",
        },
      ],
    },
    {
      slug: "nocturne-evening-clutch",
      sku: "HB-NOC-002",
      nameFa: "کلاچ شبانه نوکتورنه",
      nameEn: "Nocturne Satin-Leather Clutch",
      shortDescriptionFa: "کلاچ کشیده و مینیمال از چرم بره ساتن‌مات با قفل میله‌ای طلایی و زنجیر ظریف.",
      shortDescriptionEn: "Elongated evening clutch in satin-matte lambskin with minimalist gold bar clasp.",
      descriptionFa:
        "نوکتورنه برای لحظاتی طراحی شده که حضور آرام بیشترین اثر را دارد. قفل میله‌ای با تراش دقیق فلزی و زنجیر ظریف جداشدنی امکان استفاده به‌صورت دستی یا دوشی را فراهم می‌کند. فضای داخلی مناسب گوشی، کارت‌holder و لوازم ضروری شبانه است.",
      descriptionEn:
        "Engineered for evening poise, Nocturne pairs satin-finished obsidian lambskin with a single brushed gold bar clasp. Includes a fine detachable chain strap for hand-held or shoulder styling.",
      productType: "simple",
      regularPriceRial: tomanToRial(12800000),
      salePriceRial: null,
      stockQuantity: 8,
      weightGrams: 380,
      dimensionsCm: { width: 25, height: 12, depth: 5, strapDrop: 55 },
      materialFa: "چرم بره نرم با فینیش ساتن",
      materialEn: "Supple satin-finish lambskin",
      liningFa: "ساتن ابریشمی مشکی مات",
      liningEn: "Matte black silk satin",
      hardwareFa: "میله برنجی آبکاری طلایی ۱۸ عیار مات",
      hardwareEn: "Brushed 18k gold-tone solid brass bar",
      originFa: "دست‌دوز در آتلیه کیف هستی — تهران",
      originEn: "Handcrafted at Hasti Atelier, Tehran",
      categorySlug: "clutches-mini",
      ribbonCode: "NEW",
      isFeatured: true,
      isNew: true,
      isOnSale: false,
      gallery: [
        { url: "/images/bag-nocturne-clutch.jpg", altFa: "کلاچ شبانه نوکتورنه", altEn: "Nocturne Satin Clutch", isPrimary: true },
        { url: "/images/atelier-craft.jpg", altFa: "جزئیات ساخت یراق", altEn: "Atelier hardware craftsmanship" },
      ],
      variations: [],
    },
    {
      slug: "solstice-saddle-tote",
      sku: "HB-SOL-003",
      nameFa: "توت بگ سولستیس",
      nameEn: "Solstice Architectural Tote",
      shortDescriptionFa: "توت جادار از چرم زینی کنیاکی با دسته‌های بلند و سگک‌های ظریف برنجی.",
      shortDescriptionEn: "Spacious structured tote in warm cognac saddle leather with tall twin handles.",
      descriptionFa:
        "همراه بی‌نقص روزهای کاری و سفرهای شهری. سولستیس با ظرفیت مناسب لپ‌تاپ ۱۴ اینچ، کیف داخلی زیپ‌دار جداشدنی و چرم گوساله دباغی گیاهی که به مرور زمان پتینه‌ای عمیق‌تر و اصیل‌تر پیدا می‌کند، ساخته شده است.",
      descriptionEn:
        "Designed to accompany busy days with understated authority. Accommodates a 14-inch laptop effortlessly with a removable zipped pouch and vegetable-tanned saddle leather that develops a rich patina over time.",
      productType: "variable",
      regularPriceRial: tomanToRial(22400000),
      salePriceRial: tomanToRial(19800000),
      stockQuantity: 9,
      weightGrams: 920,
      dimensionsCm: { width: 38, height: 29, depth: 14, strapDrop: 26 },
      materialFa: "چرم گوساله دباغی گیاهی (کنیاکی)",
      materialEn: "Vegetable-tanned cognac calfskin",
      liningFa: "جیر طبیعی همرنگ با جیب زیپ‌دار",
      liningEn: "Tonal bonded suede with zipped pocket",
      hardwareFa: "سگک برنجی شامپاینی",
      hardwareEn: "Champagne-gold brass buckles",
      originFa: "دست‌دوز در آتلیه کیف هستی — تهران",
      originEn: "Handcrafted at Hasti Atelier, Tehran",
      categorySlug: "tote-bags",
      ribbonCode: "SALE",
      isFeatured: true,
      isNew: false,
      isOnSale: true,
      gallery: [
        { url: "/images/bag-solstice-tote.jpg", altFa: "توت بگ سولستیس کنیاکی", altEn: "Solstice Saddle Tote", isPrimary: true },
        { url: "/images/bag-espresso-brief.jpg", altFa: "نسخه اسپرسو", altEn: "Dark espresso alternate tone" },
        { url: "/images/atelier-craft.jpg", altFa: "آتلیه دوخت", altEn: "Atelier craft detail" },
      ],
      variations: [
        {
          sku: "HB-SOL-003-COG-L",
          attributes: { color: "cognac", size: "large" },
          labelFa: "عسلی کنیاکی / بزرگ",
          labelEn: "Cognac Saddle / Large",
          swatchHex: "#8B5A2B",
          regularPriceRial: tomanToRial(22400000),
          salePriceRial: tomanToRial(19800000),
          stockQuantity: 5,
          imageUrl: "/images/bag-solstice-tote.jpg",
        },
        {
          sku: "HB-SOL-003-ESP-L",
          attributes: { color: "espresso", size: "large" },
          labelFa: "اسپرسو تیره / بزرگ",
          labelEn: "Dark Espresso / Large",
          swatchHex: "#2A1B14",
          regularPriceRial: tomanToRial(23000000),
          salePriceRial: tomanToRial(20500000),
          stockQuantity: 4,
          imageUrl: "/images/bag-espresso-brief.jpg",
        },
      ],
    },
    {
      slug: "darya-crescent-shoulder",
      sku: "HB-DAR-004",
      nameFa: "کیف دوشی هلالی دریا",
      nameEn: "Darya Crescent Shoulder Bag",
      shortDescriptionFa: "فرم هلالی مجسمه‌گونه در رنگ عاجی گرم با چرم بره لطیف و سگک طلایی.",
      shortDescriptionEn: "Sculptural crescent hobo silhouette in warm ivory lambskin with gold accents.",
      descriptionFa:
        "با الهام از قوس‌های آرام معماری معاصر، کیف دوشی دریا به‌نرمی زیر شانه می‌نشیند. تضاد رنگ عاجی گرم با استایل‌های تیره و پاییزی، درخششی کم‌نظیر و مینیمال ایجاد می‌کند.",
      descriptionEn:
        "Inspired by minimalist coastal arches, Darya curves effortlessly beneath the arm. Cut from buttery warm-ivory lambskin with a recessed zip closure and tailored strap buckle.",
      productType: "simple",
      regularPriceRial: tomanToRial(16900000),
      salePriceRial: null,
      stockQuantity: 7,
      weightGrams: 510,
      dimensionsCm: { width: 29, height: 18, depth: 8, strapDrop: 24 },
      materialFa: "چرم بره طبیعی صاف (عاجی گرم)",
      materialEn: "Smooth warm-ivory lambskin",
      liningFa: "کتان جناغی سنگین رنگ کرم",
      liningEn: "Heavyweight ecru cotton twill",
      hardwareFa: "برنج شامپاینی براق ملایم",
      hardwareEn: "Soft brushed champagne brass",
      originFa: "دست‌دوز در آتلیه کیف هستی — تهران",
      originEn: "Handcrafted at Hasti Atelier, Tehran",
      categorySlug: "shoulder-bags",
      ribbonCode: "NEW",
      isFeatured: true,
      isNew: true,
      isOnSale: false,
      gallery: [
        { url: "/images/bag-ivory-shoulder.jpg", altFa: "کیف دوشی دریا عاجی", altEn: "Darya Crescent Shoulder Ivory", isPrimary: true },
        { url: "/images/atelier-craft.jpg", altFa: "آتلیه هستی", altEn: "Atelier detail" },
      ],
      variations: [],
    },
    {
      slug: "zomorod-mini-box",
      sku: "HB-ZOM-005",
      nameFa: "مینی باکس زمرد",
      nameEn: "Zomorod Croc-Embossed Mini Box",
      shortDescriptionFa: "مینی بگ مکعبی کلکسیونی با بافت کروکودیل سبز زمردی تیره و قفل طلایی.",
      shortDescriptionEn: "Collectible structured mini box bag in obsidian-emerald croc-embossed calfskin.",
      descriptionFa:
        "نسخه تولید محدود با رنگ سبز زمردی عمیق که در نور ملایم به مشکی می‌زند. قفل کوچک اختصاصی و بند بلند چرمی، زمرد را به قطعه‌ای ماندگار برای کلکسیون شما تبدیل می‌کند.",
      descriptionEn:
        "Produced in strictly limited batches, Zomorod pairs deep obsidian-emerald crocodile-embossed calfskin with a delicate brushed gold padlock clasp.",
      productType: "simple",
      regularPriceRial: tomanToRial(14500000),
      salePriceRial: null,
      stockQuantity: 3,
      weightGrams: 430,
      dimensionsCm: { width: 18, height: 15, depth: 8, strapDrop: 56 },
      materialFa: "چرم گوساله طرح کروکودیل نیمه‌براق",
      materialEn: "Semi-gloss croc-embossed calfskin",
      liningFa: "چرم ناپا مشکی",
      liningEn: "Black nappa leather",
      hardwareFa: "قفل برنجی آبکاری طلایی شامپاینی",
      hardwareEn: "Champagne-gold plated padlock",
      originFa: "دست‌دوز در آتلیه کیف هستی — تهران",
      originEn: "Handcrafted at Hasti Atelier, Tehran",
      categorySlug: "clutches-mini",
      ribbonCode: "LIMITED",
      isFeatured: false,
      isNew: true,
      isOnSale: false,
      gallery: [
        { url: "/images/bag-emerald-mini.jpg", altFa: "مینی باکس زمرد", altEn: "Zomorod Mini Box Emerald", isPrimary: true },
        { url: "/images/atelier-craft.jpg", altFa: "جزئیات دوخت", altEn: "Atelier detail" },
      ],
      variations: [],
    },
    {
      slug: "anar-classic-satchel",
      sku: "HB-ANR-006",
      nameFa: "کیف دوشی کلاسیک انار",
      nameEn: "Anar Oxblood Flap Satchel",
      shortDescriptionFa: "ساتچل درب‌دار جاودانه در رنگ زرشکی شرابی عمیق با قفل مستطیلی مینیمال.",
      shortDescriptionEn: "Timeless structured flap satchel in rich oxblood burgundy smooth calfskin.",
      descriptionFa:
        "طراحی کلاسیک الهام‌گرفته از رنگ انار ایرانی. دارای دو محفظه مجزا، جیب پشتی دسترسی سریع و بند دوشی چرمی دوحالته.",
      descriptionEn:
        "A heritage flap silhouette rendered in deep Persian oxblood burgundy. Features dual gusseted compartments, a flat rear slip pocket, and a convertible shoulder strap.",
      productType: "simple",
      regularPriceRial: tomanToRial(17900000),
      salePriceRial: tomanToRial(15200000),
      stockQuantity: 6,
      weightGrams: 640,
      dimensionsCm: { width: 24, height: 17, depth: 9, strapDrop: 48 },
      materialFa: "چرم گوساله باکس صاف",
      materialEn: "Smooth box calfskin leather",
      liningFa: "چرم بره شرابی تیره",
      liningEn: "Tonal burgundy lambskin",
      hardwareFa: "قفل مستطیلی برنجی شامپاینی",
      hardwareEn: "Brushed champagne-gold clasp",
      originFa: "دست‌دوز در آتلیه کیف هستی — تهران",
      originEn: "Handcrafted at Hasti Atelier, Tehran",
      categorySlug: "shoulder-bags",
      ribbonCode: "SALE",
      isFeatured: false,
      isNew: false,
      isOnSale: true,
      gallery: [
        { url: "/images/bag-burgundy-satchel.jpg", altFa: "کیف دوشی انار زرشکی", altEn: "Anar Burgundy Satchel", isPrimary: true },
        { url: "/images/atelier-craft.jpg", altFa: "آتلیه هستی", altEn: "Atelier detail" },
      ],
      variations: [],
    },
    {
      slug: "sepideh-pebbled-bucket",
      sku: "HB-SEP-007",
      nameFa: "باکت بگ سپیده",
      nameEn: "Sepideh Pebbled Bucket Bag",
      shortDescriptionFa: "کیف سطلی جمع‌شو از چرم سنگ‌ریزه نرم در رنگ طوسی-بژ گرم با پانچ‌های طلایی.",
      shortDescriptionEn: "Refined drawstring bucket bag in warm taupe pebbled calfskin with gold eyelets.",
      descriptionFa:
        "سپیده تعادل میان راحتی روزانه و وقار مینیمال است. کف تقویت‌شده فرم کیف را حفظ می‌کند و بند کشی چرمی با سرپیچ‌های برنجی بسته شدن ایمن و سریع را فراهم می‌سازد.",
      descriptionEn:
        "Balancing relaxed elegance with architectural base support, Sepideh is sewn from supple pebbled taupe leather finished with discreet champagne-gold eyelets.",
      productType: "simple",
      regularPriceRial: tomanToRial(13600000),
      salePriceRial: null,
      stockQuantity: 10,
      weightGrams: 560,
      dimensionsCm: { width: 22, height: 24, depth: 15, strapDrop: 45 },
      materialFa: "چرم گوساله طبیعی بافت سنگ‌ریزه",
      materialEn: "Supple pebbled calfskin",
      liningFa: "جیر میکروفایبر لوکس بژ",
      liningEn: "Warm stone suede lining",
      hardwareFa: "پانچ و حلقه برنجی شامپاینی",
      hardwareEn: "Champagne-gold eyelets & rings",
      originFa: "دست‌دوز در آتلیه کیف هستی — تهران",
      originEn: "Handcrafted at Hasti Atelier, Tehran",
      categorySlug: "top-handle",
      ribbonCode: "NEW",
      isFeatured: false,
      isNew: true,
      isOnSale: false,
      gallery: [
        { url: "/images/bag-taupe-bucket.jpg", altFa: "باکت بگ سپیده", altEn: "Sepideh Pebbled Bucket Taupe", isPrimary: true },
        { url: "/images/atelier-craft.jpg", altFa: "آتلیه هستی", altEn: "Atelier detail" },
      ],
      variations: [],
    },
    {
      slug: "kian-executive-carryall",
      sku: "HB-KIA-008",
      nameFa: "کیف مدیریتی کیان",
      nameEn: "Kian Executive Leather Carryall",
      shortDescriptionFa: "کیف ساختارمند تمام‌چرم اسپرسو تیره مناسب لپ‌تاپ، اسناد و جلسات رسمی.",
      shortDescriptionEn: "Structured executive carryall in dark espresso full-grain leather with minimal brass zip.",
      descriptionFa:
        "طراحی بدون جنسیت و رسمی با چرم تمام‌دانه ضخیم اسپرسو، زیپ فلزی روان YKK Excella با روکش طلایی شامپاینی، محفظه ضربه‌گیر لپ‌تاپ ۱۵ اینچ و دسته‌های گرد دست‌دوز.",
      descriptionEn:
        "A refined architectural carryall engineered for executives. Crafted from thick full-grain espresso leather with a padded 15-inch laptop sleeve and smooth brushed brass Excella zipper.",
      productType: "simple",
      regularPriceRial: tomanToRial(26500000),
      salePriceRial: tomanToRial(23900000),
      stockQuantity: 5,
      weightGrams: 1080,
      dimensionsCm: { width: 40, height: 30, depth: 12, strapDrop: 18 },
      materialFa: "چرم گوساله تمام‌دانه اسپرسو",
      materialEn: "Full-grain espresso calfskin",
      liningFa: "کتان ضخیم ذغالی با تریم چرم",
      liningEn: "Charcoal herringbone canvas with leather trim",
      hardwareFa: "زیپ فلزی Excella طلایی شامپاینی",
      hardwareEn: "Brushed gold Excella metal zipper",
      originFa: "دست‌دوز در آتلیه کیف هستی — تهران",
      originEn: "Handcrafted at Hasti Atelier, Tehran",
      categorySlug: "tote-bags",
      ribbonCode: "SIGNATURE",
      isFeatured: false,
      isNew: false,
      isOnSale: true,
      gallery: [
        { url: "/images/bag-espresso-brief.jpg", altFa: "کیف مدیریتی کیان اسپرسو", altEn: "Kian Executive Carryall", isPrimary: true },
        { url: "/images/atelier-craft.jpg", altFa: "آتلیه هستی", altEn: "Atelier detail" },
      ],
      variations: [],
    },
  ];

  const productIdMap = new Map<string, number>();

  for (const p of productSeeds) {
    const existing = await db
      .select()
      .from(products)
      .where(eq(products.slug, p.slug))
      .limit(1);

    let productId: number;
    if (existing[0]) {
      productId = existing[0].id;
      // Ensure existing seeded products always hold at least 3 gallery images
      const curGallery = existing[0].gallery ?? [];
      if (curGallery.length < 3) {
        const padded = [
          ...curGallery,
          { url: "/images/hero-campaign.jpg", altFa: `${p.nameFa} — نمای کمپین`, altEn: `${p.nameEn} campaign view` },
          { url: "/images/atelier-craft.jpg", altFa: `${p.nameFa} — جزئیات دوخت دستی`, altEn: `${p.nameEn} craft detail` },
        ]
          .filter((item, idx, arr) => arr.findIndex((x) => x.url === item.url) === idx)
          .slice(0, 3);
        await db.update(products).set({ gallery: padded, updatedAt: new Date() }).where(eq(products.id, productId));
      }
    } else {
      const [inserted] = await db
        .insert(products)
        .values({
          slug: p.slug,
          sku: p.sku,
          nameFa: p.nameFa,
          nameEn: p.nameEn,
          shortDescriptionFa: p.shortDescriptionFa,
          shortDescriptionEn: p.shortDescriptionEn,
          descriptionFa: p.descriptionFa,
          descriptionEn: p.descriptionEn,
          status: "published",
          productType: p.productType,
          regularPriceRial: p.regularPriceRial,
          salePriceRial: p.salePriceRial,
          stockStatus: p.stockQuantity > 0 ? "instock" : "outofstock",
          manageStock: true,
          stockQuantity: p.stockQuantity,
          lowStockThreshold: 3,
          weightGrams: p.weightGrams,
          dimensionsCm: p.dimensionsCm,
          materialFa: p.materialFa,
          materialEn: p.materialEn,
          liningFa: p.liningFa,
          liningEn: p.liningEn,
          hardwareFa: p.hardwareFa,
          hardwareEn: p.hardwareEn,
          originFa: p.originFa,
          originEn: p.originEn,
          gallery: p.gallery,
          categoryId: categoryMap.get(p.categorySlug) ?? null,
          ribbonCode: p.ribbonCode,
          isFeatured: p.isFeatured,
          isNew: p.isNew,
          isOnSale: p.isOnSale,
          metadata: { collection: "AW-1404", warranty: "Lifetime Atelier Care" },
          isSampleData: true,
        })
        .returning();
      productId = inserted.id;

      for (const v of p.variations) {
        await db
          .insert(productVariations)
          .values({
            productId,
            sku: v.sku,
            attributes: v.attributes,
            labelFa: v.labelFa,
            labelEn: v.labelEn,
            swatchHex: v.swatchHex,
            regularPriceRial: v.regularPriceRial,
            salePriceRial: v.salePriceRial,
            stockQuantity: v.stockQuantity,
            stockStatus: v.stockQuantity > 0 ? "instock" : "outofstock",
            imageUrl: v.imageUrl,
            isActive: true,
          })
          .onConflictDoNothing({ target: productVariations.sku });
      }
    }
    productIdMap.set(p.slug, productId);
  }

  // 6. Approved sample reviews
  const existingReviews = await db.select().from(productReviews).limit(1);
  if (existingReviews.length === 0) {
    const aureliaId = productIdMap.get("aurelia-top-handle");
    const nocturneId = productIdMap.get("nocturne-evening-clutch");
    const daryaId = productIdMap.get("darya-crescent-shoulder");
    const solsticeId = productIdMap.get("solstice-saddle-tote");

    const revRows = [
      aureliaId && {
        productId: aureliaId,
        userId: demoUser.id,
        authorName: "سارا فرهادی",
        authorEmail: "sara@example.ir",
        rating: 5,
        title: "کیفیت دوخت و یراق بی‌نظیر",
        comment:
          "رنگ طلایی قفل دقیقاً همان ظرافت شامپاینی است که دنبال آن بودم. بسته‌بندی مشکی مات و بوی چرم طبیعی حس خرید از یک مزون اروپایی را دارد.",
        status: "approved",
        isVerifiedPurchase: true,
      },
      aureliaId && {
        productId: aureliaId,
        userId: null,
        authorName: "نیلوفر کریمی",
        authorEmail: "niloofar@example.ir",
        rating: 5,
        title: "ایستایی عالی",
        comment: "حتی وقتی کیف کامل پر نیست فرم ذوزنقه‌ای خودش را کاملاً حفظ می‌کند. بسیار راضی‌ام.",
        status: "approved",
        isVerifiedPurchase: true,
      },
      nocturneId && {
        productId: nocturneId,
        userId: null,
        authorName: "مهسا رضایی",
        authorEmail: "mahsa@example.ir",
        rating: 5,
        title: "شیک و مینیمال برای مهمانی",
        comment: "زنجیر ظریفش خیلی کاربردی است و گوشی بزرگ هم به‌راحتی داخلش جا می‌شود.",
        status: "approved",
        isVerifiedPurchase: true,
      },
      daryaId && {
        productId: daryaId,
        userId: null,
        authorName: "الهام صادقی",
        authorEmail: "elham@example.ir",
        rating: 4,
        title: "رنگ عاجی فوق‌العاده",
        comment: "چرم بسیار نرم و سبکی دارد. با مانتو مشکی و شتری ترکیب بی‌نظیری می‌شود.",
        status: "approved",
        isVerifiedPurchase: false,
      },
      solsticeId && {
        productId: solsticeId,
        userId: null,
        authorName: "پریسا محمدی",
        authorEmail: "parisa@example.ir",
        rating: 5,
        title: "مناسب محیط کار",
        comment: "مک‌بوک ۱۴ اینچ و دفترم راحت جا می‌گیرد و دسته‌هایش روی شانه اذیت نمی‌کند.",
        status: "approved",
        isVerifiedPurchase: true,
      },
    ].filter(Boolean) as Array<typeof productReviews.$inferInsert>;

    if (revRows.length > 0) {
      await db.insert(productReviews).values(revRows);
      if (aureliaId) {
        await db.update(products).set({ averageRating: 5, reviewCount: 2 }).where(eq(products.id, aureliaId));
      }
      if (nocturneId) {
        await db.update(products).set({ averageRating: 5, reviewCount: 1 }).where(eq(products.id, nocturneId));
      }
      if (daryaId) {
        await db.update(products).set({ averageRating: 4, reviewCount: 1 }).where(eq(products.id, daryaId));
      }
      if (solsticeId) {
        await db.update(products).set({ averageRating: 5, reviewCount: 1 }).where(eq(products.id, solsticeId));
      }
    }
  }

  // 7. Coupons
  const couponSeeds = [
    {
      code: "HASTI10",
      descriptionFa: "۱۰٪ تخفیف ویژه اعضای باشگاه هستی (تا سقف ۳ میلیون تومان)",
      descriptionEn: "10% off for private clientele (up to 3,000,000 Toman)",
      discountType: "percent",
      amount: 10,
      minOrderRial: tomanToRial(8000000),
      maxDiscountRial: tomanToRial(3000000),
      usageLimit: 200,
      usageCount: 1,
      isActive: true,
    },
    {
      code: "WELCOME500",
      descriptionFa: "۵۰۰,۰۰۰ تومان هدیه اولین سفارش",
      descriptionEn: "500,000 Toman welcome gift on first order",
      discountType: "fixed_rial",
      amount: tomanToRial(500000),
      minOrderRial: tomanToRial(5000000),
      maxDiscountRial: null,
      usageLimit: 500,
      usageCount: 0,
      isActive: true,
    },
  ];
  for (const c of couponSeeds) {
    await db.insert(coupons).values(c).onConflictDoNothing({ target: coupons.code });
  }

  // 8. ShippingTaxLocations for Iran (IR) — explicit rules, tax default 0% (no assumed tax)
  const locationSeeds = [
    {
      countryCode: "IR",
      provinceCode: "TEH",
      provinceNameFa: "تهران",
      provinceNameEn: "Tehran",
      methods: [
        {
          id: "tehran-atelier-courier",
          titleFa: "سفیر اختصاصی کیف هستی (تهران)",
          titleEn: "Hasti Dedicated Atelier Courier (Tehran)",
          costRial: tomanToRial(180000),
          freeOverRial: tomanToRial(15000000),
          estimatedDaysFa: "۱ تا ۲ روز کاری",
          estimatedDaysEn: "1–2 business days",
          enabled: true,
        },
        {
          id: "tehran-express-same-day",
          titleFa: "ارسال فوری همان‌روز (بیمه‌شده)",
          titleEn: "Same-Day Insured Express Courier",
          costRial: tomanToRial(320000),
          freeOverRial: null,
          estimatedDaysFa: "کمتر از ۴ ساعت (ساعات کاری)",
          estimatedDaysEn: "Under 4 hours (business hours)",
          enabled: true,
        },
      ],
      taxRatePercent: 0,
      taxLabelFa: "مالیات بر ارزش افزوده (تنظیم‌پذیر در پنل)",
      taxLabelEn: "VAT (Configurable)",
      isActive: true,
      priority: 1,
    },
    {
      countryCode: "IR",
      provinceCode: "ALB",
      provinceNameFa: "البرز",
      provinceNameEn: "Alborz",
      methods: [
        {
          id: "alborz-courier",
          titleFa: "پیک ویژه البرز (بیمه‌شده)",
          titleEn: "Alborz Insured Courier",
          costRial: tomanToRial(240000),
          freeOverRial: tomanToRial(20000000),
          estimatedDaysFa: "۱ تا ۲ روز کاری",
          estimatedDaysEn: "1–2 business days",
          enabled: true,
        },
      ],
      taxRatePercent: 0,
      taxLabelFa: "مالیات بر ارزش افزوده",
      taxLabelEn: "VAT",
      isActive: true,
      priority: 2,
    },
    {
      countryCode: "IR",
      provinceCode: "*",
      provinceNameFa: "سایر استان‌های ایران",
      provinceNameEn: "All Other Iranian Provinces",
      methods: [
        {
          id: "iran-pishtaz-insured",
          titleFa: "پست پیشتاز ویژه با بیمه کامل",
          titleEn: "Insured National Express Post (Pishtaz)",
          costRial: tomanToRial(220000),
          freeOverRial: tomanToRial(25000000),
          estimatedDaysFa: "۲ تا ۴ روز کاری",
          estimatedDaysEn: "2–4 business days",
          enabled: true,
        },
        {
          id: "iran-tipax-insured",
          titleFa: "تیپاکس اکسپرس بیمه‌شده",
          titleEn: "Tipax Insured Express",
          costRial: tomanToRial(350000),
          freeOverRial: null,
          estimatedDaysFa: "۱ تا ۳ روز کاری",
          estimatedDaysEn: "1–3 business days",
          enabled: true,
        },
      ],
      taxRatePercent: 0,
      taxLabelFa: "مالیات بر ارزش افزوده",
      taxLabelEn: "VAT",
      isActive: true,
      priority: 99,
    },
  ];
  for (const loc of locationSeeds) {
    await db.insert(shippingTaxLocations).values(loc).onConflictDoNothing();
  }

  // 9. Payment Gateways (Zarinpal strictly DISABLED until merchant secret is configured!)
  const gatewaySeeds: Array<typeof paymentGateways.$inferInsert> = [
    {
      code: "bank_transfer",
      titleFa: "انتقال بانکی / کارت به کارت (نیازمند تأیید)",
      titleEn: "Direct Bank Transfer (Manual Verification)",
      descriptionFa: "ثبت سفارش و واریز مبلغ دقیق به حساب رسمی آتلیه و تأیید توسط مدیر.",
      descriptionEn: "Transfer the exact order total to the official atelier bank account for admin verification.",
      isEnabled: true,
      isSandbox: false,
      configMeta: {
        requiresManualVerification: "true",
        settlementCurrency: "IRR",
      },
      instructionsFa:
        "لطفاً پس از ثبت سفارش، شماره کارت/شبا را از پشتیبانی رسمی کیف هستی یا تنظیمات ایمیل دریافت و فیش واریزی را همراه با شماره سفارش ارسال فرمایید.",
      instructionsEn:
        "After placing your order, complete the transfer using the store bank instructions and provide your receipt reference with your order number.",
      sortOrder: 1,
    },
    {
      code: "cod",
      titleFa: "پرداخت در محل هنگام تحویل",
      titleEn: "Cash on Delivery (COD)",
      descriptionFa: "پرداخت از طریق دستگاه کارت‌خوان سیار هنگام تحویل سفارش.",
      descriptionEn: "Pay via mobile POS terminal or cash when your courier delivers the parcel.",
      isEnabled: true,
      isSandbox: false,
      configMeta: { settlementCurrency: "IRR" },
      instructionsFa: "مبلغ سفارش هنگام تحویل توسط سفیر دریافت و سپس وضعیت پرداخت توسط مدیریت تأیید می‌شود.",
      instructionsEn: "Payment will be collected upon delivery and confirmed by atelier staff.",
      sortOrder: 2,
    },
    {
      code: "zarinpal",
      titleFa: "درگاه آنلاین زرین‌پال (غیرفعال — نیازمند کلید اتصال)",
      titleEn: "Zarinpal Online Gateway (Inactive — Secret Required)",
      descriptionFa:
        "آداپتور قابل توسعه زرین‌پال v4 آماده است؛ تا زمان تنظیم ZARINPAL_MERCHANT_ID روی سرور غیرفعال می‌ماند.",
      descriptionEn:
        "Extensible Zarinpal v4 adapter scaffolded; stays inactive until ZARINPAL_MERCHANT_ID is configured on the server.",
      isEnabled: false,
      isSandbox: true,
      configMeta: {
        requiredEnvSecret: "ZARINPAL_MERCHANT_ID",
        apiVersion: "v4",
        settlementCurrency: "IRR",
      },
      instructionsFa: "برای فعال‌سازی، متغیر محیطی ZARINPAL_MERCHANT_ID را در سرور تنظیم و سپس از پنل مدیریت فعال کنید.",
      instructionsEn: "Set ZARINPAL_MERCHANT_ID on the server before activating this adapter.",
      sortOrder: 3,
    },
  ];
  for (const gw of gatewaySeeds) {
    await db
      .insert(paymentGateways)
      .values(gw)
      .onConflictDoNothing({ target: paymentGateways.code });
  }

  // 10. Store Settings
  const settingsSeeds = [
    { group: "general", key: "store_name_fa", value: "کیف هستی" },
    { group: "general", key: "store_name_en", value: "HASTI BAGS" },
    { group: "general", key: "tagline_fa", value: "زیبایی در جزئیات، اصالت در انتخاب" },
    { group: "general", key: "tagline_en", value: "The Art of Carrying Elegance" },
    { group: "general", key: "canonical_currency_iso", value: "IRR" },
    { group: "general", key: "display_currency_unit_fa", value: "تومان" },
    { group: "general", key: "display_currency_unit_en", value: "Toman" },
    { group: "general", key: "default_country", value: "IR" },
    { group: "general", key: "default_locale", value: "fa" },
    { group: "general", key: "support_email", value: "concierge@hastibags.ir" },
    { group: "general", key: "support_phone", value: "۰۲۱-۲۲۰۴۸۹۱۰" },
    { group: "general", key: "atelier_address_fa", value: "تهران، خیابان فرشته، گالری و آتلیه کیف هستی (بازدید با هماهنگی)" },
    { group: "general", key: "atelier_address_en", value: "Fereshteh Ave, Tehran — Hasti Bags Private Atelier (By Appointment)" },
    { group: "general", key: "instagram_handle", value: "@hastibags" },
    { group: "inventory", key: "manage_stock_default", value: true },
    { group: "inventory", key: "low_stock_threshold", value: 3 },
    { group: "inventory", key: "hold_stock_minutes", value: 30 },
    { group: "inventory", key: "hide_out_of_stock", value: false },
    { group: "emails", key: "from_name", value: "HASTI BAGS | کیف هستی" },
    { group: "emails", key: "from_address", value: "noreply@hastibags.ir" },
    { group: "emails", key: "notify_admin_new_order", value: true },
    { group: "emails", key: "notify_customer_order_status", value: true },
    { group: "emails", key: "smtp_provider_status", value: "local_log_only" },
    { group: "security", key: "require_order_key_for_guests", value: true },
    { group: "security", key: "webhook_ssrf_guard", value: true },
    { group: "appearance", key: "theme_palette", value: "gold-black" },
    { group: "appearance", key: "image_shape", value: "square" },
    { group: "appearance", key: "display_currency", value: "TOMAN" },
    { group: "appearance", key: "usd_rate_toman", value: 85000 },
    { group: "appearance", key: "hero_bg_url", value: "/images/hero-campaign.jpg" },
    { group: "appearance", key: "atelier_bg_url", value: "/images/atelier-craft.jpg" },
    { group: "appearance", key: "site_bg_image_url", value: "" },
    { group: "appearance", key: "site_bg_opacity", value: 12 },
    { group: "appearance", key: "shop_banner_url", value: "" },
    { group: "appearance", key: "newsletter_bg_url", value: "" },
  ];
  for (const s of settingsSeeds) {
    await db
      .insert(storeSettings)
      .values(s)
      .onConflictDoNothing({ target: storeSettings.key });
  }

  // 11. Site Content
  const contentSeeds: Array<typeof siteContents.$inferInsert> = [
    {
      sectionKey: "hero",
      localeData: {
        fa: {
          eyebrow: "کالکشن اختصاصی پاییز و زمستان ۱۴۰۴",
          title: "زیبایی در جزئیات، اصالت در انتخاب",
          subtitle:
            "کیف‌های چرم طبیعی دست‌دوز با هندسه معماری و یراق‌آلات برنجی طلایی شامپاینی — طراحی‌شده برای زنانی که به لوکس بودن آرام باور دارند.",
          ctaPrimary: "مشاهده کالکشن",
          ctaSecondary: "جدیدترین طراحی‌ها",
        },
        en: {
          eyebrow: "AUTUMN / WINTER ATELIER EDITION",
          title: "The Art of Carrying Elegance",
          subtitle:
            "Hand-stitched full-grain leather handbags defined by architectural restraint and brushed champagne-gold hardware.",
          ctaPrimary: "Explore Collection",
          ctaSecondary: "New Arrivals",
        },
      },
      mediaUrls: ["/images/hero-campaign.jpg"],
    },
    {
      sectionKey: "atelier",
      localeData: {
        fa: {
          eyebrow: "داستان آتلیه کیف هستی",
          title: "هر دوخت، امضای ماندگاری است",
          body: "در آتلیه کیف هستی، تولید انبوه معنایی ندارد. هر قطعه از انتخاب دقیق پوست چرم گوساله، برش دستی، لبه‌پردازی چهارمرحله‌ای تا نصب یراق‌آلات برنجی با آبکاری طلایی شامپاینی، توسط استادکاران باتجربه کنترل می‌شود.",
        },
        en: {
          eyebrow: "THE HASTI ATELIER",
          title: "Every Stitch, A Quiet Signature",
          body: "Mass production has no place inside the Hasti Atelier. Each handbag is individually cut, four-coat edge-burnished, hand saddle-stitched, and fitted with brushed champagne-gold brass hardware.",
        },
      },
      mediaUrls: ["/images/atelier-craft.jpg"],
    },
  ];
  for (const c of contentSeeds) {
    await db
      .insert(siteContents)
      .values(c)
      .onConflictDoNothing({ target: siteContents.sectionKey });
  }

  // 12. Sample Media Registry entries for existing studio images
  const studioFiles = [
    "hero-campaign.jpg",
    "bag-aurelia-black.jpg",
    "bag-nocturne-clutch.jpg",
    "bag-solstice-tote.jpg",
    "bag-ivory-shoulder.jpg",
    "bag-emerald-mini.jpg",
    "bag-burgundy-satchel.jpg",
    "bag-taupe-bucket.jpg",
    "bag-espresso-brief.jpg",
    "atelier-craft.jpg",
  ];
  for (const fn of studioFiles) {
    await db
      .insert(uploadedMedia)
      .values({
        fileName: fn,
        originalName: fn,
        mimeType: "image/jpeg",
        sizeBytes: 245000,
        url: `/images/${fn}`,
        uploadedByUserId: adminUser.id,
      })
      .onConflictDoNothing({ target: uploadedMedia.fileName });
  }

  // 13. Seeded Sample Orders for Admin Analytics & Account History (marked isSampleData: true)
  const existingOrder = await db.select().from(orders).limit(1);
  if (existingOrder.length === 0) {
    const aureliaId = productIdMap.get("aurelia-top-handle")!;
    const nocturneId = productIdMap.get("nocturne-evening-clutch")!;
    const solsticeId = productIdMap.get("solstice-saddle-tote")!;
    const now = Date.now();

    const sampleAddr = {
      firstName: "سارا",
      lastName: "فرهادی",
      phone: "09123456789",
      countryCode: "IR",
      provinceCode: "TEH",
      provinceName: "تهران",
      city: "تهران",
      addressLine1: "خیابان فرشته، خیابان بوسنی، پلاک ۲۴",
      addressLine2: "طبقه ۴، واحد ۸",
      postalCode: "1964912345",
    };

    const [o1] = await db
      .insert(orders)
      .values({
        orderNumber: "HB-1404-1001",
        orderKey: "hbo_sample_1001_sara_key",
        idempotencyKey: "seed-order-1001",
        userId: demoUser.id,
        customerId: demoCustomer.id,
        customerEmail: "sara@example.ir",
        customerPhone: "09123456789",
        customerName: "سارا فرهادی",
        status: "delivered",
        paymentStatus: "paid",
        paymentGatewayCode: "bank_transfer",
        paymentReference: "SEED-REF-1001",
        currency: "IRR",
        lineItems: [
          {
            lineId: "seed-1",
            productId: aureliaId,
            variationId: null,
            sku: "HB-AUR-001-BLK",
            slug: "aurelia-top-handle",
            nameFa: "کیف دستی آئورلیا",
            nameEn: "Aurelia Structured Top-Handle",
            variationLabelFa: "مشکی مات / متوسط",
            variationLabelEn: "Matte Black / Medium",
            imageUrl: "/images/bag-aurelia-black.jpg",
            unitPriceRial: tomanToRial(18500000),
            regularUnitPriceRial: tomanToRial(18500000),
            quantity: 1,
            lineTotalRial: tomanToRial(18500000),
          },
        ],
        subtotalRial: tomanToRial(18500000),
        discountRial: 0,
        shippingRial: 0,
        taxRial: 0,
        totalRial: tomanToRial(18500000),
        shippingMethodId: "tehran-atelier-courier",
        shippingMethodTitleFa: "سفیر اختصاصی کیف هستی (تهران)",
        shippingMethodTitleEn: "Hasti Dedicated Atelier Courier (Tehran)",
        billingAddress: sampleAddr,
        shippingAddress: sampleAddr,
        trackingCode: "HST-TEH-88412",
        isSampleData: true,
        paidAt: new Date(now - 6 * 86400000),
        createdAt: new Date(now - 6 * 86400000),
        updatedAt: new Date(now - 4 * 86400000),
      })
      .returning();

    await db.insert(orderNotes).values({
      orderId: o1.id,
      authorId: adminUser.id,
      authorName: adminUser.fullName,
      content: "واریز بانکی تأیید و بسته با جعبه اختصاصی تحویل سفیر شد. (سفارش نمونه)",
      isCustomerNote: true,
    });

    await db.insert(orders).values({
      orderNumber: "HB-1404-1002",
      orderKey: generateOrderKey(),
      idempotencyKey: "seed-order-1002",
      userId: demoUser.id,
      customerId: demoCustomer.id,
      customerEmail: "sara@example.ir",
      customerPhone: "09123456789",
      customerName: "سارا فرهادی",
      status: "processing",
      paymentStatus: "paid",
      paymentGatewayCode: "bank_transfer",
      paymentReference: "SEED-REF-1002",
      currency: "IRR",
      lineItems: [
        {
          lineId: "seed-2",
          productId: nocturneId,
          variationId: null,
          sku: "HB-NOC-002",
          slug: "nocturne-evening-clutch",
          nameFa: "کلاچ شبانه نوکتورنه",
          nameEn: "Nocturne Satin-Leather Clutch",
          imageUrl: "/images/bag-nocturne-clutch.jpg",
          unitPriceRial: tomanToRial(12800000),
          regularUnitPriceRial: tomanToRial(12800000),
          quantity: 1,
          lineTotalRial: tomanToRial(12800000),
        },
      ],
      subtotalRial: tomanToRial(12800000),
      discountRial: 0,
      shippingRial: tomanToRial(180000),
      taxRial: 0,
      totalRial: tomanToRial(12980000),
      shippingMethodId: "tehran-atelier-courier",
      shippingMethodTitleFa: "سفیر اختصاصی کیف هستی (تهران)",
      shippingMethodTitleEn: "Hasti Dedicated Atelier Courier (Tehran)",
      billingAddress: sampleAddr,
      shippingAddress: sampleAddr,
      isSampleData: true,
      paidAt: new Date(now - 2 * 86400000),
      createdAt: new Date(now - 2 * 86400000),
      updatedAt: new Date(now - 2 * 86400000),
    });

    const isfAddr = {
      firstName: "مریم",
      lastName: "احمدی",
      phone: "09131112233",
      countryCode: "IR",
      provinceCode: "ISF",
      provinceName: "اصفهان",
      city: "اصفهان",
      addressLine1: "خیابان چهارباغ بالا، کوچه ۱۲، پلاک ۹",
      postalCode: "8163612345",
    };

    await db.insert(orders).values({
      orderNumber: "HB-1404-1003",
      orderKey: generateOrderKey(),
      idempotencyKey: "seed-order-1003",
      userId: null,
      customerId: null,
      customerEmail: "maryam.sample@example.ir",
      customerPhone: "09131112233",
      customerName: "مریم احمدی",
      status: "awaiting_verification",
      paymentStatus: "pending",
      paymentGatewayCode: "bank_transfer",
      currency: "IRR",
      lineItems: [
        {
          lineId: "seed-3",
          productId: solsticeId,
          variationId: null,
          sku: "HB-SOL-003-COG-L",
          slug: "solstice-saddle-tote",
          nameFa: "توت بگ سولستیس",
          nameEn: "Solstice Architectural Tote",
          variationLabelFa: "عسلی کنیاکی / بزرگ",
          variationLabelEn: "Cognac Saddle / Large",
          imageUrl: "/images/bag-solstice-tote.jpg",
          unitPriceRial: tomanToRial(19800000),
          regularUnitPriceRial: tomanToRial(22400000),
          quantity: 1,
          lineTotalRial: tomanToRial(19800000),
        },
      ],
      subtotalRial: tomanToRial(19800000),
      discountRial: tomanToRial(1980000),
      shippingRial: tomanToRial(220000),
      taxRial: 0,
      totalRial: tomanToRial(18040000),
      couponCode: "HASTI10",
      shippingMethodId: "iran-pishtaz-insured",
      shippingMethodTitleFa: "پست پیشتاز ویژه با بیمه کامل",
      shippingMethodTitleEn: "Insured National Express Post (Pishtaz)",
      billingAddress: isfAddr,
      shippingAddress: isfAddr,
      isSampleData: true,
      createdAt: new Date(now - 1 * 86400000),
      updatedAt: new Date(now - 1 * 86400000),
    });

    await db.insert(emailLogs).values({
      recipient: "sara@example.ir",
      subject: "تأیید ثبت سفارش HB-1404-1001 — کیف هستی",
      templateCode: "order_confirmation",
      status: "logged",
      payload: { orderNumber: "HB-1404-1001", sample: true },
      errorMessage: "No external SMTP provider configured; recorded locally in EmailLog.",
    });
  }

  console.log("HASTI BAGS database seed complete.");
}

if (require.main === module) {
  runSeed()
    .then(async () => {
      await pool.end();
      process.exit(0);
    })
    .catch(async (err) => {
      console.error("Seed failed:", err);
      await pool.end();
      process.exit(1);
    });
}
