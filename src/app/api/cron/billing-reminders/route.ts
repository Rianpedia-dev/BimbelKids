import { and, eq, lte } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { enrollments, notificationLogs, parentProfiles, parentStudentLinks, students } from "@/db/schema";
import { safeEqualHex } from "@/lib/crypto";
import { getEnv } from "@/lib/env";
import { AppError, toErrorResponse } from "@/lib/errors";

function assertCronAuth(request: Request) {
  const header = request.headers.get("authorization") ?? "";
  const token = header.replace(/^Bearer\s+/i, "").trim();
  if (!safeEqualHex(token, getEnv().CRON_SECRET)) {
    throw new AppError("UNAUTHORIZED", 401, "Cron secret tidak valid.");
  }
}

export async function POST(request: Request) {
  try {
    assertCronAuth(request);

    const today = new Date();
    const inSevenDays = new Date(today.getTime() + 7 * 86_400_000).toISOString().slice(0, 10);
    const expiring = await db
      .select()
      .from(enrollments)
      .where(and(eq(enrollments.status, "active"), lte(enrollments.validUntil, inSevenDays)));

    let queued = 0;
    const dateKey = today.toISOString().slice(0, 10);

    for (const enr of expiring) {
      const [link] = await db
        .select({ parentId: parentStudentLinks.parentId })
        .from(parentStudentLinks)
        .where(eq(parentStudentLinks.studentId, enr.studentId))
        .limit(1);
      if (!link) continue;
      const [parent] = await db
        .select()
        .from(parentProfiles)
        .where(eq(parentProfiles.id, link.parentId))
        .limit(1);
      const [student] = await db
        .select({ nickname: students.nickname })
        .from(students)
        .where(eq(students.id, enr.studentId))
        .limit(1);
      if (!parent || !student) continue;

      const res = await db
        .insert(notificationLogs)
        .values({
          branchId: enr.branchId,
          recipientUserId: parent.userId,
          recipientTarget: parent.phoneWa,
          channel: "whatsapp",
          templateCode: enr.cachedRemainingSessions <= 2 ? "quota_low_reminder" : "expiry_reminder",
          payloadJson: {
            studentNickname: student.nickname,
            remainingSessions: enr.cachedRemainingSessions,
            validUntil: enr.validUntil,
          },
          status: "queued",
          eventRef: `reminder:${enr.id}:${dateKey}`,
        })
        .onConflictDoNothing()
        .returning({ id: notificationLogs.id });

      queued += res.length;
    }

    return NextResponse.json({ ok: true, checked: expiring.length, queued }, { status: 202 });
  } catch (error) {
    return toErrorResponse(error);
  }
}
