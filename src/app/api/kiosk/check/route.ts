import { NextResponse } from "next/server";
import { z } from "zod";
import { processKioskCheck } from "@/features/attendance/services";
import { requireKioskDevice } from "@/lib/dal";
import { toErrorResponse } from "@/lib/errors";
import { checkRateLimit } from "@/lib/rate-limit";

const kioskCheckSchema = z
  .object({
    branchSlug: z.string().min(1),
    qrToken: z.string().min(4).optional(),
    studentCode: z.string().min(3).optional(),
    pin: z.string().regex(/^\d{6}$/).optional(),
    pickedUpBy: z.string().max(80).optional(),
  })
  .refine((d) => Boolean(d.qrToken || (d.studentCode && d.pin)), {
    message: "Kirim qrToken atau kombinasi studentCode + pin 6 digit.",
  });

export async function POST(request: Request) {
  try {
    const body = kioskCheckSchema.parse(await request.json());
    const { device, branch } = await requireKioskDevice(request, body.branchSlug);

    await checkRateLimit(`kiosk:${device.id}`, 60, 60);

    const result = await processKioskCheck({
      branchId: branch.id,
      branchName: branch.name,
      lateThresholdMinutes: branch.lateThresholdMinutes,
      qrToken: body.qrToken,
      studentCode: body.studentCode,
      pin: body.pin,
      pickedUpBy: body.pickedUpBy,
    });

    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    return toErrorResponse(error);
  }
}
