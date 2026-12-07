import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db, carts, products, productVariations, type CartItemRecord } from "@/db";
import { getCurrentUser, getOrCreateCartToken, readCartTokenHash } from "@/lib/auth";
import { hydrateAndCalculateCart } from "@/lib/totals";

export const dynamic = "force-dynamic";

const CART_TTL_MS = 30 * 24 * 60 * 60 * 1000;

async function findActiveCart(createIfMissing: boolean) {
  const user = await getCurrentUser();
  const existingHash = await readCartTokenHash();

  if (existingHash) {
    const [found] = await db
      .select()
      .from(carts)
      .where(eq(carts.cartTokenHash, existingHash))
      .limit(1);
    if (found) {
      // Ownership guard: if cart belongs to another user, reject reusing it and create a fresh one
      if (found.userId && user && found.userId !== user.id) {
        // Ignore foreign cart
      } else {
        return found;
      }
    }
  }

  if (!createIfMissing) return null;

  const { tokenHash } = await getOrCreateCartToken();
  const [inserted] = await db
    .insert(carts)
    .values({
      cartTokenHash: tokenHash,
      userId: user?.id ?? null,
      items: [],
      shippingProvince: "TEH",
      currency: "IRR",
      expiresAt: new Date(Date.now() + CART_TTL_MS),
    })
    .onConflictDoNothing({ target: carts.cartTokenHash })
    .returning();

  if (inserted) return inserted;

  const [fallback] = await db
    .select()
    .from(carts)
    .where(eq(carts.cartTokenHash, tokenHash))
    .limit(1);
  return fallback ?? null;
}

export async function GET() {
  try {
    const cart = await findActiveCart(false);
    const summary = await hydrateAndCalculateCart({
      rawItems: cart?.items ?? [],
      couponCode: cart?.couponCode,
      shippingProvince: cart?.shippingProvince,
      shippingMethodId: cart?.shippingMethodId,
    });
    return Response.json({ cart: summary });
  } catch (err) {
    console.error("[Cart GET Error]", err);
    return Response.json({ error: "Failed to load cart" }, { status: 500 });
  }
}

const addItemSchema = z.object({
  productId: z.number().int().positive(),
  variationId: z.number().int().positive().nullable().optional().default(null),
  quantity: z.number().int().min(1).max(20).optional().default(1),
});

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = addItemSchema.safeParse(body);
    if (!parsed.success) {
      return Response.json({ error: "اطلاعات کالا نامعتبر است." }, { status: 400 });
    }

    const { productId, variationId, quantity } = parsed.data;
    const [product] = await db
      .select()
      .from(products)
      .where(and(eq(products.id, productId), eq(products.status, "published")))
      .limit(1);

    if (!product) {
      return Response.json({ error: "محصول یافت نشد." }, { status: 404 });
    }

    let stockQty = product.stockQuantity;
    let stockStatus = product.stockStatus;

    if (variationId) {
      const [variation] = await db
        .select()
        .from(productVariations)
        .where(
          and(
            eq(productVariations.id, variationId),
            eq(productVariations.productId, product.id),
            eq(productVariations.isActive, true)
          )
        )
        .limit(1);
      if (!variation) {
        return Response.json({ error: "تنوع انتخابی نامعتبر است." }, { status: 400 });
      }
      stockQty = variation.stockQuantity;
      stockStatus = variation.stockStatus;
    } else if (product.productType === "variable") {
      // Automatically disallow adding variable parent without choosing active variation unless none exist
      const activeVars = await db
        .select({ id: productVariations.id })
        .from(productVariations)
        .where(and(eq(productVariations.productId, product.id), eq(productVariations.isActive, true)))
        .limit(1);
      if (activeVars.length > 0) {
        return Response.json(
          { error: "لطفاً ابتدا رنگ یا سایز محصول را انتخاب کنید." },
          { status: 400 }
        );
      }
    }

    if (stockStatus === "outofstock" || (product.manageStock && stockQty <= 0)) {
      return Response.json({ error: "این کالا در حال حاضر ناموجود است." }, { status: 409 });
    }

    const cart = await findActiveCart(true);
    if (!cart) {
      return Response.json({ error: "امکان ایجاد سبد خرید وجود ندارد." }, { status: 500 });
    }

    const lineId = `${productId}:${variationId ?? "simple"}`;
    const items: CartItemRecord[] = [...(cart.items ?? [])];
    const existingIdx = items.findIndex((i) => i.lineId === lineId);
    const nextQty = (existingIdx >= 0 ? items[existingIdx].quantity : 0) + quantity;

    if (product.manageStock && nextQty > stockQty) {
      return Response.json(
        { error: `حداکثر موجودی قابل سفارش ${stockQty} عدد است.` },
        { status: 409 }
      );
    }

    if (existingIdx >= 0) {
      items[existingIdx] = { ...items[existingIdx], quantity: nextQty };
    } else {
      items.push({ lineId, productId, variationId: variationId ?? null, quantity: nextQty });
    }

    await db
      .update(carts)
      .set({ items, updatedAt: new Date(), expiresAt: new Date(Date.now() + CART_TTL_MS) })
      .where(eq(carts.id, cart.id));

    const summary = await hydrateAndCalculateCart({
      rawItems: items,
      couponCode: cart.couponCode,
      shippingProvince: cart.shippingProvince,
      shippingMethodId: cart.shippingMethodId,
    });

    return Response.json({ cart: summary });
  } catch (err) {
    console.error("[Cart POST Error]", err);
    return Response.json({ error: "Failed to add to cart" }, { status: 500 });
  }
}

