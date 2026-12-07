/**
 * Extensible Payment Gateway Adapter layer for HASTI BAGS / کیف هستی.
 *
 * Contract:
 * - Zarinpal is NOT assumed active unless ZARINPAL_MERCHANT_ID is configured in server environment
 *   AND the gateway is explicitly enabled in `commerce_payment_gateways`.
 * - Stripe is intentionally excluded as inappropriate for domestic Iran (IRR/Toman) commerce.
 * - Offline/manual methods (Bank Transfer / Card-to-Card & COD) work end-to-end with explicit admin verification.
 * - Successful online payment is ONLY recorded after strict server-side verification of amount, currency (IRR), and orderId.
 */

export interface PaymentInitRequest {
  orderId: number;
  orderNumber: string;
  orderKey: string;
  amountRial: number;
  currency: "IRR";
  customerEmail: string;
  customerPhone: string;
  description: string;
  callbackUrl: string;
}

export interface PaymentInitResponse {
  ok: boolean;
  mode: "redirect" | "manual_verification" | "cod";
  redirectUrl?: string;
  authority?: string;
  error?: string;
  instructionsFa?: string;
  instructionsEn?: string;
}

export interface PaymentVerifyRequest {
  orderId: number;
  expectedAmountRial: number;
  authority: string;
  statusParam: string;
}

export interface PaymentVerifyResponse {
  verified: boolean;
  referenceId?: string;
  cardPan?: string;
  error?: string;
}

export interface PaymentAdapter {
  code: string;
  isConfigured(): boolean;
  missingEnvKeys(): string[];
  initiate(req: PaymentInitRequest): Promise<PaymentInitResponse>;
  verify(req: PaymentVerifyRequest): Promise<PaymentVerifyResponse>;
}

class ZarinpalAdapter implements PaymentAdapter {
  code = "zarinpal";

  private getMerchantId(): string | undefined {
    const val = process.env.ZARINPAL_MERCHANT_ID?.trim();
    return val && val.length >= 16 ? val : undefined;
  }

  private getApiBase(): string {
    const isSandbox = process.env.ZARINPAL_SANDBOX !== "false";
    return isSandbox
      ? "https://sandbox.zarinpal.com/pg/v4/payment"
      : "https://payment.zarinpal.com/pg/v4/payment";
  }

  private getStartPayBase(): string {
    const isSandbox = process.env.ZARINPAL_SANDBOX !== "false";
    return isSandbox
      ? "https://sandbox.zarinpal.com/pg/StartPay"
      : "https://payment.zarinpal.com/pg/StartPay";
  }

  isConfigured(): boolean {
    return Boolean(this.getMerchantId());
  }

  missingEnvKeys(): string[] {
    return this.isConfigured() ? [] : ["ZARINPAL_MERCHANT_ID"];
  }

