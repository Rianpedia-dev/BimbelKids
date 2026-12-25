import {
  char,
  index,
  integer,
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
import { students } from "./family";
import { notificationChannelEnum, notificationStatusEnum, reportStatusEnum } from "./enums";

export const monthlyReports = pgTable(
  "monthly_reports",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    branchId: uuid("branch_id")
      .notNull()
      .references(() => branches.id, { onDelete: "cascade" }),
    studentId: uuid("student_id")
      .notNull()
      .references(() => students.id, { onDelete: "cascade" }),
    periodMonth: char("period_month", { length: 7 }).notNull(), // YYYY-MM
    status: reportStatusEnum("status").notNull().default("draft"),
    attendanceSummaryJson: jsonb("attendance_summary_json").notNull(),
    assignmentSummaryJson: jsonb("assignment_summary_json").notNull(),
    competencySummaryJson: jsonb("competency_summary_json").notNull(),
    tutorNarrative: text("tutor_narrative").notNull().default(""),
    pdfStorageKey: text("pdf_storage_key"),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    publishedById: text("published_by_id").references(() => user.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex("monthly_reports_student_period_uidx").on(t.studentId, t.periodMonth)]
);

export const notificationLogs = pgTable(
  "notification_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    branchId: uuid("branch_id")
      .notNull()
      .references(() => branches.id, { onDelete: "cascade" }),
    recipientUserId: text("recipient_user_id").references(() => user.id, { onDelete: "set null" }),
    recipientTarget: text("recipient_target").notNull(),
    channel: notificationChannelEnum("channel").notNull(),
    templateCode: text("template_code").notNull(),
    payloadJson: jsonb("payload_json").notNull(),
    status: notificationStatusEnum("status").notNull().default("queued"),
    providerMessageId: text("provider_message_id"),
    retryCount: smallint("retry_count").notNull().default(0),
    lastError: text("last_error"),
    eventRef: text("event_ref"),
    sentAt: timestamp("sent_at", { withTimezone: true }),
    deliveredAt: timestamp("delivered_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index("notification_logs_status_created_idx").on(t.status, t.createdAt),
    uniqueIndex("notification_logs_event_ref_uidx").on(t.eventRef),
  ]
);

export const jobDlq = pgTable("job_dlq", {
  id: uuid("id").defaultRandom().primaryKey(),
  queueName: text("queue_name").notNull(),
  jobKey: text("job_key").notNull(),
  payloadJson: jsonb("payload_json").notNull(),
  errorMessage: text("error_message").notNull(),
  attempts: integer("attempts").notNull().default(1),
  failedAt: timestamp("failed_at", { withTimezone: true }).defaultNow().notNull(),
  resolvedAt: timestamp("resolved_at", { withTimezone: true }),
  resolvedById: text("resolved_by_id").references(() => user.id, { onDelete: "set null" }),
});

/**
 * APPEND-ONLY / IMMUTABLE AUDIT LOG.
 * DB application role MUST have UPDATE/DELETE/TRUNCATE revoked.
 */
export const auditLogs = pgTable(
  "audit_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    branchId: uuid("branch_id").references(() => branches.id, { onDelete: "set null" }),
    actorId: text("actor_id").references(() => user.id, { onDelete: "set null" }),
    actorRole: text("actor_role").notNull(),
    action: text("action").notNull(),
    entityType: text("entity_type").notNull(),
    entityId: text("entity_id"),
    beforeJson: jsonb("before_json"),
    afterJson: jsonb("after_json"),
    reason: text("reason"),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index("audit_logs_branch_created_idx").on(t.branchId, t.createdAt),
    index("audit_logs_entity_idx").on(t.entityType, t.entityId),
  ]
);

export const churnSnapshots = pgTable(
  "churn_snapshots",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    branchId: uuid("branch_id")
      .notNull()
      .references(() => branches.id, { onDelete: "cascade" }),
    studentId: uuid("student_id")
      .notNull()
      .references(() => students.id, { onDelete: "cascade" }),
    snapshotDate: char("snapshot_date", { length: 10 }).notNull(), // YYYY-MM-DD
    riskLevel: text("risk_level").notNull(), // low | medium | high
    reasonsJson: jsonb("reasons_json").$type<string[]>().notNull(),
    attendance30dPct: smallint("attendance_30d_pct").notNull(),
    consecutiveAbsences: smallint("consecutive_absences").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex("churn_snapshots_student_date_uidx").on(t.studentId, t.snapshotDate)]
);

export const rateLimitBuckets = pgTable(
  "rate_limit_buckets",
  {
    key: text("key").primaryKey(),
    count: integer("count").notNull().default(1),
    resetAt: timestamp("reset_at", { withTimezone: true }).notNull(),
  },
  (t) => [index("rate_limit_reset_idx").on(t.resetAt)]
);
