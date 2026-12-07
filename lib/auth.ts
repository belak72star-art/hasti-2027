import { cookies } from "next/headers";
import { and, eq, gt } from "drizzle-orm";
import { db, sessions, users, auditLogs } from "@/db";
import { generateOpaqueToken, sha256Hex } from "./security";

export const SESSION_COOKIE_NAME = "hasti_session";
export const CART_COOKIE_NAME = "hasti_cart";
export const LOCALE_COOKIE_NAME = "hasti_locale";
const SESSION_TTL_DAYS = 14;
const CART_TTL_DAYS = 30;

export interface AuthenticatedUser {
  id: number;
  email: string;
  role: "customer" | "admin";
  fullName: string;
  phone: string | null;
  preferredLocale: "fa" | "en";
}

function isSecureCookieEnv(): boolean {
  return process.env.COOKIE_SECURE === "true";
}

export async function createSession(
  userId: number,
  meta?: { userAgent?: string | null; ipAddress?: string | null }
): Promise<string> {
  const rawToken = generateOpaqueToken(32);
  const tokenHash = sha256Hex(rawToken);
  const expiresAt = new Date(Date.now() + SESSION_TTL_DAYS * 24 * 60 * 60 * 1000);

  await db.insert(sessions).values({
    tokenHash,
    userId,
    expiresAt,
    userAgent: meta?.userAgent?.slice(0, 300) ?? null,
    ipAddress: meta?.ipAddress?.slice(0, 64) ?? null,
  });

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, rawToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: isSecureCookieEnv(),
    path: "/",
    expires: expiresAt,
  });

  return rawToken;
}

export async function destroySession(): Promise<void> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (rawToken) {
    const tokenHash = sha256Hex(rawToken);
    await db.delete(sessions).where(eq(sessions.tokenHash, tokenHash));
  }
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export async function getCurrentUser(): Promise<AuthenticatedUser | null> {
  try {
    const cookieStore = await cookies();
    const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (!rawToken || rawToken.length < 32) return null;

    const tokenHash = sha256Hex(rawToken);
    const now = new Date();
    const rows = await db
      .select({
        id: users.id,
        email: users.email,
        role: users.role,
        fullName: users.fullName,
        phone: users.phone,
        preferredLocale: users.preferredLocale,
        isActive: users.isActive,
      })
      .from(sessions)
      .innerJoin(users, eq(sessions.userId, users.id))
      .where(and(eq(sessions.tokenHash, tokenHash), gt(sessions.expiresAt, now)))
      .limit(1);

    const user = rows[0];
    if (!user || !user.isActive) return null;

    return {
      id: user.id,
      email: user.email,
      role: user.role === "admin" ? "admin" : "customer",
      fullName: user.fullName,
      phone: user.phone,
      preferredLocale: user.preferredLocale === "en" ? "en" : "fa",
    };
  } catch {
    return null;
  }
}

export class AuthError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export async function requireAuth(): Promise<AuthenticatedUser> {
  const user = await getCurrentUser();
  if (!user) {
    throw new AuthError("Authentication required", 401);
  }
  return user;
}

export async function requireAdmin(): Promise<AuthenticatedUser> {
  const user = await getCurrentUser();
  if (!user) {
    throw new AuthError("Authentication required", 401);
  }
  if (user.role !== "admin") {
    throw new AuthError("Administrator privileges required", 403);
  }
  return user;
}

export async function getOrCreateCartToken(): Promise<{ rawToken: string; tokenHash: string; isNew: boolean }> {
  const cookieStore = await cookies();
  const existing = cookieStore.get(CART_COOKIE_NAME)?.value;
  if (existing && existing.length >= 32) {
    return { rawToken: existing, tokenHash: sha256Hex(existing), isNew: false };
  }
  const rawToken = generateOpaqueToken(24);
  const expiresAt = new Date(Date.now() + CART_TTL_DAYS * 24 * 60 * 60 * 1000);
  cookieStore.set(CART_COOKIE_NAME, rawToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: isSecureCookieEnv(),
    path: "/",
    expires: expiresAt,
  });
  return { rawToken, tokenHash: sha256Hex(rawToken), isNew: true };
}

export async function readCartTokenHash(): Promise<string | null> {
  const cookieStore = await cookies();
  const existing = cookieStore.get(CART_COOKIE_NAME)?.value;
  if (!existing || existing.length < 32) return null;
  return sha256Hex(existing);
}

export async function recordAuditLog(params: {
  actorUserId?: number | null;
  actorEmail?: string | null;
  action: string;
  entityType: string;
  entityId?: string | number | null;
  details?: Record<string, unknown>;
  ipAddress?: string | null;
}): Promise<void> {
  try {
    await db.insert(auditLogs).values({
      actorUserId: params.actorUserId ?? null,
      actorEmail: params.actorEmail ?? null,
      action: params.action,
      entityType: params.entityType,
      entityId: params.entityId != null ? String(params.entityId) : null,
      details: params.details ?? {},
      ipAddress: params.ipAddress ?? null,
    });
  } catch {
    // Non-fatal audit logging failure
  }
}

export function handleAuthRouteError(error: unknown): Response {
  if (error instanceof AuthError) {
    return Response.json({ error: error.message }, { status: error.status });
  }
  console.error("[API Error]", error);
  return Response.json({ error: "Internal server error" }, { status: 500 });
}
