import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { branches, invoiceItems, invoices, parentProfiles } from "@/db/schema";
import { assertResourceInBranch, requirePermission } from "@/lib/dal";
import { AppError, toErrorResponse } from "@/lib/errors";
import { renderInvoicePdfBuffer } from "@/lib/pdf";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const ctx = await requirePermission("billing", ["read"]);
    const { id } = await context.params;

    const [invoice] = await db.select().from(invoices).where(eq(invoices.id, id)).limit(1);
    if (!invoice) throw new AppError("NOT_FOUND", 404, "Invoice tidak ditemukan.");
    assertResourceInBranch(invoice.branchId, ctx.branchId);

    if (ctx.role === "parent") {
      const [parent] = await db
        .select()
        .from(parentProfiles)
        .where(eq(parentProfiles.userId, ctx.userId))
        .limit(1);
      if (!parent || parent.id !== invoice.parentId) {
        throw new AppError("FORBIDDEN_RESOURCE", 403, "Anda hanya dapat mengunduh invoice milik sendiri.");
      }
    }

    const [branch] = await db.select().from(branches).where(eq(branches.id, invoice.branchId)).limit(1);
    const [parent] = await db
      .select()
      .from(parentProfiles)
      .where(eq(parentProfiles.id, invoice.parentId))
      .limit(1);
    const items = await db.select().from(invoiceItems).where(eq(invoiceItems.invoiceId, invoice.id));

    const pdf = await renderInvoicePdfBuffer({
      branchName: branch?.name ?? "BimbelKids OS",
      invoiceNumber: invoice.invoiceNumber,
      parentName: parent?.fullName ?? "-",
      status: invoice.status,
      items: items.map((i) => ({
        description: i.description,
        quantity: i.quantity,
        amountIdr: i.amountIdr,
      })),
      subtotalIdr: invoice.subtotalIdr,
      discountIdr: invoice.discountIdr,
      totalIdr: invoice.totalIdr,
      paidIdr: invoice.paidIdr,
    });

    return new NextResponse(new Uint8Array(pdf), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="${invoice.invoiceNumber.replace(/\//g, "-")}.pdf"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    return toErrorResponse(error);
  }
}
