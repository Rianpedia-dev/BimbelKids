"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { correctAttendanceService } from "@/features/attendance/services";
import { requirePermission } from "@/lib/dal";
import { toActionFailure, type ActionResult } from "@/lib/errors";

const correctSchema = z.object({
  sessionId: z.string().uuid(),
  studentId: z.string().uuid(),
  newStatus: z.enum(["present", "late", "excused", "absent"]),
  reason: z.string().trim().min(5, "Alasan audit wajib minimal 5 karakter"),
});

export async function correctAttendanceAction(
  rawInput: unknown
): Promise<ActionResult<{ attendanceId: string }>> {
  try {
    const ctx = await requirePermission("attendance", ["correct"]);
    const parsed = correctSchema.parse(rawInput);
    const updated = await correctAttendanceService({
      branchId: ctx.branchId,
      sessionId: parsed.sessionId,
      studentId: parsed.studentId,
      newStatus: parsed.newStatus,
      reason: parsed.reason,
      actorId: ctx.userId,
      actorRole: ctx.role,
    });
    revalidatePath("/attendance");
    revalidatePath(`/students/${parsed.studentId}`);
    return { ok: true, data: { attendanceId: updated.id } };
  } catch (error) {
    return toActionFailure(error);
  }
}
