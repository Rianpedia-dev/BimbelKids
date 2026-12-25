import { and, desc, eq, gte, lte } from "drizzle-orm";
import { db } from "@/db";
import {
  attendances,
  classSessions,
  enrollments,
  notificationLogs,
  packages,
  parentProfiles,
  parentStudentLinks,
  students,
} from "@/db/schema";
import { writeAuditLog } from "@/lib/audit";
import { hashWithPepper, verifyPin } from "@/lib/crypto";
import { AppError } from "@/lib/errors";
import { appendQuotaEntry } from "@/features/enrollment/services";

const COOLDOWN_MS = 2 * 60 * 1000; // 2 menit anti double-scan

export async function processKioskCheck(input: {
  branchId: string;
  branchName: string;
  lateThresholdMinutes: number;
  qrToken?: string;
  studentCode?: string;
  pin?: string;
  pickedUpBy?: string;
}) {
  // 1. Resolve siswa di cabang aktif
  let studentRow = null;
  if (input.qrToken) {
    const tokenHash = hashWithPepper(input.qrToken);
    const [found] = await db
      .select()
      .from(students)
      .where(and(eq(students.branchId, input.branchId), eq(students.qrTokenHash, tokenHash)))
      .limit(1);
    studentRow = found ?? null;
  } else if (input.studentCode && input.pin) {
    const [found] = await db
      .select()
      .from(students)
      .where(
        and(eq(students.branchId, input.branchId), eq(students.studentCode, input.studentCode))
      )
      .limit(1);
    if (found?.kioskPinHash && (await verifyPin(input.pin, found.kioskPinHash))) {
      studentRow = found;
    }
  }

  if (!studentRow) {
    throw new AppError("STUDENT_NOT_FOUND", 404, "QR atau PIN tidak cocok pada cabang ini.");
  }

  const now = new Date();
  const windowStart = new Date(now.getTime() - 90 * 60_000);
  const windowEnd = new Date(now.getTime() + 90 * 60_000);

  return db.transaction(async (tx) => {
    const [session] = await tx
      .select()
      .from(classSessions)
      .where(
        and(
          eq(classSessions.branchId, input.branchId),
          gte(classSessions.startsAt, windowStart),
          lte(classSessions.startsAt, windowEnd)
        )
      )
      .orderBy(desc(classSessions.startsAt))
      .limit(1);

    if (!session) {
      throw new AppError("NO_ACTIVE_SESSION", 404, "Tidak ada sesi kelas aktif pada jam ini.");
    }

    const [enr] = await tx
      .select()
      .from(enrollments)
      .where(and(eq(enrollments.studentId, studentRow.id), eq(enrollments.status, "active")))
      .for("update");

    if (!enr) {
      throw new AppError("NO_ACTIVE_ENROLLMENT", 422, "Siswa belum memiliki enrollment aktif.");
    }

    const [existingAtt] = await tx
      .select()
      .from(attendances)
      .where(
        and(
          eq(attendances.classSessionId, session.id),
          eq(attendances.studentId, studentRow.id)
        )
      )
      .limit(1);

    // Cooldown debounce mencegah check-in berubah menjadi check-out instan
    if (existingAtt?.checkInAt && !existingAtt.checkOutAt) {
      if (now.getTime() - existingAtt.checkInAt.getTime() < COOLDOWN_MS) {
        return {
          outcome: "cooldown" as const,
          nickname: studentRow.nickname,
          studentCode: studentRow.studentCode,
          checkInAt: existingAtt.checkInAt.toISOString(),
          lowQuotaFlag: enr.cachedRemainingSessions <= 1,
        };
      }

      // Check-out
      await tx
        .update(attendances)
        .set({
          checkOutAt: now,
          pickedUpBy: input.pickedUpBy ?? "Orang Tua / Wali",
          updatedAt: now,
        })
        .where(eq(attendances.id, existingAtt.id));

      const [link] = await tx
        .select({ parentId: parentStudentLinks.parentId })
        .from(parentStudentLinks)
        .where(eq(parentStudentLinks.studentId, studentRow.id))
        .limit(1);
      if (link) {
        const [parent] = await tx
          .select()
          .from(parentProfiles)
          .where(eq(parentProfiles.id, link.parentId))
          .limit(1);
        if (parent) {
          await tx
            .insert(notificationLogs)
            .values({
              branchId: input.branchId,
              recipientUserId: parent.userId,
              recipientTarget: parent.phoneWa,
              channel: "whatsapp",
              templateCode: "attendance_checkout",
              payloadJson: {
                studentNickname: studentRow.nickname,
                branchName: input.branchName,
                pickedUpBy: input.pickedUpBy ?? "Wali",
                at: now.toISOString(),
              },
              status: "queued",
              eventRef: `checkout:${existingAtt.id}`,
            })
            .onConflictDoNothing();
        }
      }

      return {
        outcome: "check_out" as const,
        nickname: studentRow.nickname,
        studentCode: studentRow.studentCode,
        at: now.toISOString(),
        lowQuotaFlag: enr.cachedRemainingSessions <= 1,
      };
    }

    // Check-in
    const lateMs = input.lateThresholdMinutes * 60_000;
    const status = now.getTime() > session.startsAt.getTime() + lateMs ? "late" : "present";

    const [pkg] = await tx
      .select()
      .from(packages)
      .where(eq(packages.id, enr.packageId))
      .limit(1);
    const shouldDeduct = status === "present" || (pkg?.deductOnLate ?? true);

    let ledgerEntryId: string | null = null;
    let lowQuotaFlag = enr.cachedRemainingSessions <= 1;

    if (shouldDeduct) {
      const ledgerRes = await appendQuotaEntry(tx, {
        enrollmentId: enr.id,
        entryType: "session_deduction",
        deltaSessions: -1,
        idempotencyKey: `deduct:${enr.id}:${session.id}`,
        refSessionId: session.id,
        reason: `Check-in kiosk (${status})`,
        allowOverdraft: true, // Keselamatan anak: check-in tidak pernah diblokir
      });
      ledgerEntryId = ledgerRes.entry.id;
      lowQuotaFlag = ledgerRes.balanceAfter <= 1;
    }

    const [att] = await tx
      .insert(attendances)
      .values({
        classSessionId: session.id,
        branchId: input.branchId,
        studentId: studentRow.id,
        enrollmentId: enr.id,
        status,
        method: input.qrToken ? "qr_kiosk" : "pin_kiosk",
        checkInAt: now,
        quotaDeducted: shouldDeduct,
        ledgerEntryId,
      })
      .returning();

    const [link] = await tx
      .select({ parentId: parentStudentLinks.parentId })
      .from(parentStudentLinks)
      .where(eq(parentStudentLinks.studentId, studentRow.id))
      .limit(1);
    if (link) {
      const [parent] = await tx
        .select()
        .from(parentProfiles)
        .where(eq(parentProfiles.id, link.parentId))
        .limit(1);
      if (parent) {
        await tx
          .insert(notificationLogs)
          .values({
            branchId: input.branchId,
            recipientUserId: parent.userId,
            recipientTarget: parent.phoneWa,
            channel: "whatsapp",
            templateCode: "attendance_checkin",
            payloadJson: {
              studentNickname: studentRow.nickname,
              branchName: input.branchName,
              status,
              at: now.toISOString(),
            },
            status: "queued",
            eventRef: `checkin:${att.id}`,
          })
          .onConflictDoNothing();
      }
    }

    return {
      outcome: "check_in" as const,
      nickname: studentRow.nickname,
      studentCode: studentRow.studentCode,
      status,
      at: now.toISOString(),
      lowQuotaFlag,
    };
  });
}

