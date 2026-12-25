import { and, eq, lt } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { invoices } from "@/db/schema";
import { safeEqualHex } from "@/lib/crypto";
import { getEnv } from "@/lib/env";
import { AppError, toErrorResponse } from "@/lib/errors";

export async function POST(request: Request) {
  try {
    const token = (request.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "").trim();
    if (!safeEqualHex(token, getEnv().CRON_SECRET)) {
      throw new AppError("UNAUTHORIZED", 401, "Cron secret tidak valid.");
    }

    const updated = await db
      .update(invoices)
      .set({ status: "expired", updatedAt: new Date() })
      .where(and(eq(invoices.status, "pending"), lt(invoices.dueAt, new Date())))
      .returning({ id: invoices.id });

    return NextResponse.json({ ok: true, expiredCount: updated.length }, { status: 202 });
  } catch (error) {
    return toErrorResponse(error);
  }
}
