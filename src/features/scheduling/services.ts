import { and, eq, isNull, or } from "drizzle-orm";
import { db } from "@/db";
import {
  classGroups,
  classSessions,
  enrollments,
  holidays,
  rescheduleRequests,
} from "@/db/schema";
import { writeAuditLog } from "@/lib/audit";
import { AppError } from "@/lib/errors";

export function buildRecurringSlots(input: {
  startDate: string; // YYYY-MM-DD
  weeks: number;
  daysOfWeek: number[]; // 0=Min .. 6=Sab
  startTime: string; // HH:mm
  durationMinutes: number;
  holidayDates: Set<string>;
}) {
  const slots: Array<{ date: string; startsAt: Date; endsAt: Date }> = [];
  const skipped: string[] = [];
  const [hh, mm] = input.startTime.split(":").map(Number);
  const baseUtc = new Date(`${input.startDate}T00:00:00Z`);

  for (let d = 0; d < input.weeks * 7; d++) {
    const cur = new Date(baseUtc.getTime() + d * 86_400_000);
    if (!input.daysOfWeek.includes(cur.getUTCDay())) continue;
    const dateStr = cur.toISOString().slice(0, 10);
    if (input.holidayDates.has(dateStr)) {
      skipped.push(dateStr);
      continue;
    }
    const startsAt = new Date(
      `${dateStr}T${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}:00+07:00`
    );
    const endsAt = new Date(startsAt.getTime() + input.durationMinutes * 60_000);
    slots.push({ date: dateStr, startsAt, endsAt });
  }
  return { slots, skipped };
}

export async function generateRecurringSessions(input: {
  branchId: string;
  classGroupId: string;
  startDate: string;
  weeks: number;
  daysOfWeek: number[];
  startTime: string;
  durationMinutes: number;
}) {
  const [group] = await db
    .select()
    .from(classGroups)
    .where(and(eq(classGroups.id, input.classGroupId), eq(classGroups.branchId, input.branchId)))
    .limit(1);
  if (!group) throw new AppError("NOT_FOUND", 404, "Rombel tidak ditemukan.");

  const holRows = await db
    .select({ date: holidays.date })
    .from(holidays)
    .where(or(isNull(holidays.branchId), eq(holidays.branchId, input.branchId)));
  const holidayDates = new Set(holRows.map((h) => h.date));

  const { slots, skipped } = buildRecurringSlots({
    startDate: input.startDate,
    weeks: input.weeks,
    daysOfWeek: input.daysOfWeek,
    startTime: input.startTime,
    durationMinutes: input.durationMinutes,
    holidayDates,
  });

  if (slots.length === 0) {
    return { created: [], skippedHolidays: skipped };
  }

  const created = await db.transaction(async (tx) => {
    return tx
      .insert(classSessions)
      .values(
        slots.map((s) => ({
          branchId: group.branchId,
          classGroupId: group.id,
          roomId: group.roomId,
          tutorId: group.primaryTutorId,
          startsAt: s.startsAt,
          endsAt: s.endsAt,
          status: "scheduled" as const,
        }))
      )
      .returning();
  });

  return { created, skippedHolidays: skipped };
}

export async function assignSubstituteTutor(input: {
  branchId: string;
  sessionId: string;
  newTutorId: string;
  reason: string;
  actorId: string;
  actorRole: string;
}) {
  return db.transaction(async (tx) => {
    const [ses] = await tx
      .select()
      .from(classSessions)
      .where(and(eq(classSessions.id, input.sessionId), eq(classSessions.branchId, input.branchId)))
      .for("update");
    if (!ses) throw new AppError("NOT_FOUND", 404, "Sesi kelas tidak ditemukan.");

    const [updated] = await tx
      .update(classSessions)
      .set({
        tutorId: input.newTutorId,
        originalTutorId: ses.originalTutorId ?? ses.tutorId,
        updatedAt: new Date(),
      })
      .where(eq(classSessions.id, ses.id))
      .returning();

    await writeAuditLog(tx, {
      branchId: input.branchId,
      actorId: input.actorId,
      actorRole: input.actorRole,
      action: "schedule.substitute",
      entityType: "class_session",
      entityId: ses.id,
      beforeJson: { tutorId: ses.tutorId },
      afterJson: { tutorId: input.newTutorId },
      reason: input.reason,
    });
    return updated;
  });
}

export async function createRescheduleRequest(input: {
  branchId: string;
  studentId: string;
  enrollmentId: string;
  sourceSessionId: string;
  requestedById: string;
  reason: string;
  cutoffHours: number;
  maxExcusedReschedules: number;
}) {
  const [ses] = await db
    .select()
    .from(classSessions)
    .where(and(eq(classSessions.id, input.sourceSessionId), eq(classSessions.branchId, input.branchId)))
    .limit(1);
  if (!ses) throw new AppError("NOT_FOUND", 404, "Sesi asal tidak ditemukan.");

  const diffHours = (ses.startsAt.getTime() - Date.now()) / 3_600_000;
  if (diffHours < input.cutoffHours) {
    throw new AppError(
      "RESCHEDULE_CUTOFF_PASSED",
      422,
      `Pengajuan izin maksimal H-${input.cutoffHours} jam sebelum kelas dimulai.`
    );
  }

  const [enr] = await db
    .select()
    .from(enrollments)
    .where(eq(enrollments.id, input.enrollmentId))
    .limit(1);
  if (!enr) throw new AppError("NOT_FOUND", 404, "Enrollment tidak ditemukan.");
  if (enr.usedExcusedReschedules >= input.maxExcusedReschedules) {
    throw new AppError(
      "RESCHEDULE_QUOTA_EXCEEDED",
      422,
      `Kuota izin periode ini sudah habis (${enr.usedExcusedReschedules}/${input.maxExcusedReschedules}).`
    );
  }

  const [req] = await db
    .insert(rescheduleRequests)
    .values({
      branchId: input.branchId,
      studentId: input.studentId,
      enrollmentId: input.enrollmentId,
      sourceSessionId: input.sourceSessionId,
      requestedById: input.requestedById,
      reason: input.reason,
      status: "pending_approval",
    })
    .returning();
  return req;
}
