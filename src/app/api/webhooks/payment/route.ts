import { NextResponse } from "next/server";
import { processPaymentWebhook } from "@/features/billing/services";
import { toErrorResponse } from "@/lib/errors";

export async function POST(request: Request) {
  try {
    const rawBody = await request.text();
    const result = await processPaymentWebhook(rawBody, request.headers);
    return NextResponse.json({ ok: true, ...result }, { status: 200 });
  } catch (error) {
    return toErrorResponse(error);
  }
}
