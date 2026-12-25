"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { z } from "zod";
import { convertLeadToStudentService, createPublicLeadService } from "@/features/leads/services";
import { requirePermission } from "@/lib/dal";
import { toActionFailure, type ActionResult } from "@/lib/errors";
import { checkRateLimit } from "@/lib/rate-limit";
import { publicLeadSchema } from "@/lib/schemas";

export async function submitPublicLeadAction(
  rawInput: unknown
): Promise<ActionResult<{ leadId: string }>> {
  try {
    const h = await headers();
    const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
    await checkRateLimit(`public_lead:${ip}`, 5, 600);

    const parsed = publicLeadSchema.parse(rawInput);
    const lead = await createPublicLeadService({
      branchId: parsed.branchId,
      parentName: parsed.parentName,
      parentWa: parsed.parentWa,
      parentEmail: parsed.parentEmail || undefined,
      childName: parsed.childName,
      childAgeYears: parsed.childAgeYears,
      schoolGrade: parsed.schoolGrade,
      programId: parsed.programId,
      notes: parsed.notes,
    });
    revalidatePath("/leads");
    return { ok: true, data: { leadId: lead.id } };
  } catch (error) {
    return toActionFailure(error);
  }
}

const convertSchema = z.object({
  leadId: z.string().uuid(),
  packageId: z.string().uuid(),
  parentUserId: z.string().min(1),
});

export async function convertLeadToStudentAction(
  rawInput: unknown
): Promise<ActionResult<{ studentId: string; invoiceNumber: string }>> {
  try {
    const ctx = await requirePermission("lead", ["convert"]);
    const parsed = convertSchema.parse(rawInput);
    const res = await convertLeadToStudentService({
      branchId: ctx.branchId,
      branchCode: ctx.branchCode,
      leadId: parsed.leadId,
      packageId: parsed.packageId,
      parentUserId: parsed.parentUserId,
      actorId: ctx.userId,
      actorRole: ctx.role,
    });
    revalidatePath("/leads");
    revalidatePath("/students");
    revalidatePath("/billing");
    return {
      ok: true,
      data: { studentId: res.student.id, invoiceNumber: res.invoice.invoiceNumber },
    };
  } catch (error) {
    return toActionFailure(error);
  }
}
