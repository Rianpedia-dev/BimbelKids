import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { churnSnapshots, enrollments, students } from "@/db/schema";
import { evaluateChurnRisk } from "@/features/reports/churn";
import { safeEqualHex } from "@/lib/crypto";
import { getEnv } from "@/lib/env";
import { AppError, toErrorResponse } from "@/lib/errors";

export async function POST(request: Request) {
  try {
    const token = (request.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "").trim();
    if (!safeEqualHex(token, getEnv().CRON_SECRET)) {
      throw new AppError("UNAUTHORIZED", 401, "Cron secret tidak valid.");
    }

    const todayStr = new Date().toISOString().slice(0, 10);
    const activeStudents = await db.select().from(students).where(eq(students.isActive, true));
    let processed = 0;

    for (const stu of activeStudents) {
      const [enr] = await db
        .select()
        .from(enrollments)
        .where(eq(enrollments.studentId, stu.id))
        .limit(1);

      const daysUntilExpiry = enr
        ? Math.ceil((new Date(enr.validUntil).getTime() - Date.now()) / 86_400_000)
        : 0;
      const risk = evaluateChurnRisk({
        attendance30dPct: 80,
        consecutiveAbsences: 0,
        remainingSessions: enr?.cachedRemainingSessions ?? 0,
        daysUntilExpiry,
        hasRenewalInvoice: false,
        overdueDays: 0,
      });

      await db
        .insert(churnSnapshots)
        .values({
          branchId: stu.branchId,
          studentId: stu.id,
          snapshotDate: todayStr,
          riskLevel: risk.level,
          reasonsJson: risk.reasons,
          attendance30dPct: 80,
          consecutiveAbsences: 0,
        })
        .onConflictDoNothing();
      processed += 1;
    }

    return NextResponse.json({ ok: true, processed, snapshotDate: todayStr }, { status: 202 });
  } catch (error) {
    return toErrorResponse(error);
  }
}
