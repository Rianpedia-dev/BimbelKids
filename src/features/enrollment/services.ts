import { eq } from "drizzle-orm";
import type { DbTransaction } from "@/db";
import { enrollments, quotaLedgers } from "@/db/schema";
import { AppError } from "@/lib/errors";

export type LedgerEntryType =
  | "topup_payment"
  | "session_deduction"
  | "manual_adjustment"
  | "reschedule_refund"
  | "carry_over_in"
  | "carry_over_out"
  | "expired_forfeit"
  | "cancellation_credit";

export interface AppendQuotaInput {
  enrollmentId: string;
  entryType: LedgerEntryType;
  deltaSessions: number;
  reason: string;
  idempotencyKey?: string;
  refSessionId?: string;
  refPaymentId?: string;
  refCreditNoteId?: string;
  actorId?: string | null;
  allowOverdraft?: boolean;
}

/**
 * Mesin tunggal perubahan kuota sesi.
 * WAJIB dijalankan di dalam db.transaction() dengan row-level lock FOR UPDATE.
 */
export async function appendQuotaEntry(tx: DbTransaction, input: AppendQuotaInput) {
  if (!Number.isInteger(input.deltaSessions) || input.deltaSessions === 0) {
    throw new AppError("INVALID_QUOTA_DELTA", 400, "Perubahan kuota harus bilangan bulat ≠ 0.");
  }

  // Row-level lock pada enrollment mencegah race condition saldo paralel
  const [enrollment] = await tx
    .select()
    .from(enrollments)
    .where(eq(enrollments.id, input.enrollmentId))
    .for("update");

  if (!enrollment) {
    throw new AppError("NOT_FOUND", 404, "Enrollment tidak ditemukan.");
  }

  // Cek idempotensi berdasarkan key unik
  if (input.idempotencyKey) {
    const [existing] = await tx
      .select()
      .from(quotaLedgers)
      .where(eq(quotaLedgers.idempotencyKey, input.idempotencyKey))
      .limit(1);
    if (existing) {
      return { entry: existing, idempotentHit: true, balanceAfter: existing.balanceAfter };
    }
  }

  const balanceAfter = enrollment.cachedRemainingSessions + input.deltaSessions;
  if (balanceAfter < 0 && !input.allowOverdraft) {
    throw new AppError(
      "INSUFFICIENT_QUOTA",
      422,
      `Saldo kuota tidak mencukupi (sisa ${enrollment.cachedRemainingSessions}, perubahan ${input.deltaSessions}).`
    );
  }

  const [entry] = await tx
    .insert(quotaLedgers)
    .values({
      enrollmentId: enrollment.id,
      branchId: enrollment.branchId,
      entryType: input.entryType,
      deltaSessions: input.deltaSessions,
      balanceAfter,
      refSessionId: input.refSessionId ?? null,
      refPaymentId: input.refPaymentId ?? null,
      refCreditNoteId: input.refCreditNoteId ?? null,
      idempotencyKey: input.idempotencyKey ?? null,
      reason: input.reason,
      actorId: input.actorId ?? null,
    })
    .returning();

  await tx
    .update(enrollments)
    .set({
      cachedRemainingSessions: balanceAfter,
      updatedAt: new Date(),
    })
    .where(eq(enrollments.id, enrollment.id));

  return { entry, idempotentHit: false, balanceAfter, lowQuota: balanceAfter <= 2 };
}
