import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  creditNotes,
  enrollments,
  invoices,
  notificationLogs,
  packages,
  parentProfiles,
  payments,
  webhookEvents,
} from "@/db/schema";
import { writeAuditLog } from "@/lib/audit";
import { AppError } from "@/lib/errors";
import { getPaymentProvider } from "@/lib/providers/payment";
import { appendQuotaEntry } from "@/features/enrollment/services";

const TERMINAL_INVOICE_STATES = new Set(["paid", "partially_refunded", "refunded", "void"]);

export function canTransitionInvoice(from: string, to: string): boolean {
  if (from === to) return true;
  if (from === "draft") return ["pending", "void"].includes(to);
  if (from === "pending") return ["paid", "expired", "void"].includes(to);
  if (from === "expired") return ["pending", "paid", "void"].includes(to);
  if (from === "paid") return ["partially_refunded", "refunded"].includes(to);
  if (from === "partially_refunded") return ["refunded"].includes(to);
  return false;
}

export async function processPaymentWebhook(rawBody: string, headers: Headers) {
  const provider = getPaymentProvider();
  const signatureValid = provider.verifyWebhook(rawBody, headers);

  let payload: Record<string, unknown>;
  try {
    payload = JSON.parse(rawBody) as Record<string, unknown>;
  } catch {
    throw new AppError("INVALID_JSON", 400, "Payload webhook bukan JSON valid.");
  }

  const parsed = provider.parseWebhook(payload);
  if (!parsed.providerEventId) {
    throw new AppError("MISSING_EVENT_ID", 400, "provider_event_id wajib ada.");
  }

  // Signature invalid -> catat audit dan tolak 401
  if (!signatureValid) {
    await db
      .insert(webhookEvents)
      .values({
        provider: parsed.provider,
        providerEventId: `${parsed.providerEventId}:invalid:${Date.now()}`,
        eventType: parsed.eventType,
        signatureValid: false,
        payloadJson: payload,
        status: "failed",
        errorMessage: "HMAC signature tidak valid",
      })
      .onConflictDoNothing();
    throw new AppError("INVALID_SIGNATURE", 401, "Signature webhook tidak valid.");
  }

  // Insert idempoten pada webhook_events
  const inserted = await db
    .insert(webhookEvents)
    .values({
      provider: parsed.provider,
      providerEventId: parsed.providerEventId,
      eventType: parsed.eventType,
      signatureValid: true,
      payloadJson: payload,
      status: "received",
    })
    .onConflictDoNothing()
    .returning();

  if (inserted.length === 0) {
    return { status: "ignored_duplicate" as const, providerEventId: parsed.providerEventId };
  }

  const eventRow = inserted[0];

  await db.transaction(async (tx) => {
    const [invoice] = await tx
      .select()
      .from(invoices)
      .where(eq(invoices.invoiceNumber, parsed.invoiceNumber))
      .for("update");

    if (!invoice) {
      await tx
        .update(webhookEvents)
        .set({ status: "failed", errorMessage: `Invoice ${parsed.invoiceNumber} tidak ditemukan` })
        .where(eq(webhookEvents.id, eventRow.id));
      return;
    }

    // Guard agar event out-of-order tidak menurunkan status paid
    if (parsed.status !== "settled" && TERMINAL_INVOICE_STATES.has(invoice.status)) {
      await tx
        .update(webhookEvents)
        .set({ status: "ignored", processedAt: new Date() })
        .where(eq(webhookEvents.id, eventRow.id));
      return;
    }

    if (parsed.status === "settled") {
      const [payment] = await tx
        .insert(payments)
        .values({
          invoiceId: invoice.id,
          branchId: invoice.branchId,
          method: parsed.method,
          status: "settled",
          amountIdr: parsed.amountIdr || invoice.totalIdr,
          provider: parsed.provider,
          providerRef: parsed.providerRef,
          paidAt: parsed.paidAt ? new Date(parsed.paidAt) : new Date(),
        })
        .onConflictDoNothing()
        .returning();

      const paidAmount = payment?.amountIdr ?? (parsed.amountIdr || invoice.totalIdr);

      await tx
        .update(invoices)
        .set({
          status: "paid",
          paidIdr: invoice.paidIdr + (payment ? paidAmount : 0),
          paidAt: new Date(),
          provider: parsed.provider,
          providerRef: parsed.providerRef,
          updatedAt: new Date(),
        })
        .where(eq(invoices.id, invoice.id));

      // Aktifkan enrollment & top-up kuota idempoten
      if (invoice.enrollmentId && payment) {
        const [enr] = await tx
          .select()
          .from(enrollments)
          .where(eq(enrollments.id, invoice.enrollmentId))
          .for("update");
        if (enr) {
          const [pkg] = await tx
            .select()
            .from(packages)
            .where(eq(packages.id, enr.packageId))
            .limit(1);
          const sessionTopup = pkg?.sessionCount ?? 0;
          const validUntil = new Date();
          validUntil.setDate(validUntil.getDate() + (pkg?.validDays ?? 45));

          await tx
            .update(enrollments)
            .set({
              status: "active",
              totalSessions: Math.max(enr.totalSessions, sessionTopup),
              validUntil: validUntil.toISOString().slice(0, 10),
              updatedAt: new Date(),
            })
            .where(eq(enrollments.id, enr.id));

          if (sessionTopup > 0) {
            await appendQuotaEntry(tx, {
              enrollmentId: enr.id,
              entryType: "topup_payment",
              deltaSessions: sessionTopup,
              idempotencyKey: `topup:${payment.id}`,
              refPaymentId: payment.id,
              reason: `Pembayaran lunas ${invoice.invoiceNumber} (${parsed.provider})`,
            });
          }
        }
      }

      // Outbox notif WA kwitansi
      const [parent] = await tx
        .select()
        .from(parentProfiles)
        .where(eq(parentProfiles.id, invoice.parentId))
        .limit(1);
      if (parent && payment) {
        await tx
          .insert(notificationLogs)
          .values({
            branchId: invoice.branchId,
            recipientUserId: parent.userId,
            recipientTarget: parent.phoneWa,
            channel: "whatsapp",
            templateCode: "payment_received",
            payloadJson: {
              invoiceNumber: invoice.invoiceNumber,
              amountIdr: paidAmount,
            },
            status: "queued",
            eventRef: `payment_ok:${payment.id}`,
          })
          .onConflictDoNothing();
      }
    } else if (parsed.status === "expired" && canTransitionInvoice(invoice.status, "expired")) {
      await tx
        .update(invoices)
        .set({ status: "expired", updatedAt: new Date() })
        .where(eq(invoices.id, invoice.id));
    }

    await tx
      .update(webhookEvents)
      .set({ status: "processed", processedAt: new Date() })
      .where(eq(webhookEvents.id, eventRow.id));
  });

  return { status: "processed" as const, providerEventId: parsed.providerEventId };
}

