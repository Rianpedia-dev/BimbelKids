import { verifyHmacSignature } from "@/lib/crypto";
import { getEnv } from "@/lib/env";

export interface ChargeInput {
  invoiceId: string;
  invoiceNumber: string;
  amountIdr: number;
  customerName: string;
  customerEmail?: string;
}

export interface ChargeOutput {
  provider: string;
  providerRef: string;
  paymentUrl: string;
}

export interface ParsedWebhookEvent {
  provider: string;
  providerEventId: string;
  eventType: string;
  invoiceNumber: string;
  providerRef: string;
  amountIdr: number;
  method: "qris" | "virtual_account" | "ewallet";
  status: "settled" | "failed" | "expired";
  paidAt?: string;
}

export interface PaymentProvider {
  name: string;
  createCharge(input: ChargeInput): Promise<ChargeOutput>;
  verifyWebhook(rawBody: string, headers: Headers): boolean;
  parseWebhook(payload: Record<string, unknown>): ParsedWebhookEvent;
}

class MockPaymentProvider implements PaymentProvider {
  name = "mock";

  async createCharge(input: ChargeInput): Promise<ChargeOutput> {
    const providerRef = `MOCK-${input.invoiceNumber}-${Date.now()}`;
    return {
      provider: this.name,
      providerRef,
      paymentUrl: `${getEnv().NEXT_PUBLIC_APP_URL}/parent/invoices?ref=${encodeURIComponent(providerRef)}`,
    };
  }

  verifyWebhook(rawBody: string, headers: Headers): boolean {
    const sig = headers.get("x-webhook-signature");
    return verifyHmacSignature(rawBody, sig, getEnv().PAYMENT_WEBHOOK_SECRET);
  }

  parseWebhook(payload: Record<string, unknown>): ParsedWebhookEvent {
    return {
      provider: this.name,
      providerEventId: String(payload.event_id ?? ""),
      eventType: String(payload.event_type ?? "payment.settled"),
      invoiceNumber: String(payload.invoice_number ?? ""),
      providerRef: String(payload.provider_ref ?? payload.event_id ?? ""),
      amountIdr: Number(payload.amount_idr ?? 0),
      method: (payload.method as ParsedWebhookEvent["method"]) ?? "qris",
      status: (payload.status as ParsedWebhookEvent["status"]) ?? "settled",
      paidAt: payload.paid_at ? String(payload.paid_at) : new Date().toISOString(),
    };
  }
}

class MidtransAdapter implements PaymentProvider {
  name = "midtrans";

  async createCharge(input: ChargeInput): Promise<ChargeOutput> {
    // Production integration point: POST Midtrans Snap API with server key
    const providerRef = `MDT-${input.invoiceNumber}`;
    return {
      provider: this.name,
      providerRef,
      paymentUrl: `https://app.sandbox.midtrans.com/snap/v2/vtweb/${providerRef}`,
    };
  }

  verifyWebhook(rawBody: string, headers: Headers): boolean {
    const sig = headers.get("x-callback-signature") ?? headers.get("x-webhook-signature");
    return verifyHmacSignature(rawBody, sig, getEnv().PAYMENT_WEBHOOK_SECRET);
  }

  parseWebhook(payload: Record<string, unknown>): ParsedWebhookEvent {
    const txStatus = String(payload.transaction_status ?? "");
    const status: ParsedWebhookEvent["status"] =
      txStatus === "settlement" || txStatus === "capture"
        ? "settled"
        : txStatus === "expire"
          ? "expired"
          : "failed";
    return {
      provider: this.name,
      providerEventId: String(payload.transaction_id ?? payload.order_id ?? ""),
      eventType: `midtrans.${txStatus}`,
      invoiceNumber: String(payload.order_id ?? ""),
      providerRef: String(payload.transaction_id ?? ""),
      amountIdr: Math.round(Number(payload.gross_amount ?? 0)),
      method: payload.payment_type === "qris" ? "qris" : payload.payment_type === "gopay" ? "ewallet" : "virtual_account",
      status,
      paidAt: payload.settlement_time ? String(payload.settlement_time) : new Date().toISOString(),
    };
  }
}

export function getPaymentProvider(): PaymentProvider {
  const provider = getEnv().PAYMENT_PROVIDER;
  if (provider === "midtrans") return new MidtransAdapter();
  return new MockPaymentProvider();
}
