# HASTI BAGS — Architecture, Carry-Forward & Source Mapping

## 1. Received & Missing External Sources
- **Received (Turn 2 — `ادامه پروژه HASTI BAGS (10)`)**:
  - Beginning of `متن جای‌گذاری‌شده.txt` (Base44 Commerce Kit `installation/install.md`, stages 01 & start of 02, plus full `carry_forward` checklist).
  - **Truncated mid-sentence** at: `"The store's words work the same way: the states"` — the remainder of `متن جای‌گذاری‌شده.txt`, the other two pasted text blocks, `1.txt`, and `2.txt` did **not** arrive in the message payload.
- **Not yet attached**:
  - `کیف هستی _ کیف هستی _ پایه 44_files(1).zip` (saved HTML & original imagery/logo)
  - Remaining source blocks (`1.txt`, `2.txt`, rest of `متن جای‌گذاری‌شده.txt`)

## 2. Carry-Forward Checklist Applied (from received `install.md`)
- [x] **Store Admin mounted at `/store-admin`**: 6 dedicated screen routes (`/store-admin`, `/store-admin/products`, `/store-admin/orders`, `/store-admin/customers`, `/store-admin/coupons`, `/store-admin/settings`) + dynamic route `/store-admin/[section]` (`categories`, `attributes`, `reviews`, `reports`, `webhooks`, `status`). Legacy `/admin` redirects permanently to `/store-admin`.
- [x] **Zero admin links on the storefront**: Removed all admin links from `Navbar`, `Footer`, and `Account` pages. Owner enters directly via `/store-admin`.
- [x] **Three-layer admin enforcement**:
  1. UI `AdminAuthGuardView` (`src/components/admin/AuthGuard.tsx`)
  2. Server session + role scoping (`getCurrentUser` / PostgreSQL policies)
  3. `requireAdmin()` in every `/api/admin/*` route handler (`401` unauthenticated, `403` non-admin)
- [x] **`/order-received` route**: Exists inside storefront provider chrome; all payment returns route there via `orderReceivedUrl()`.
- [x] **Payment gateways, currency & countries strictly via `useStoreInfo()`** (`src/commerce/storefront/index.ts` → `/api/storefront/settings`), never off `cart`.
- [x] **`<MiniCart />` mounted once in `StorefrontShell`**, never duplicated on individual routes.
- [x] **Explicit `status` branching**: `useProductList` and `useProduct` branch on `status` (`loading` | `error` | `empty` | `not_found` | `ready`), never on `isEmpty` while loading.
- [x] **Per-axis variant controls (`variantAxes`)**: One control per attribute axis (Leather Color swatches + Size pills). Unbuyable combinations render **disabled**, never hidden.
- [x] **Hooks strictly above status guards** on every storefront page.
- [x] **Explicit `buy.state` codes (`useAddToCart`)**: `loading`, `select_variant`, `unavailable`, `sold_out`, `max_in_cart`, `adding`, `ready` — every state carries localized FA/EN luxury copy.
- [x] **Typed `productSpecs` on product page**: Branches on `type` (`dimensions` SVG schematic, `material` swatch tiles, `hardware` metallic badge, `metric`, `provenance`, `code`, `badge`), never a flat grey table.
- [x] **Plain CSS design language (zero `@apply`) + paired `.sfui` theme tokens** using `color-mix(in srgb, ...)` in `src/app/globals.css`.
- [x] **Payments default**: Offline (`bank_transfer`, `cod`) enabled; online `zarinpal` adapter disabled until `ZARINPAL_MERCHANT_ID` is configured on the server.

## 3. Runtime & Entity Mapping (PostgreSQL / Drizzle ORM)
This managed preview sandbox enforces Next.js 16 (App Router) + React 19 + TypeScript + Drizzle ORM + PostgreSQL. Every requested `commerce.*` entity maps 1-to-1 to PostgreSQL tables in `src/db/schema.ts`:

| Base44 Entity | PostgreSQL Table |
|---|---|
| `User` | `users` (+ `sessions`) |
| `commerce.Customer` | `commerce_customers` |
| `commerce.Product` | `commerce_products` |
| `commerce.ProductVariation` | `commerce_product_variations` |
| `commerce.ProductCategory` | `commerce_product_categories` |
| `commerce.ProductAttribute` | `commerce_product_attributes` |
| `commerce.ProductAttributeTerm` | `commerce_product_attribute_terms` |
| `commerce.ProductRibbon` | `commerce_product_ribbons` |
| `commerce.ProductReview` | `commerce_product_reviews` |
| `commerce.Cart` | `commerce_carts` |
| `commerce.Coupon` | `commerce_coupons` |
| `commerce.ShippingTaxLocation` | `commerce_shipping_tax_locations` |
| `commerce.PaymentGateway` | `commerce_payment_gateways` |
| `commerce.Order` | `commerce_orders` |
| `commerce.OrderNote` | `commerce_order_notes` |
| `commerce.OrderRefund` | `commerce_order_refunds` |
| `commerce.DownloadPermission` | `commerce_download_permissions` |
| `commerce.StoreSettings` | `commerce_store_settings` |
| `commerce.EmailLog` | `commerce_email_logs` |
| `commerce.Webhook` | `commerce_webhooks` |
| `commerce.WebhookDelivery` | `commerce_webhook_deliveries` |
| `SiteContent` | `site_contents` |
| `ContactMessage` | `contact_messages` |
| `NewsletterSignup` | `newsletter_signups` |
