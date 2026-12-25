import { sql } from "drizzle-orm";
import {
  check,
  date,
  index,
  integer,
  pgTable,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { user } from "./auth";
import { branches, levels, packages } from "./master";
import { students } from "./family";
import { enrollmentStatusEnum, ledgerEntryTypeEnum } from "./enums";

export const enrollments = pgTable(
  "enrollments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    branchId: uuid("branch_id")
      .notNull()
      .references(() => branches.id, { onDelete: "restrict" }),
    studentId: uuid("student_id")
      .notNull()
      .references(() => students.id, { onDelete: "restrict" }),
    packageId: uuid("package_id")
      .notNull()
      .references(() => packages.id, { onDelete: "restrict" }),
    levelId: uuid("level_id").references(() => levels.id, { onDelete: "set null" }),
    status: enrollmentStatusEnum("status").notNull().default("pending_payment"),
    validFrom: date("valid_from").notNull(),
    validUntil: date("valid_until").notNull(),
    totalSessions: integer("total_sessions").notNull().default(0),
    cachedRemainingSessions: integer("cached_remaining_sessions").notNull().default(0),
    usedExcusedReschedules: smallint("used_excused_reschedules").notNull().default(0),
    previousEnrollmentId: uuid("previous_enrollment_id"),
    notes: text("notes").default(""),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index("enrollments_student_status_idx").on(t.studentId, t.status),
    index("enrollments_branch_valid_until_idx").on(t.branchId, t.validUntil),
  ]
);

/**
 * APPEND-ONLY / IMMUTABLE LEDGER.
 * DB application role MUST have UPDATE/DELETE/TRUNCATE revoked.
 */
export const quotaLedgers = pgTable(
  "quota_ledgers",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    enrollmentId: uuid("enrollment_id")
      .notNull()
      .references(() => enrollments.id, { onDelete: "restrict" }),
    branchId: uuid("branch_id")
      .notNull()
      .references(() => branches.id, { onDelete: "restrict" }),
    entryType: ledgerEntryTypeEnum("entry_type").notNull(),
    deltaSessions: integer("delta_sessions").notNull(),
    balanceAfter: integer("balance_after").notNull(),
    refSessionId: uuid("ref_session_id"),
    refPaymentId: uuid("ref_payment_id"),
    refCreditNoteId: uuid("ref_credit_note_id"),
    idempotencyKey: text("idempotency_key"),
    reason: text("reason").notNull(),
    actorId: text("actor_id").references(() => user.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    uniqueIndex("quota_ledgers_idempotency_uidx")
      .on(t.idempotencyKey)
      .where(sql`${t.idempotencyKey} IS NOT NULL`),
    index("quota_ledgers_enrollment_created_idx").on(t.enrollmentId, t.createdAt),
    check("quota_ledgers_delta_nonzero_chk", sql`${t.deltaSessions} <> 0`),
  ]
);
