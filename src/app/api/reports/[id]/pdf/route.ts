import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { branches, monthlyReports, students } from "@/db/schema";
import { assertParentOfStudent, assertResourceInBranch, requirePermission } from "@/lib/dal";
import { AppError, toErrorResponse } from "@/lib/errors";
import { renderMonthlyReportPdfBuffer } from "@/lib/pdf";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const ctx = await requirePermission("report", ["read"]);
    const { id } = await context.params;

    const [report] = await db
      .select()
      .from(monthlyReports)
      .where(eq(monthlyReports.id, id))
      .limit(1);
    if (!report) throw new AppError("NOT_FOUND", 404, "Rapor tidak ditemukan.");
    assertResourceInBranch(report.branchId, ctx.branchId);

    if (ctx.role === "parent") {
      await assertParentOfStudent(ctx.userId, report.studentId);
      if (report.status !== "published") {
        throw new AppError("FORBIDDEN_RESOURCE", 403, "Rapor belum diterbitkan.");
      }
    }

    const [branch] = await db.select().from(branches).where(eq(branches.id, report.branchId)).limit(1);
    const [student] = await db.select().from(students).where(eq(students.id, report.studentId)).limit(1);

    const att = report.attendanceSummaryJson as { present?: number; total?: number };
    const asg = report.assignmentSummaryJson as { completed?: number; total?: number };

    const pdf = await renderMonthlyReportPdfBuffer({
      branchName: branch?.name ?? "BimbelKids OS",
      studentName: student?.fullName ?? "-",
      periodMonth: report.periodMonth,
      attendanceSummary: `${att.present ?? 0} / ${att.total ?? 0} sesi`,
      assignmentSummary: `${asg.completed ?? 0} / ${asg.total ?? 0} tugas`,
      narrative: report.tutorNarrative,
    });

    return new NextResponse(new Uint8Array(pdf), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="rapor-${student?.studentCode ?? id}-${report.periodMonth}.pdf"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    return toErrorResponse(error);
  }
}
