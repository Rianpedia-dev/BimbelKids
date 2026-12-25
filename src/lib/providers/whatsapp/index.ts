import { verifyHmacSignature } from "@/lib/crypto";
import { getEnv } from "@/lib/env";
import { logger } from "@/lib/logger";

export interface WhatsAppMessageInput {
  to: string; // E.164 e.g. +62812...
  templateCode: string;
  variables: Record<string, string>;
}

export interface WhatsAppSendResult {
  providerMessageId: string;
}

export interface WhatsAppProvider {
  name: string;
  sendTemplate(input: WhatsAppMessageInput): Promise<WhatsAppSendResult>;
  verifyWebhook(rawBody: string, headers: Headers): boolean;
}

class MockWhatsAppProvider implements WhatsAppProvider {
  name = "mock";

  async sendTemplate(input: WhatsAppMessageInput): Promise<WhatsAppSendResult> {
    const providerMessageId = `wa_mock_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    logger.info({ templateCode: input.templateCode, providerMessageId }, "Mock WhatsApp sent");
    return { providerMessageId };
  }

  verifyWebhook(rawBody: string, headers: Headers): boolean {
    const sig = headers.get("x-hub-signature-256") ?? headers.get("x-wa-signature");
    return verifyHmacSignature(rawBody, sig, getEnv().WA_WEBHOOK_SECRET);
  }
}

class MetaCloudWhatsAppProvider implements WhatsAppProvider {
  name = "meta_cloud";

  async sendTemplate(input: WhatsAppMessageInput): Promise<WhatsAppSendResult> {
    const env = getEnv();
    const res = await fetch(`${env.WA_API_URL}/${env.WA_PHONE_NUMBER_ID}/messages`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.WA_API_TOKEN}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to: input.to.replace(/^\+/, ""),
        type: "template",
        template: {
          name: input.templateCode,
          language: { code: "id" },
          components: [
            {
              type: "body",
              parameters: Object.values(input.variables).map((text) => ({ type: "text", text })),
            },
          ],
        },
      }),
    });

    if (!res.ok) {
      const body = await res.text();
      throw new Error(`WA_GATEWAY_ERROR_${res.status}: ${body.slice(0, 200)}`);
    }
    const json = (await res.json()) as { messages?: Array<{ id?: string }> };
    return { providerMessageId: json.messages?.[0]?.id ?? `wa_${Date.now()}` };
  }

  verifyWebhook(rawBody: string, headers: Headers): boolean {
    const sig = headers.get("x-hub-signature-256");
    return verifyHmacSignature(rawBody, sig, getEnv().WA_WEBHOOK_SECRET);
  }
}

export function getWhatsAppProvider(): WhatsAppProvider {
  if (getEnv().WA_PROVIDER === "meta_cloud") return new MetaCloudWhatsAppProvider();
  return new MockWhatsAppProvider();
}