  async initiate(req: PaymentInitRequest): Promise<PaymentInitResponse> {
    const merchantId = this.getMerchantId();
    if (!merchantId) {
      return {
        ok: false,
        mode: "redirect",
        error:
          "Zarinpal gateway is not configured on the server (missing ZARINPAL_MERCHANT_ID secret). Keep gateway disabled or choose an active payment method.",
      };
    }

    try {
      const res = await fetch(`${this.getApiBase()}/request.json`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          merchant_id: merchantId,
          amount: Math.round(req.amountRial), // IRR Rials
          currency: "IRR",
          description: req.description,
          callback_url: req.callbackUrl,
          metadata: {
            email: req.customerEmail,
            mobile: req.customerPhone,
            order_id: req.orderNumber,
          },
        }),
      });

      const json = (await res.json()) as {
        data?: { code?: number; authority?: string };
        errors?: { message?: string };
      };

      if (json.data?.code === 100 && json.data.authority) {
        return {
          ok: true,
          mode: "redirect",
          authority: json.data.authority,
          redirectUrl: `${this.getStartPayBase()}/${json.data.authority}`,
        };
      }

      return {
        ok: false,
        mode: "redirect",
        error: json.errors?.message || "Zarinpal payment request rejected.",
      };
    } catch {
      return {
        ok: false,
        mode: "redirect",
        error: "Unable to connect to Zarinpal gateway.",
      };
    }
  }

  async verify(req: PaymentVerifyRequest): Promise<PaymentVerifyResponse> {
    const merchantId = this.getMerchantId();
    if (!merchantId) {
      return { verified: false, error: "ZARINPAL_MERCHANT_ID is not configured." };
    }
    if (req.statusParam !== "OK") {
      return { verified: false, error: "Payment was cancelled by the customer." };
    }

    try {
      const res = await fetch(`${this.getApiBase()}/verify.json`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          merchant_id: merchantId,
          amount: Math.round(req.expectedAmountRial),
          authority: req.authority,
        }),
      });

      const json = (await res.json()) as {
        data?: { code?: number; ref_id?: number; card_pan?: string };
        errors?: { message?: string };
      };

      if (json.data?.code === 100 || json.data?.code === 101) {
        return {
          verified: true,
          referenceId: String(json.data.ref_id ?? req.authority),
          cardPan: json.data.card_pan,
        };
      }

      return {
        verified: false,
        error: json.errors?.message || "Zarinpal verification failed.",
      };
    } catch {
      return { verified: false, error: "Unable to verify payment with Zarinpal." };
    }
  }
}

class BankTransferAdapter implements PaymentAdapter {
  code = "bank_transfer";
  isConfigured() {
    return true;
  }
  missingEnvKeys() {
    return [];
  }
  async initiate(): Promise<PaymentInitResponse> {
    return {
      ok: true,
      mode: "manual_verification",
      instructionsFa:
        "سفارش شما ثبت شد و در انتظار تأیید واریز بانکی است. لطفاً پس از انتقال وجه به شماره شبا/کارت درج‌شده در تنظیمات فروشگاه، کد پیگیری بانکی را به پشتیبانی ارسال کنید تا پس از تأیید مدیر، سفارش پردازش شود.",
      instructionsEn:
        "Your order is placed and awaiting bank transfer verification. After transferring the exact amount using the store's bank details, share the receipt reference with concierge so an administrator can verify payment.",
    };
  }
  async verify(): Promise<PaymentVerifyResponse> {
    return {
      verified: false,
      error: "Bank transfer requires explicit administrator verification in the Order Editor.",
    };
  }
}

class CodAdapter implements PaymentAdapter {
  code = "cod";
  isConfigured() {
    return true;
  }
  missingEnvKeys() {
    return [];
  }
  async initiate(): Promise<PaymentInitResponse> {
    return {
      ok: true,
      mode: "cod",
      instructionsFa:
        "سفارش شما با روش پرداخت در محل ثبت شد. مبلغ سفارش هنگام تحویل توسط سفیر اختصاصی کیف هستی دریافت خواهد شد.",
      instructionsEn:
        "Your order has been registered for Cash on Delivery. Payment will be collected upon courier arrival.",
    };
  }
  async verify(): Promise<PaymentVerifyResponse> {
    return {
      verified: false,
      error: "COD payments are marked paid by an administrator upon delivery confirmation.",
    };
  }
}

const ADAPTERS: Record<string, PaymentAdapter> = {
  zarinpal: new ZarinpalAdapter(),
  bank_transfer: new BankTransferAdapter(),
  cod: new CodAdapter(),
};

export function getPaymentAdapter(code: string): PaymentAdapter | null {
  return ADAPTERS[code] ?? null;
}

export function listPaymentAdapterStatuses() {
  return Object.values(ADAPTERS).map((adapter) => ({
    code: adapter.code,
    configured: adapter.isConfigured(),
    missingEnvKeys: adapter.missingEnvKeys(),
  }));
}
