"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { reviewCreditNoteService } from "@/features/billing/services";
import { requirePermission } from "@/lib/dal";
import { toActionFailure, type ActionResult } from "@/lib/errors";

const reviewCnSchema = z.object({
  creditNoteId: z.string().uuid(),
  decision: z.enum(["approved", "rejected"]),
  reason: z.string().trim().min(5, "Alasan wajib minimal 5 karakter"),
});

export async function reviewCreditNoteAction(
  rawInput: unknown
): Promise<ActionResult<{ creditNoteId: string; status: string }>> {
  try {
    const ctx = await requirePermission("creditNote", ["approve"]);
    const parsed = reviewCnSchema.parse(rawInput);
    const updated = await reviewCreditNoteService({
      creditNoteId: parsed.creditNoteId,
      decision: parsed.decision,
      reason: parsed.reason,
      actorId: ctx.userId,
      actorRole: ctx.role,
      branchId: ctx.branchId,
    });
    revalidatePath("/billing");
    return { ok: true, data: { creditNoteId: updated.id, status: updated.status } };
  } catch (error) {
    return toActionFailure(error);
  }
}