export async function reviewCreditNoteService(input: {
  creditNoteId: string;
  decision: "approved" | "rejected";
  reason: string;
  actorId: string;
  actorRole: string;
  branchId: string;
}) {
  return db.transaction(async (tx) => {
    const [cn] = await tx
      .select()
      .from(creditNotes)
      .where(and(eq(creditNotes.id, input.creditNoteId), eq(creditNotes.branchId, input.branchId)))
      .for("update");
    if (!cn) throw new AppError("NOT_FOUND", 404, "Credit note tidak ditemukan.");
    if (cn.status !== "pending_approval") {
      throw new AppError("CONFLICT", 409, "Credit note sudah diproses sebelumnya.");
    }

    if (input.decision === "approved") {
      const [inv] = await tx
        .select()
        .from(invoices)
        .where(eq(invoices.id, cn.invoiceId))
        .for("update");
      if (!inv) throw new AppError("NOT_FOUND", 404, "Invoice terkait tidak ditemukan.");

      const [sumRow] = await tx
        .select({
          totalApproved: sql<number>`COALESCE(SUM(${creditNotes.amountIdr}), 0)::bigint`,
        })
        .from(creditNotes)
        .where(and(eq(creditNotes.invoiceId, inv.id), eq(creditNotes.status, "approved")));

      if (Number(sumRow?.totalApproved ?? 0) + cn.amountIdr > inv.paidIdr) {
        throw new AppError(
          "REFUND_EXCEEDS_PAID",
          422,
          "Total kumulatif credit note melebihi nominal yang sudah dibayar."
        );
      }

      if (cn.type === "refund_full" || cn.type === "refund_partial") {
        await tx
          .update(invoices)
          .set({
            status: cn.type === "refund_full" ? "refunded" : "partially_refunded",
            updatedAt: new Date(),
          })
          .where(eq(invoices.id, inv.id));
      }
    }

    const [updated] = await tx
      .update(creditNotes)
      .set({
        status: input.decision,
        approvedById: input.actorId,
        approvedAt: new Date(),
      })
      .where(eq(creditNotes.id, cn.id))
      .returning();

    await writeAuditLog(tx, {
      branchId: input.branchId,
      actorId: input.actorId,
      actorRole: input.actorRole,
      action: `credit_note.${input.decision}`,
      entityType: "credit_note",
      entityId: cn.id,
      beforeJson: { status: cn.status },
      afterJson: { status: input.decision },
      reason: input.reason,
    });

    return updated;
  });
}
