import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  check,
  index,
  jsonb,
  pgTable,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { user } from "./auth";
import { branches } from "./master";
import { parentProfiles } from "./family";
import { enrollments } from "./enrollment";
import {
  creditNoteStatusEnum,
  creditNoteTypeEnum,
  invoiceStatusEnum,
  paymentMethodEnum,
  paymentStatusEnum,
} from "./enums";

export const invoices = pgTable(
  "invoices",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    branchId: uuid("branch_id")
      .notNull()
      .references(() => branches.id, { onDelete: "restrict" }),
    parentId: uuid("parent_id")
      .notNull()
      .references(() => parentProfiles.id, { onDelete: "restrict" }),
    enrollmentId: uuid("enrollment_id").references(() => enrollments.id, { onDelete: "set null" }),
    invoiceNumber: text("invoice_number").notNull().unique(),
    status: invoiceStatusEnum("status").notNull().default("draft"),
    subtotalIdr: bigint("subtotal_idr", { mode: "number" }).notNull(),
    discountIdr: bigint("discount_idr", { mode: "number" }).notNull().default(0),
    totalIdr: bigint("total_idr", { mode: "number" }).notNull(),
    paidIdr: bigint("paid_idr", { mode: "number" }).notNull().default(0),
    creditAppliedIdr: bigint("credit_applied_idr", { mode: "number" }).notNull().default(0),
    dueAt: timestamp("due_at", { withTimezone: true }).notNull(),
    issuedAt: timestamp("issued_at", { withTimezone: true }).defaultNow().notNull(),
    paidAt: timestamp("paid_at", { withTimezone: true }),
    paymentUrl: text("payment_url"),
    provider: text("provider"),
    providerRef: text("provider_ref"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index("invoices_branch_status_due_idx").on(t.branchId, t.status, t.dueAt),
    index("invoices_parent_status_idx").on(t.parentId, t.status),
    check("invoices_total_nonneg_chk", sql`${t.totalIdr} >= 0`),
  ]
);

export const invoiceItems = pgTable("invoice_items", {
  id: uuid("id").defaultRandom().primaryKey(),
  invoiceId: uuid("invoice_id")
    .notNull()
    .references(() => invoices.id, { onDelete: "cascade" }),
  description: text("description").notNull(),
  quantity: smallint("quantity").notNull().default(1),
  unitPriceIdr: bigint("unit_price_idr", { mode: "number" }).notNull(),
  amountIdr: bigint("amount_idr", { mode: "number" }).notNull(),
});

export const payments = pgTable(
  "payments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    invoiceId: uuid("invoice_id")
      .notNull()
      .references(() => invoices.id, { onDelete: "restrict" }),
    branchId: uuid("branch_id")
      .notNull()
      .references(() => branches.id, { onDelete: "restrict" }),
    method: paymentMethodEnum("method").notNull(),
    status: paymentStatusEnum("status").notNull().default("pending"),
    amountIdr: bigint("amount_idr", { mode: "number" }).notNull(),
    provider: text("provider").notNull(),
    providerRef: text("provider_ref").notNull(),
    proofStorageKey: text("proof_storage_key"),
    paidAt: timestamp("paid_at", { withTimezone: true }),
    verifiedById: text("verified_by_id").references(() => user.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    uniqueIndex("payments_provider_ref_uidx").on(t.provider, t.providerRef),
    check("payments_amount_positive_chk", sql`${t.amountIdr} > 0`),
  ]
);

export const webhookEvents = pgTable(
  "webhook_events",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    provider: text("provider").notNull(),
    providerEventId: text("provider_event_id").notNull(),
    eventType: text("event_type").notNull(),
    signatureValid: boolean("signature_valid").notNull().default(false),
    payloadJson: jsonb("payload_json").notNull(),
    status: text("status").notNull().default("received"), // received | processed | ignored | failed
    errorMessage: text("error_message"),
    processedAt: timestamp("processed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex("webhook_events_provider_event_uidx").on(t.provider, t.providerEventId)]
);

export const creditNotes = pgTable(
  "credit_notes",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    branchId: uuid("branch_id")
      .notNull()
      .references(() => branches.id, { onDelete: "restrict" }),
    parentId: uuid("parent_id")
      .notNull()
      .references(() => parentProfiles.id, { onDelete: "restrict" }),
    invoiceId: uuid("invoice_id")
      .notNull()
      .references(() => invoices.id, { onDelete: "restrict" }),
    paymentId: uuid("payment_id").references(() => payments.id, { onDelete: "set null" }),
    creditNoteNumber: text("credit_note_number").notNull().unique(),
    type: creditNoteTypeEnum("type").notNull(),
    amountIdr: bigint("amount_idr", { mode: "number" }).notNull(),
    reason: text("reason").notNull(),
    status: creditNoteStatusEnum("status").notNull().default("pending_approval"),
    requestedById: text("requested_by_id")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    approvedById: text("approved_by_id").references(() => user.id, { onDelete: "set null" }),
    approvedAt: timestamp("approved_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [check("credit_notes_amount_positive_chk", sql`${t.amountIdr} > 0`)]
);
