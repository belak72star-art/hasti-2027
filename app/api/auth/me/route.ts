import { eq } from "drizzle-orm";
import { z } from "zod";
import { db, users, customers, type AddressRecord } from "@/db";
import { getCurrentUser, handleAuthRouteError, requireAuth } from "@/lib/auth";
import { sanitizePlainText } from "@/lib/security";

export const dynamic = "force-dynamic";

const addressSchema = z.object({
  id: z.string().max(64).optional(),
  label: z.string().max(64).optional(),
  firstName: z.string().trim().min(1).max(60),
  lastName: z.string().trim().min(1).max(60),
  phone: z.string().trim().min(8).max(24),
  countryCode: z.string().trim().default("IR"),
  provinceCode: z.string().trim().min(2).max(10),
  provinceName: z.string().trim().min(1).max(60),
  city: z.string().trim().min(1).max(80),
  addressLine1: z.string().trim().min(4).max(300),
  addressLine2: z.string().trim().max(200).optional(),
  postalCode: z.string().trim().min(10).max(14),
});

const patchSchema = z.object({
  fullName: z.string().trim().min(2).max(120).optional(),
  phone: z.string().trim().max(24).optional(),
  preferredLocale: z.enum(["fa", "en"]).optional(),
  savedAddresses: z.array(addressSchema).max(10).optional(),
  defaultShippingAddress: addressSchema.nullable().optional(),
  defaultBillingAddress: addressSchema.nullable().optional(),
});

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return Response.json({ user: null, customer: null });
  }
  const [customer] = await db
    .select()
    .from(customers)
    .where(eq(customers.userId, user.id))
    .limit(1);

  return Response.json({ user, customer: customer ?? null });
}

export async function PATCH(request: Request) {
  try {
    const user = await requireAuth();
    const body = await request.json().catch(() => null);
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) {
      return Response.json({ error: "ورودی نامعتبر است." }, { status: 400 });
    }

    const updates: Partial<typeof users.$inferInsert> = { updatedAt: new Date() };
    if (parsed.data.fullName !== undefined) {
      updates.fullName = sanitizePlainText(parsed.data.fullName, 120);
    }
    if (parsed.data.phone !== undefined) {
      updates.phone = sanitizePlainText(parsed.data.phone, 24) || null;
    }
    if (parsed.data.preferredLocale !== undefined) {
      updates.preferredLocale = parsed.data.preferredLocale;
    }

    const [updatedUser] = await db
      .update(users)
      .set(updates)
      .where(eq(users.id, user.id))
      .returning();

    const cleanAddr = (a: z.infer<typeof addressSchema>): AddressRecord => ({
      id: a.id || `addr-${Date.now()}`,
      label: sanitizePlainText(a.label, 64),
      firstName: sanitizePlainText(a.firstName, 60),
      lastName: sanitizePlainText(a.lastName, 60),
      phone: sanitizePlainText(a.phone, 24),
      countryCode: a.countryCode.toUpperCase(),
      provinceCode: a.provinceCode.toUpperCase(),
      provinceName: sanitizePlainText(a.provinceName, 60),
      city: sanitizePlainText(a.city, 80),
      addressLine1: sanitizePlainText(a.addressLine1, 300),
      addressLine2: sanitizePlainText(a.addressLine2, 200),
      postalCode: sanitizePlainText(a.postalCode, 14),
    });

    const [existingCust] = await db
      .select()
      .from(customers)
      .where(eq(customers.userId, user.id))
      .limit(1);

    let customerRecord = existingCust ?? null;
    const custPatch: Partial<typeof customers.$inferInsert> = {
      fullName: updatedUser.fullName,
      phone: updatedUser.phone,
      updatedAt: new Date(),
    };
    if (parsed.data.savedAddresses !== undefined) {
      custPatch.savedAddresses = parsed.data.savedAddresses.map(cleanAddr);
    }
    if (parsed.data.defaultShippingAddress !== undefined) {
      custPatch.defaultShippingAddress = parsed.data.defaultShippingAddress
        ? cleanAddr(parsed.data.defaultShippingAddress)
        : null;
    }
    if (parsed.data.defaultBillingAddress !== undefined) {
      custPatch.defaultBillingAddress = parsed.data.defaultBillingAddress
        ? cleanAddr(parsed.data.defaultBillingAddress)
        : null;
    }

    if (existingCust) {
      const [uCust] = await db
        .update(customers)
        .set(custPatch)
        .where(eq(customers.id, existingCust.id))
        .returning();
      customerRecord = uCust;
    } else {
      const [iCust] = await db
        .insert(customers)
        .values({
          userId: user.id,
          email: user.email,
          fullName: updatedUser.fullName,
          phone: updatedUser.phone,
          savedAddresses: custPatch.savedAddresses ?? [],
          defaultShippingAddress: custPatch.defaultShippingAddress ?? null,
          defaultBillingAddress: custPatch.defaultBillingAddress ?? null,
        })
        .returning();
      customerRecord = iCust;
    }

    return Response.json({
      user: {
        id: updatedUser.id,
        email: updatedUser.email,
        role: updatedUser.role,
        fullName: updatedUser.fullName,
        phone: updatedUser.phone,
        preferredLocale: updatedUser.preferredLocale,
      },
      customer: customerRecord,
    });
  } catch (err) {
    return handleAuthRouteError(err);
  }
}
