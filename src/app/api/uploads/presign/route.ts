import { NextResponse } from "next/server";
import { z } from "zod";
import { requireActiveBranch } from "@/lib/dal";
import { toErrorResponse } from "@/lib/errors";
import { checkRateLimit } from "@/lib/rate-limit";
import { createPresignedUpload } from "@/lib/storage";

const presignSchema = z.object({
  purpose: z.enum(["lkpd", "submission", "payment_proof", "avatar"]),
  mimeType: z.string().min(3),
  sizeBytes: z.number().int().positive(),
});

export async function POST(request: Request) {
  try {
    const ctx = await requireActiveBranch();
    await checkRateLimit(`upload:${ctx.userId}`, 30, 60);
    const body = presignSchema.parse(await request.json());

    const result = await createPresignedUpload({
      branchId: ctx.branchId,
      purpose: body.purpose,
      mimeType: body.mimeType,
      sizeBytes: body.sizeBytes,
    });

    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    return toErrorResponse(error);
  }
}
