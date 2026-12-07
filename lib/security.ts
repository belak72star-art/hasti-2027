import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import net from "node:net";

const BCRYPT_ROUNDS = 12;

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, BCRYPT_ROUNDS);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function generateOpaqueToken(bytes = 32): string {
  return crypto.randomBytes(bytes).toString("hex");
}

export function generateOrderKey(): string {
  return `hbo_${crypto.randomBytes(18).toString("base64url")}`;
}

export function sha256Hex(value: string): string {
  return crypto.createHash("sha256").update(value, "utf8").digest("hex");
}

export function signHmacSha256(payload: string, secret: string): string {
  return `sha256=${crypto.createHmac("sha256", secret).update(payload, "utf8").digest("hex")}`;
}

export function verifyHmacSha256(payload: string, secret: string, signatureHeader: string): boolean {
  const expected = signHmacSha256(payload, secret);
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(signatureHeader || "", "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function timingSafeStringEqual(aStr: string, bStr: string): boolean {
  const a = Buffer.from(aStr || "", "utf8");
  const b = Buffer.from(bStr || "", "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

/**
 * Strip HTML tags & control characters to defend against stored XSS in plain text fields.
 */
export function sanitizePlainText(input: string | null | undefined, maxLength = 2000): string {
  if (!input) return "";
  return input
    .replace(/<[^>]*>/g, "")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .trim()
    .slice(0, maxLength);
}

/**
 * Validate outbound webhook URLs against SSRF (blocks localhost, private RFC1918, loopback, link-local, metadata hosts).
 */
export function validateSafeExternalUrl(rawUrl: string): { valid: boolean; reason?: string; url?: URL } {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return { valid: false, reason: "Invalid URL syntax" };
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    return { valid: false, reason: "Only http/https protocols are allowed" };
  }

  if (parsed.username || parsed.password) {
    return { valid: false, reason: "URL credentials are not allowed" };
  }

  const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, "");
  const blockedHosts = new Set([
    "localhost",
    "localhost.localdomain",
    "0.0.0.0",
    "metadata.google.internal",
    "metadata.goog",
    "169.254.169.254",
    "::1",
    "::",
  ]);

  if (blockedHosts.has(host) || host.endsWith(".local") || host.endsWith(".internal")) {
    return { valid: false, reason: "Local or internal hostnames are blocked for SSRF protection" };
  }

  const ipType = net.isIP(host);
  if (ipType === 4) {
    const parts = host.split(".").map(Number);
    const [a, b] = parts;
    if (
      a === 10 ||
      a === 127 ||
      a === 0 ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 169 && b === 254) ||
      (a === 100 && b >= 64 && b <= 127)
    ) {
      return { valid: false, reason: "Private or reserved IPv4 addresses are blocked for SSRF protection" };
    }
  } else if (ipType === 6) {
    if (
      host === "::1" ||
      host.startsWith("fc") ||
      host.startsWith("fd") ||
      host.startsWith("fe80") ||
      host.startsWith("::ffff:127.") ||
      host.startsWith("::ffff:10.") ||
      host.startsWith("::ffff:192.168.")
    ) {
      return { valid: false, reason: "Private or loopback IPv6 addresses are blocked for SSRF protection" };
    }
  }

  return { valid: true, url: parsed };
}

/**
 * Validates same-origin return URLs for payment redirects / login redirects to block open redirects.
 */
export function validateSameOriginReturnPath(rawPath: string | null | undefined, fallback = "/"): string {
  if (!rawPath) return fallback;
  const trimmed = rawPath.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.includes("\\")) {
    return fallback;
  }
  return trimmed;
}

/**
 * Simple symmetric encryption for webhook secrets stored at rest (uses env secret or deterministic process fallback).
 */
function getAppKey(): Buffer {
  const raw =
    process.env.WEBHOOK_ENCRYPTION_KEY ||
    process.env.SESSION_SECRET ||
    "hasti-bags-local-dev-key-change-in-production";
  return crypto.createHash("sha256").update(raw, "utf8").digest();
}

export function encryptSecret(plaintext: string): string {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", getAppKey(), iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString("hex")}:${tag.toString("hex")}:${encrypted.toString("hex")}`;
}

export function decryptSecret(ciphertext: string): string {
  const [ivHex, tagHex, dataHex] = ciphertext.split(":");
  if (!ivHex || !tagHex || !dataHex) return "";
  const decipher = crypto.createDecipheriv(
    "aes-256-gcm",
    getAppKey(),
    Buffer.from(ivHex, "hex")
  );
  decipher.setAuthTag(Buffer.from(tagHex, "hex"));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(dataHex, "hex")),
    decipher.final(),
  ]);
  return decrypted.toString("utf8");
}

/**
 * In-memory sliding window rate limiter for sensitive endpoints (auth, checkout, contact, reviews).
 */
const rateLimitStore = new Map<string, number[]>();

export function checkRateLimit(
  bucketKey: string,
  maxRequests: number,
  windowMs: number
): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const windowStart = now - windowMs;
  const existing = rateLimitStore.get(bucketKey) ?? [];
  const active = existing.filter((ts) => ts > windowStart);

  if (active.length >= maxRequests) {
    const oldest = active[0] ?? now;
    const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
    rateLimitStore.set(bucketKey, active);
    return { allowed: false, retryAfterSec };
  }

  active.push(now);
  rateLimitStore.set(bucketKey, active);
  return { allowed: true, retryAfterSec: 0 };
}

export function getClientIp(request: Request): string {
  const fwd = request.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0]?.trim() || "unknown";
  return request.headers.get("x-real-ip") || "127.0.0.1";
}
