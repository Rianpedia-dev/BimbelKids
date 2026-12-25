import { sql } from "drizzle-orm";
import {
  boolean,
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
import { branches, levels, programs, rooms } from "./master";
import { students } from "./family";
import { enrollments, quotaLedgers } from "./enrollment";
import {
  attendanceMethodEnum,
  attendanceStatusEnum,
  rescheduleStatusEnum,
  sessionStatusEnum,
} from "./enums";

export const classGroups = pgTable("class_groups", {
  id: uuid("id").defaultRandom().primaryKey(),
  branchId: uuid("branch_id")
    .notNull()
    .references(() => branches.id, { onDelete: "cascade" }),
  programId: uuid("program_id")
    .notNull()
    .references(() => programs.id, { onDelete: "restrict" }),
  levelId: uuid("level_id").references(() => levels.id, { onDelete: "set null" }),
  roomId: uuid("room_id")
    .notNull()
    .references(() => rooms.id, { onDelete: "restrict" }),
  primaryTutorId: text("primary_tutor_id")
    .notNull()
    .references(() => user.id, { onDelete: "restrict" }),
  backupTutorId: text("backup_tutor_id").references(() => user.id, { onDelete: "set null" }),
  name: text("name").notNull(),
  maxStudents: smallint("max_students").notNull().default(8),
  recurrenceRule: jsonb("recurrence_rule").$type<{
    daysOfWeek: number[];
    startTime: string;
    durationMinutes: number;
  }>(),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const classGroupStudents = pgTable(
  "class_group_students",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    classGroupId: uuid("class_group_id")
      .notNull()
      .references(() => classGroups.id, { onDelete: "cascade" }),
    studentId: uuid("student_id")
      .notNull()
      .references(() => students.id, { onDelete: "cascade" }),
    enrollmentId: uuid("enrollment_id")
      .notNull()
      .references(() => enrollments.id, { onDelete: "restrict" }),
    joinedAt: timestamp("joined_at", { withTimezone: true }).defaultNow().notNull(),
    leftAt: timestamp("left_at", { withTimezone: true }),
  },
  (t) => [
    uniqueIndex("class_group_students_active_uidx")
      .on(t.classGroupId, t.studentId)
      .where(sql`${t.leftAt} IS NULL`),
  ]
);

export const classSessions = pgTable(
  "class_sessions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    branchId: uuid("branch_id")
      .notNull()
      .references(() => branches.id, { onDelete: "cascade" }),
    classGroupId: uuid("class_group_id")
      .notNull()
      .references(() => classGroups.id, { onDelete: "cascade" }),
    roomId: uuid("room_id")
      .notNull()
      .references(() => rooms.id, { onDelete: "restrict" }),
    tutorId: text("tutor_id")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    originalTutorId: text("original_tutor_id").references(() => user.id, { onDelete: "set null" }),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    endsAt: timestamp("ends_at", { withTimezone: true }).notNull(),
    topicSummary: text("topic_summary").default(""),
    status: sessionStatusEnum("status").notNull().default("scheduled"),
    isMakeupForSessionId: uuid("is_makeup_for_session_id"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index("class_sessions_branch_starts_idx").on(t.branchId, t.startsAt),
    index("class_sessions_tutor_starts_idx").on(t.tutorId, t.startsAt),
    index("class_sessions_room_starts_idx").on(t.roomId, t.startsAt),
  ]
);

export const attendances = pgTable(
  "attendances",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    classSessionId: uuid("class_session_id")
      .notNull()
      .references(() => classSessions.id, { onDelete: "cascade" }),
    branchId: uuid("branch_id")
      .notNull()
      .references(() => branches.id, { onDelete: "cascade" }),
    studentId: uuid("student_id")
      .notNull()
      .references(() => students.id, { onDelete: "restrict" }),
    enrollmentId: uuid("enrollment_id")
      .notNull()
      .references(() => enrollments.id, { onDelete: "restrict" }),
    status: attendanceStatusEnum("status").notNull(),
    method: attendanceMethodEnum("method").notNull().default("tutor_manual"),
    checkInAt: timestamp("check_in_at", { withTimezone: true }),
    checkOutAt: timestamp("check_out_at", { withTimezone: true }),
    pickedUpBy: text("picked_up_by"),
    quotaDeducted: boolean("quota_deducted").notNull().default(false),
    ledgerEntryId: uuid("ledger_entry_id").references(() => quotaLedgers.id, { onDelete: "set null" }),
    recordedById: text("recorded_by_id").references(() => user.id, { onDelete: "set null" }),
    notes: text("notes").default(""),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    uniqueIndex("attendances_session_student_uidx").on(t.classSessionId, t.studentId),
    index("attendances_student_checkin_idx").on(t.studentId, t.checkInAt),
  ]
);

export const rescheduleRequests = pgTable(
  "reschedule_requests",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    branchId: uuid("branch_id")
      .notNull()
      .references(() => branches.id, { onDelete: "cascade" }),
    studentId: uuid("student_id")
      .notNull()
      .references(() => students.id, { onDelete: "cascade" }),
    enrollmentId: uuid("enrollment_id")
      .notNull()
      .references(() => enrollments.id, { onDelete: "restrict" }),
    sourceSessionId: uuid("source_session_id")
      .notNull()
      .references(() => classSessions.id, { onDelete: "restrict" }),
    requestedById: text("requested_by_id")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    reason: text("reason").notNull(),
    status: rescheduleStatusEnum("status").notNull().default("pending_approval"),
    makeupSessionId: uuid("makeup_session_id").references(() => classSessions.id, {
      onDelete: "set null",
    }),
    reviewedById: text("reviewed_by_id").references(() => user.id, { onDelete: "set null" }),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
    reviewNotes: text("review_notes"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("reschedule_branch_status_idx").on(t.branchId, t.status)]
);
