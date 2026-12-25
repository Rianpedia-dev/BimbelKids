import { eq } from "drizzle-orm";
import { db } from "@/db";
import {
  enrollments,
  invoices,
  leads,
  packages,
  parentProfiles,
  parentStudentLinks,
  studentConsents,
  students,
} from "@/db/schema";
import { writeAuditLog } from "@/lib/audit";
import { generateStudentQrToken } from "@/lib/crypto";
import { AppError } from "@/lib/errors";
import { normalizePhoneWa } from "@/lib/formatters";

export async function createPublicLeadService(input: {
  branchId: string;
  parentName: string;
  parentWa: string;
  parentEmail?: string;
  childName: string;
  childAgeYears: number;
  schoolGrade: string;
  programId?: string;
  notes?: string;
  source?: string;
}) {
  const [lead] = await db
    .insert(leads)
    .values({
      branchId: input.branchId,
      parentName: input.parentName,
      parentWa: normalizePhoneWa(input.parentWa),
      parentEmail: input.parentEmail || null,
      childName: input.childName,
      childAgeYears: input.childAgeYears,
      schoolGrade: input.schoolGrade,
      programId: input.programId ?? null,
      notes: input.notes ?? "",
      source: input.source ?? "web_form",
      status: "new",
    })
    .returning();
  return lead;
}

export async function convertLeadToStudentService(input: {
  branchId: string;
  branchCode: string;
  leadId: string;
  packageId: string;
  parentUserId: string;
  actorId: string;
  actorRole: string;
}) {
  return db.transaction(async (tx) => {
    const [lead] = await tx
      .select()
      .from(leads)
      .where(eq(leads.id, input.leadId))
      .for("update");
    if (!lead || lead.branchId !== input.branchId) {
      throw new AppError("NOT_FOUND", 404, "Lead tidak ditemukan pada cabang ini.");
    }
    if (lead.status === "converted") {
      throw new AppError("CONFLICT", 409, "Lead ini sudah dikonversi menjadi siswa aktif.");
    }

    const [pkg] = await tx.select().from(packages).where(eq(packages.id, input.packageId)).limit(1);
    if (!pkg) throw new AppError("NOT_FOUND", 404, "Paket belajar tidak ditemukan.");

    // Cari atau buat parent profile
    let [parent] = await tx
      .select()
      .from(parentProfiles)
      .where(eq(parentProfiles.phoneWa, lead.parentWa))
      .limit(1);
    if (!parent) {
      [parent] = await tx
        .insert(parentProfiles)
        .values({
          userId: input.parentUserId,
          fullName: lead.parentName,
          phoneWa: lead.parentWa,
        })
        .returning();
    }

    const studentCode = `STD-${input.branchCode}-${String(Date.now()).slice(-4)}`;
    const { tokenHash } = generateStudentQrToken(studentCode, 1);

    const [student] = await tx
      .insert(students)
      .values({
        branchId: input.branchId,
        studentCode,
        fullName: lead.childName,
        nickname: lead.childName.split(" ")[0] ?? lead.childName,
        birthDate: `${new Date().getFullYear() - lead.childAgeYears}-01-01`,
        schoolGrade: lead.schoolGrade,
        programId: lead.programId,
        currentLevelId: pkg.levelId,
        qrTokenHash: tokenHash,
        qrVersion: 1,
      })
      .returning();

    await tx.insert(parentStudentLinks).values({
      parentId: parent.id,
      studentId: student.id,
      relationship: "guardian",
      isPrimary: true,
    });

    await tx.insert(studentConsents).values([
      { studentId: student.id, parentId: parent.id, type: "data_processing", granted: true },
      { studentId: student.id, parentId: parent.id, type: "whatsapp_notification", granted: true },
      { studentId: student.id, parentId: parent.id, type: "photo_publication", granted: false },
    ]);

    const today = new Date();
    const validUntil = new Date(today.getTime() + pkg.validDays * 86_400_000);
    const [enrollment] = await tx
      .insert(enrollments)
      .values({
        branchId: input.branchId,
        studentId: student.id,
        packageId: pkg.id,
        levelId: pkg.levelId,
        status: "pending_payment",
        validFrom: today.toISOString().slice(0, 10),
        validUntil: validUntil.toISOString().slice(0, 10),
        totalSessions: pkg.sessionCount ?? 0,
        cachedRemainingSessions: 0,
      })
      .returning();

    const totalIdr = pkg.priceIdr + pkg.registrationFeeIdr;
    const dueAt = new Date(today.getTime() + 7 * 86_400_000);
    const [invoice] = await tx
      .insert(invoices)
      .values({
        branchId: input.branchId,
        parentId: parent.id,
        enrollmentId: enrollment.id,
        invoiceNumber: `INV/${input.branchCode}/${today.toISOString().slice(0, 7).replace("-", "")}/${String(Date.now()).slice(-4)}`,
        status: "draft",
        subtotalIdr: totalIdr,
        discountIdr: 0,
        totalIdr,
        dueAt,
      })
      .returning();

    await tx
      .update(leads)
      .set({ status: "converted", convertedStudentId: student.id, updatedAt: new Date() })
      .where(eq(leads.id, lead.id));

    await writeAuditLog(tx, {
      branchId: input.branchId,
      actorId: input.actorId,
      actorRole: input.actorRole,
      action: "lead.convert",
      entityType: "student",
      entityId: student.id,
      afterJson: { studentCode, enrollmentId: enrollment.id, invoiceNumber: invoice.invoiceNumber },
      reason: `Konversi lead ${lead.parentName}`,
    });

    return { student, enrollment, invoice };
  });
}
