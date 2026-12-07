import crypto from "node:crypto";
import { and, eq } from "drizzle-orm";
import { db, webhooks, webhookDeliveries, emailLogs } from "@/db";
import { decryptSecret, signHmacSha256, validateSafeExternalUrl } from "./security";

export async function dispatchWebhooks(
  topic: string,
  payload: Record<string, unknown>
): Promise<void> {
  try {
    const activeHooks = await db
      .select()
      .from(webhooks)
      .where(and(eq(webhooks.topic, topic), eq(webhooks.isActive, true)));

    if (activeHooks.length === 0) return;

    await Promise.all(
      activeHooks.map((hook) => deliverSingleWebhook(hook, topic, payload))
    );
  } catch (err) {
    console.error("[Webhook Dispatch Error]", err);
  }
}

export async function deliverSingleWebhook(
  hook: typeof webhooks.$inferSelect,
  topic: string,
  payload: Record<string, unknown>
) {
  const eventId = `evt_${crypto.randomBytes(12).toString("hex")}`;
  const bodyObj = {
    eventId,
    topic,
    timestamp: new Date().toISOString(),
    source: "hasti-bags",
    data: payload,
  };
  const bodyString = JSON.stringify(bodyObj);
  const secret = decryptSecret(hook.secretEncrypted);
  const signature = signHmacSha256(bodyString, secret);

  const safety = validateSafeExternalUrl(hook.deliveryUrl);
  if (!safety.valid) {
    await db.insert(webhookDeliveries).values({
      webhookId: hook.id,
      eventId,
      topic,
      requestPayload: bodyObj,
      responseStatus: 0,
      responseBody: `Blocked by SSRF guard: ${safety.reason}`,
      signatureHeader: signature,
      success: false,
      durationMs: 0,
    });
    return { success: false, status: 0, error: safety.reason };
  }

  const startedAt = Date.now();
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(hook.deliveryUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Hasti-Topic": topic,
        "X-Hasti-Event-Id": eventId,
        "X-Hasti-Signature": signature,
        "User-Agent": "HastiBags-Webhook/1.0",
      },
      body: bodyString,
      redirect: "error",
      signal: controller.signal,
    });
    clearTimeout(timer);
    const durationMs = Date.now() - startedAt;
    const text = (await res.text()).slice(0, 1500);
    const success = res.status >= 200 && res.status < 300;

    await db.insert(webhookDeliveries).values({
      webhookId: hook.id,
      eventId,
      topic,
      requestPayload: bodyObj,
      responseStatus: res.status,
      responseBody: text,
      signatureHeader: signature,
      success,
      durationMs,
    });
    return { success, status: res.status };
  } catch (err) {
    const durationMs = Date.now() - startedAt;
    const message = err instanceof Error ? err.message : "Delivery failed";
    await db.insert(webhookDeliveries).values({
      webhookId: hook.id,
      eventId,
      topic,
      requestPayload: bodyObj,
      responseStatus: 0,
      responseBody: message.slice(0, 1000),
      signatureHeader: signature,
      success: false,
      durationMs,
    });
    return { success: false, status: 0, error: message };
  }
}

/**
 * Transactional email logger.
 * If SMTP/external provider credentials are not configured, records email truthfully as `logged`
 * instead of falsely claiming an external delivery occurred.
 */
export async function logTransactionalEmail(params: {
  recipient: string;
  subject: string;
  templateCode: string;
  payload: Record<string, unknown>;
}) {
  const hasSmtp = Boolean(process.env.SMTP_HOST && process.env.SMTP_USER);
  try {
    await db.insert(emailLogs).values({
      recipient: params.recipient,
      subject: params.subject,
      templateCode: params.templateCode,
      status: hasSmtp ? "logged" : "logged",
      payload: params.payload,
      errorMessage: hasSmtp
        ? "SMTP adapter configured — queued in email log."
        : "No external SMTP provider configured; recorded locally in EmailLog.",
    });
  } catch (err) {
    console.error("[EmailLog Error]", err);
  }
}