export async function correctAttendanceService(input: {
  branchId: string;
  sessionId: string;
  studentId: string;
  newStatus: "present" | "late" | "excused" | "absent";
  reason: string;
  actorId: string;
  actorRole: string;
}) {
  return db.transaction(async (tx) => {
    const [att] = await tx
      .select()
      .from(attendances)
      .where(
        and(
          eq(attendances.branchId, input.branchId),
          eq(attendances.classSessionId, input.sessionId),
          eq(attendances.studentId, input.studentId)
        )
      )
      .for("update");
    if (!att) throw new AppError("NOT_FOUND", 404, "Catatan absensi tidak ditemukan.");

    const oldDeducts = att.quotaDeducted;
    const newDeducts = input.newStatus !== "excused";

    if (oldDeducts !== newDeducts) {
      await appendQuotaEntry(tx, {
        enrollmentId: att.enrollmentId,
        entryType: "manual_adjustment",
        deltaSessions: newDeducts ? -1 : 1,
        refSessionId: input.sessionId,
        reason: `Koreksi absensi (${att.status} -> ${input.newStatus}): ${input.reason}`,
        actorId: input.actorId,
        allowOverdraft: true,
      });
    }

    const [updated] = await tx
      .update(attendances)
      .set({
        status: input.newStatus,
        quotaDeducted: newDeducts,
        notes: input.reason,
        updatedAt: new Date(),
      })
      .where(eq(attendances.id, att.id))
      .returning();

    await writeAuditLog(tx, {
      branchId: input.branchId,
      actorId: input.actorId,
      actorRole: input.actorRole,
      action: "attendance.correct",
      entityType: "attendance",
      entityId: att.id,
      beforeJson: { status: att.status, quotaDeducted: oldDeducts },
      afterJson: { status: input.newStatus, quotaDeducted: newDeducts },
      reason: input.reason,
    });

    return updated;
  });
}
