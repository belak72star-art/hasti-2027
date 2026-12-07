import {
  pgTable,
  serial,
  text,
  integer,
  bigint,
  boolean,
  doublePrecision,
  timestamp,
  jsonb,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";

export interface AddressRecord {
  id?: string;
  label?: string;
  firstName: string;
  lastName: string;
  phone: string;
  countryCode: string; // e.g. 'IR'
  provinceCode: string; // e.g. 'TEH'
  provinceName: string;
  city: string;
  addressLine1: string;
  addressLine2?: string;
  postalCode: string;
}

export interface GalleryImage {
  url: string;
  altFa: string;
  altEn: string;
  isPrimary?: boolean;
}

export interface ProductDimensions {
  width: number;
  height: number;
  depth: number;
  strapDrop?: number;
}

export interface CartItemRecord {
  lineId: string;
  productId: number;
  variationId: number | null;
  quantity: number;
}

export interface OrderLineItemSnapshot {
  lineId: string;
  productId: number;
  variationId: number | null;
  sku: string;
  slug: string;
  nameFa: string;
  nameEn: string;
  variationLabelFa?: string;
  variationLabelEn?: string;
  imageUrl: string;
  unitPriceRial: number;
  regularUnitPriceRial: number;
  quantity: number;
  lineTotalRial: number;
}

export interface ShippingMethodConfig {
  id: string;
  titleFa: string;
  titleEn: string;
  costRial: number;
  freeOverRial: number | null;
  estimatedDaysFa: string;
  estimatedDaysEn: string;
  enabled: boolean;
}

export const users = pgTable(
  "users",
  {
    id: serial("id").primaryKey(),
    email: text("email").notNull().unique(),
    passwordHash: text("password_hash").notNull(),
    role: text("role").notNull().default("customer"), // 'customer' | 'admin'
    fullName: text("full_name").notNull(),
    phone: text("phone"),
    preferredLocale: text("preferred_locale").notNull().default("fa"),
    isActive: boolean("is_active").notNull().default(true),
    resetTokenHash: text("reset_token_hash"),
    resetTokenExpiresAt: timestamp("reset_token_expires_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("users_role_idx").on(table.role)]
);

export const sessions = pgTable(
  "sessions",
  {
    id: serial("id").primaryKey(),
    tokenHash: text("token_hash").notNull().unique(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    userAgent: text("user_agent"),
    ipAddress: text("ip_address"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("sessions_user_idx").on(table.userId)]
);

export const customers = pgTable(
  "commerce_customers",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .unique()
      .references(() => users.id, { onDelete: "set null" }),
    email: text("email").notNull().unique(),
    fullName: text("full_name").notNull(),
    phone: text("phone"),
    defaultBillingAddress: jsonb("default_billing_address").$type<AddressRecord | null>(),
    defaultShippingAddress: jsonb("default_shipping_address").$type<AddressRecord | null>(),
    savedAddresses: jsonb("saved_addresses").$type<AddressRecord[]>().notNull().default([]),
    totalOrders: integer("total_orders").notNull().default(0),
    totalSpentRial: bigint("total_spent_rial", { mode: "number" }).notNull().default(0),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  }
);

export const productCategories = pgTable("commerce_product_categories", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  nameFa: text("name_fa").notNull(),
  nameEn: text("name_en").notNull(),
  descriptionFa: text("description_fa"),
  descriptionEn: text("description_en"),
  imageUrl: text("image_url"),
  parentId: integer("parent_id"),
  sortOrder: integer("sort_order").notNull().default(0),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const productRibbons = pgTable("commerce_product_ribbons", {
  id: serial("id").primaryKey(),
  code: text("code").notNull().unique(),
  labelFa: text("label_fa").notNull(),
  labelEn: text("label_en").notNull(),
  bgColor: text("bg_color").notNull().default("#C6A15B"),
  textColor: text("text_color").notNull().default("#080808"),
  isActive: boolean("is_active").notNull().default(true),
});

export const productAttributes = pgTable("commerce_product_attributes", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  nameFa: text("name_fa").notNull(),
  nameEn: text("name_en").notNull(),
  type: text("type").notNull().default("select"), // 'color' | 'select' | 'text'
  sortOrder: integer("sort_order").notNull().default(0),
});

export const productAttributeTerms = pgTable(
  "commerce_product_attribute_terms",
  {
    id: serial("id").primaryKey(),
    attributeId: integer("attribute_id")
      .notNull()
      .references(() => productAttributes.id, { onDelete: "cascade" }),
    slug: text("slug").notNull(),
    nameFa: text("name_fa").notNull(),
    nameEn: text("name_en").notNull(),
    swatchHex: text("swatch_hex"),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (table) => [uniqueIndex("attr_term_unique_idx").on(table.attributeId, table.slug)]
);

export const products = pgTable(
  "commerce_products",
  {
    id: serial("id").primaryKey(),
    slug: text("slug").notNull().unique(),
    sku: text("sku").notNull().unique(),
    nameFa: text("name_fa").notNull(),
    nameEn: text("name_en").notNull(),
    shortDescriptionFa: text("short_description_fa"),
    shortDescriptionEn: text("short_description_en"),
    descriptionFa: text("description_fa"),
    descriptionEn: text("description_en"),
    status: text("status").notNull().default("published"), // 'published' | 'draft' | 'archived'
    productType: text("product_type").notNull().default("simple"), // 'simple' | 'variable'
    regularPriceRial: bigint("regular_price_rial", { mode: "number" }).notNull(),
    salePriceRial: bigint("sale_price_rial", { mode: "number" }),
    stockStatus: text("stock_status").notNull().default("instock"), // 'instock' | 'outofstock' | 'backorder'
    manageStock: boolean("manage_stock").notNull().default(true),
    stockQuantity: integer("stock_quantity").notNull().default(0),
    lowStockThreshold: integer("low_stock_threshold").notNull().default(3),
    weightGrams: integer("weight_grams").default(650),
    dimensionsCm: jsonb("dimensions_cm").$type<ProductDimensions | null>(),
    materialFa: text("material_fa"),
    materialEn: text("material_en"),
    liningFa: text("lining_fa"),
    liningEn: text("lining_en"),
    hardwareFa: text("hardware_fa"),
    hardwareEn: text("hardware_en"),
    originFa: text("origin_fa"),
    originEn: text("origin_en"),
    gallery: jsonb("gallery").$type<GalleryImage[]>().notNull().default([]),
    categoryId: integer("category_id").references(() => productCategories.id, {
      onDelete: "set null",
    }),
    ribbonCode: text("ribbon_code"),
    isFeatured: boolean("is_featured").notNull().default(false),
    isNew: boolean("is_new").notNull().default(false),
    isOnSale: boolean("is_on_sale").notNull().default(false),
    metadata: jsonb("metadata").$type<Record<string, string>>().notNull().default({}),
    averageRating: doublePrecision("average_rating").notNull().default(0),
    reviewCount: integer("review_count").notNull().default(0),
    isSampleData: boolean("is_sample_data").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("products_status_idx").on(table.status),
    index("products_category_idx").on(table.categoryId),
  ]
);

export const productVariations = pgTable(
  "commerce_product_variations",
  {
    id: serial("id").primaryKey(),
    productId: integer("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    sku: text("sku").notNull().unique(),
    attributes: jsonb("attributes").$type<Record<string, string>>().notNull().default({}),
    labelFa: text("label_fa").notNull(),
    labelEn: text("label_en").notNull(),
    swatchHex: text("swatch_hex"),
    regularPriceRial: bigint("regular_price_rial", { mode: "number" }).notNull(),
    salePriceRial: bigint("sale_price_rial", { mode: "number" }),
    stockQuantity: integer("stock_quantity").notNull().default(0),
    stockStatus: text("stock_status").notNull().default("instock"),
    imageUrl: text("image_url"),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("variations_product_idx").on(table.productId)]
);

export const productReviews = pgTable(
  "commerce_product_reviews",
  {
    id: serial("id").primaryKey(),
    productId: integer("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    userId: integer("user_id").references(() => users.id, { onDelete: "set null" }),
    authorName: text("author_name").notNull(),
    authorEmail: text("author_email").notNull(),
    rating: integer("rating").notNull(),
    title: text("title"),
    comment: text("comment").notNull(),
    status: text("status").notNull().default("pending"), // 'pending' | 'approved' | 'rejected'
    isVerifiedPurchase: boolean("is_verified_purchase").notNull().default(false),
    adminReply: text("admin_reply"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("reviews_product_status_idx").on(table.productId, table.status)]
);

export const carts = pgTable(
  "commerce_carts",
  {
    id: serial("id").primaryKey(),
    cartTokenHash: text("cart_token_hash").notNull().unique(),
    userId: integer("user_id").references(() => users.id, { onDelete: "set null" }),
    couponCode: text("coupon_code"),
    shippingMethodId: text("shipping_method_id"),
    shippingProvince: text("shipping_province").default("TEH"),
    items: jsonb("items").$type<CartItemRecord[]>().notNull().default([]),
    currency: text("currency").notNull().default("IRR"),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("carts_user_idx").on(table.userId)]
);

export const coupons = pgTable("commerce_coupons", {
  id: serial("id").primaryKey(),
  code: text("code").notNull().unique(),
  descriptionFa: text("description_fa"),
  descriptionEn: text("description_en"),
  discountType: text("discount_type").notNull().default("percent"), // 'percent' | 'fixed_rial'
  amount: bigint("amount", { mode: "number" }).notNull(),
  minOrderRial: bigint("min_order_rial", { mode: "number" }).notNull().default(0),
  maxDiscountRial: bigint("max_discount_rial", { mode: "number" }),
  usageLimit: integer("usage_limit"),
  usageCount: integer("usage_count").notNull().default(0),
  expiresAt: timestamp("expires_at", { withTimezone: true }),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const shippingTaxLocations = pgTable(
  "commerce_shipping_tax_locations",
  {
    id: serial("id").primaryKey(),
    countryCode: text("country_code").notNull().default("IR"),
    provinceCode: text("province_code").notNull(), // '*' for default or 'TEH', 'ISF', etc.
    provinceNameFa: text("province_name_fa").notNull(),
    provinceNameEn: text("province_name_en").notNull(),
    methods: jsonb("methods").$type<ShippingMethodConfig[]>().notNull().default([]),
    taxRatePercent: doublePrecision("tax_rate_percent").notNull().default(0),
    taxLabelFa: text("tax_label_fa").notNull().default("مالیات بر ارزش افزوده"),
    taxLabelEn: text("tax_label_en").notNull().default("VAT"),
    isActive: boolean("is_active").notNull().default(true),
    priority: integer("priority").notNull().default(10),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [uniqueIndex("shipping_loc_unique_idx").on(table.countryCode, table.provinceCode)]
);

export const paymentGateways = pgTable("commerce_payment_gateways", {
  id: serial("id").primaryKey(),
  code: text("code").notNull().unique(), // 'zarinpal' | 'bank_transfer' | 'cod'
  titleFa: text("title_fa").notNull(),
  titleEn: text("title_en").notNull(),
  descriptionFa: text("description_fa"),
  descriptionEn: text("description_en"),
  isEnabled: boolean("is_enabled").notNull().default(false),
  isSandbox: boolean("is_sandbox").notNull().default(true),
  configMeta: jsonb("config_meta").$type<Record<string, string>>().notNull().default({}),
  instructionsFa: text("instructions_fa"),
  instructionsEn: text("instructions_en"),
  sortOrder: integer("sort_order").notNull().default(0),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const orders = pgTable(
  "commerce_orders",
  {
    id: serial("id").primaryKey(),
    orderNumber: text("order_number").notNull().unique(),
    orderKey: text("order_key").notNull().unique(),
    idempotencyKey: text("idempotency_key").unique(),
    userId: integer("user_id").references(() => users.id, { onDelete: "set null" }),
    customerId: integer("customer_id").references(() => customers.id, { onDelete: "set null" }),
    customerEmail: text("customer_email").notNull(),
    customerPhone: text("customer_phone").notNull(),
    customerName: text("customer_name").notNull(),
    status: text("status").notNull().default("pending_payment"),
    // 'pending_payment' | 'awaiting_verification' | 'processing' | 'shipped' | 'delivered' | 'cancelled' | 'refunded'
    paymentStatus: text("payment_status").notNull().default("unpaid"),
    // 'unpaid' | 'pending' | 'paid' | 'failed' | 'refunded' | 'partially_refunded'
    paymentGatewayCode: text("payment_gateway_code").notNull(),
    paymentReference: text("payment_reference").unique(),
    paymentAuthority: text("payment_authority"),
    currency: text("currency").notNull().default("IRR"),
    lineItems: jsonb("line_items").$type<OrderLineItemSnapshot[]>().notNull().default([]),
    subtotalRial: bigint("subtotal_rial", { mode: "number" }).notNull(),
    discountRial: bigint("discount_rial", { mode: "number" }).notNull().default(0),
    shippingRial: bigint("shipping_rial", { mode: "number" }).notNull().default(0),
    taxRial: bigint("tax_rial", { mode: "number" }).notNull().default(0),
    totalRial: bigint("total_rial", { mode: "number" }).notNull(),
    couponCode: text("coupon_code"),
    shippingMethodId: text("shipping_method_id"),
    shippingMethodTitleFa: text("shipping_method_title_fa"),
    shippingMethodTitleEn: text("shipping_method_title_en"),
    billingAddress: jsonb("billing_address").$type<AddressRecord>().notNull(),
    shippingAddress: jsonb("shipping_address").$type<AddressRecord>().notNull(),
    customerNote: text("customer_note"),
    trackingCode: text("tracking_code"),
    isSampleData: boolean("is_sample_data").notNull().default(false),
    paidAt: timestamp("paid_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("orders_user_idx").on(table.userId),
    index("orders_status_idx").on(table.status),
    index("orders_created_idx").on(table.createdAt),
  ]
);

export const orderNotes = pgTable("commerce_order_notes", {
  id: serial("id").primaryKey(),
  orderId: integer("order_id")
    .notNull()
    .references(() => orders.id, { onDelete: "cascade" }),
  authorId: integer("author_id").references(() => users.id, { onDelete: "set null" }),
  authorName: text("author_name").notNull(),
  content: text("content").notNull(),
  isCustomerNote: boolean("is_customer_note").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const orderRefunds = pgTable("commerce_order_refunds", {
  id: serial("id").primaryKey(),
  orderId: integer("order_id")
    .notNull()
    .references(() => orders.id, { onDelete: "cascade" }),
  amountRial: bigint("amount_rial", { mode: "number" }).notNull(),
  reason: text("reason").notNull(),
  status: text("status").notNull().default("completed"),
  createdByUserId: integer("created_by_user_id").references(() => users.id, {
    onDelete: "set null",
  }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const downloadPermissions = pgTable("commerce_download_permissions", {
  id: serial("id").primaryKey(),
  orderId: integer("order_id")
    .notNull()
    .references(() => orders.id, { onDelete: "cascade" }),
  productId: integer("product_id")
    .notNull()
    .references(() => products.id, { onDelete: "cascade" }),
  customerEmail: text("customer_email").notNull(),
  fileName: text("file_name").notNull(),
  fileUrl: text("file_url").notNull(),
  downloadsRemaining: integer("downloads_remaining").notNull().default(5),
  accessGrantedAt: timestamp("access_granted_at", { withTimezone: true }).defaultNow().notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }),
});

export const storeSettings = pgTable(
  "commerce_store_settings",
  {
    id: serial("id").primaryKey(),
    group: text("group").notNull(), // 'general' | 'inventory' | 'emails' | 'shipping' | 'payments' | 'security'
    key: text("key").notNull().unique(),
    value: jsonb("value").$type<unknown>().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("settings_group_idx").on(table.group)]
);

export const emailLogs = pgTable("commerce_email_logs", {
  id: serial("id").primaryKey(),
  recipient: text("recipient").notNull(),
  subject: text("subject").notNull(),
  templateCode: text("template_code").notNull(),
  status: text("status").notNull().default("logged"), // 'logged' | 'sent' | 'failed'
  payload: jsonb("payload").$type<Record<string, unknown>>().notNull().default({}),
  errorMessage: text("error_message"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const webhooks = pgTable("commerce_webhooks", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  topic: text("topic").notNull(),
  deliveryUrl: text("delivery_url").notNull(),
  secretEncrypted: text("secret_encrypted").notNull(),
  secretHint: text("secret_hint").notNull(),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const webhookDeliveries = pgTable("commerce_webhook_deliveries", {
  id: serial("id").primaryKey(),
  webhookId: integer("webhook_id")
    .notNull()
    .references(() => webhooks.id, { onDelete: "cascade" }),
  eventId: text("event_id").notNull(),
  topic: text("topic").notNull(),
  requestPayload: jsonb("request_payload").$type<Record<string, unknown>>().notNull(),
  responseStatus: integer("response_status"),
  responseBody: text("response_body"),
  signatureHeader: text("signature_header").notNull(),
  success: boolean("success").notNull().default(false),
  durationMs: integer("duration_ms").default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const siteContents = pgTable("site_contents", {
  id: serial("id").primaryKey(),
  sectionKey: text("section_key").notNull().unique(),
  localeData: jsonb("locale_data").$type<{ fa: Record<string, string>; en: Record<string, string> }>().notNull(),
  mediaUrls: jsonb("media_urls").$type<string[]>().notNull().default([]),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const contactMessages = pgTable("contact_messages", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull(),
  phone: text("phone"),
  subject: text("subject").notNull(),
  message: text("message").notNull(),
  status: text("status").notNull().default("new"), // 'new' | 'read' | 'replied'
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const newsletterSignups = pgTable("newsletter_signups", {
  id: serial("id").primaryKey(),
  email: text("email").notNull().unique(),
  locale: text("locale").notNull().default("fa"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const uploadedMedia = pgTable("uploaded_media", {
  id: serial("id").primaryKey(),
  fileName: text("file_name").notNull().unique(),
  originalName: text("original_name").notNull(),
  mimeType: text("mime_type").notNull(),
  sizeBytes: integer("size_bytes").notNull(),
  url: text("url").notNull(),
  uploadedByUserId: integer("uploaded_by_user_id").references(() => users.id, {
    onDelete: "set null",
  }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const auditLogs = pgTable("audit_logs", {
  id: serial("id").primaryKey(),
  actorUserId: integer("actor_user_id").references(() => users.id, { onDelete: "set null" }),
  actorEmail: text("actor_email"),
  action: text("action").notNull(),
  entityType: text("entity_type").notNull(),
  entityId: text("entity_id"),
  details: jsonb("details").$type<Record<string, unknown>>().notNull().default({}),
  ipAddress: text("ip_address"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});