const patchCartSchema = z.object({
  lineId: z.string().max(64).optional(),
  quantity: z.number().int().min(0).max(50).optional(),
  couponCode: z.string().max(48).nullable().optional(),
  shippingProvince: z.string().max(10).optional(),
  shippingMethodId: z.string().max(64).nullable().optional(),
});

export async function PATCH(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = patchCartSchema.safeParse(body);
    if (!parsed.success) {
      return Response.json({ error: "درخواست نامعتبر است." }, { status: 400 });
    }

    const cart = await findActiveCart(true);
    if (!cart) {
      return Response.json({ error: "Cart not found" }, { status: 404 });
    }

    let items: CartItemRecord[] = [...(cart.items ?? [])];
    if (parsed.data.lineId !== undefined && parsed.data.quantity !== undefined) {
      if (parsed.data.quantity <= 0) {
        items = items.filter((i) => i.lineId !== parsed.data.lineId);
      } else {
        const idx = items.findIndex((i) => i.lineId === parsed.data.lineId);
        if (idx >= 0) {
          const line = items[idx];
          const [product] = await db
            .select()
            .from(products)
            .where(eq(products.id, line.productId))
            .limit(1);
          if (product && product.manageStock) {
            let maxStock = product.stockQuantity;
            if (line.variationId) {
              const [v] = await db
                .select({ stockQuantity: productVariations.stockQuantity })
                .from(productVariations)
                .where(eq(productVariations.id, line.variationId))
                .limit(1);
              if (v) maxStock = v.stockQuantity;
            }
            if (parsed.data.quantity > maxStock) {
              return Response.json(
                { error: `حداکثر موجودی انبار ${maxStock} عدد است.` },
                { status: 409 }
              );
            }
          }
          items[idx] = { ...line, quantity: parsed.data.quantity };
        }
      }
    }

    const nextCoupon =
      parsed.data.couponCode !== undefined
        ? parsed.data.couponCode?.trim().toUpperCase() || null
        : cart.couponCode;
    const nextProvince = parsed.data.shippingProvince
      ? parsed.data.shippingProvince.trim().toUpperCase()
      : cart.shippingProvince;
    const nextMethod =
      parsed.data.shippingMethodId !== undefined
        ? parsed.data.shippingMethodId
        : cart.shippingMethodId;

    await db
      .update(carts)
      .set({
        items,
        couponCode: nextCoupon,
        shippingProvince: nextProvince,
        shippingMethodId: nextMethod,
        updatedAt: new Date(),
        expiresAt: new Date(Date.now() + CART_TTL_MS),
      })
      .where(eq(carts.id, cart.id));

    const summary = await hydrateAndCalculateCart({
      rawItems: items,
      couponCode: nextCoupon,
      shippingProvince: nextProvince,
      shippingMethodId: nextMethod,
    });

    return Response.json({ cart: summary });
  } catch (err) {
    console.error("[Cart PATCH Error]", err);
    return Response.json({ error: "Failed to update cart" }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const lineId = searchParams.get("lineId");
    const cart = await findActiveCart(false);

    if (!cart) {
      const empty = await hydrateAndCalculateCart({ rawItems: [] });
      return Response.json({ cart: empty });
    }

    const nextItems = lineId
      ? (cart.items ?? []).filter((i) => i.lineId !== lineId)
      : [];

    await db
      .update(carts)
      .set({
        items: nextItems,
        couponCode: nextItems.length === 0 ? null : cart.couponCode,
        updatedAt: new Date(),
      })
      .where(eq(carts.id, cart.id));

    const summary = await hydrateAndCalculateCart({
      rawItems: nextItems,
      couponCode: nextItems.length === 0 ? null : cart.couponCode,
      shippingProvince: cart.shippingProvince,
      shippingMethodId: cart.shippingMethodId,
    });
    return Response.json({ cart: summary });
  } catch (err) {
    console.error("[Cart DELETE Error]", err);
    return Response.json({ error: "Failed to delete cart item" }, { status: 500 });
  }
}
