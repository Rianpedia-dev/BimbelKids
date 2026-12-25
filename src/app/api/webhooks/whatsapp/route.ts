import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { notificationLogs } from "@/db/schema";
import { AppError, toErrorResponse } from "@/lib/errors";
import { getWhatsAppProvider } from "@/lib/providers/whatsapp";

export async function POST(request: Request) {
  try {
    const rawBody = await request.text();
    const provider = getWhatsAppProvider();
    if (!provider.verifyWebhook(rawBody, request.headers)) {
      throw new AppError("INVALID_SIGNATURE", 401, "Signature webhook WhatsApp tidak valid.");
    }

    const payload = JSON.parse(rawBody) as {
      provider_message_id?: string;
      status?: "sent" | "delivered" | "read" | "failed";
      error?: string;
    };

    if (payload.provider_message_id && payload.status) {
      await db
        .update(notificationLogs)
        .set({
          status: payload.status,
          deliveredAt: payload.status === "delivered" ? new Date() : undefined,
          lastError: payload.error ?? undefined,
        })
        .where(eq(notificationLogs.providerMessageId, payload.provider_message_id));
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    return toErrorResponse(error);
  }
}
