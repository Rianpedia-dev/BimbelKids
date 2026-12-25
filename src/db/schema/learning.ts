import {
  jsonb,
  numeric,
  pgTable,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { user } from "./auth";
import { branches, levels, programs } from "./master";
import { students } from "./family";
import { classGroups, classSessions } from "./scheduling";
import { assignmentTypeEnum, submissionStatusEnum } from "./enums";

export const materials = pgTable("materials", {
  id: uuid("id").defaultRandom().primaryKey(),
  branchId: uuid("branch_id")
    .notNull()
    .references(() => branches.id, { onDelete: "cascade" }),
  programId: uuid("program_id")
    .notNull()
    .references(() => programs.id, { onDelete: "restrict" }),
  levelId: uuid("level_id").references(() => levels.id, { onDelete: "set null" }),
  title: text("title").notNull(),
  description: text("description").default(""),
  fileStorageKey: text("file_storage_key"),
  externalUrl: text("external_url"),
  mimeType: text("mime_type"),
  sessionOrder: smallint("session_order"),
  createdById: text("created_by_id").references(() => user.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const assignments = pgTable("assignments", {
  id: uuid("id").defaultRandom().primaryKey(),
  branchId: uuid("branch_id")
    .notNull()
    .references(() => branches.id, { onDelete: "cascade" }),
  classGroupId: uuid("class_group_id")
    .notNull()
    .references(() => classGroups.id, { onDelete: "cascade" }),
  classSessionId: uuid("class_session_id").references(() => classSessions.id, {
    onDelete: "set null",
  }),
  title: text("title").notNull(),
  instructions: text("instructions").default(""),
  type: assignmentTypeEnum("type").notNull(),
  questionsJson: jsonb("questions_json").$type<
    Array<{ id: string; prompt: string; options?: string[]; correctOptionIndex?: number }>
  >(),
  maxScore: smallint("max_score").notNull().default(100),
  dueAt: timestamp("due_at", { withTimezone: true }).notNull(),
  createdById: text("created_by_id").references(() => user.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const submissions = pgTable(
  "submissions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    assignmentId: uuid("assignment_id")
      .notNull()
      .references(() => assignments.id, { onDelete: "cascade" }),
    studentId: uuid("student_id")
      .notNull()
      .references(() => students.id, { onDelete: "cascade" }),
    status: submissionStatusEnum("status").notNull().default("draft"),
    answersJson: jsonb("answers_json").$type<Record<string, unknown>>(),
    attachmentStorageKeys: text("attachment_storage_keys").array().notNull().default([]),
    score: numeric("score", { precision: 5, scale: 2 }),
    feedback: text("feedback").default(""),
    submittedAt: timestamp("submitted_at", { withTimezone: true }),
    gradedAt: timestamp("graded_at", { withTimezone: true }),
    gradedById: text("graded_by_id").references(() => user.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex("submissions_assignment_student_uidx").on(t.assignmentId, t.studentId)]
);

export const evaluations = pgTable(
  "evaluations",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    classSessionId: uuid("class_session_id")
      .notNull()
      .references(() => classSessions.id, { onDelete: "cascade" }),
    studentId: uuid("student_id")
      .notNull()
      .references(() => students.id, { onDelete: "cascade" }),
    tutorId: text("tutor_id")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    accuracyScore: smallint("accuracy_score"),
    independenceScore: smallint("independence_score"),
    focusScore: smallint("focus_score"),
    behaviorTags: text("behavior_tags").array().notNull().default([]),
    strengthNote: text("strength_note").default(""),
    improvementNote: text("improvement_note").default(""),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex("evaluations_session_student_uidx").on(t.classSessionId, t.studentId)]
);

export const studentBadges = pgTable("student_badges", {
  id: uuid("id").defaultRandom().primaryKey(),
  studentId: uuid("student_id")
    .notNull()
    .references(() => students.id, { onDelete: "cascade" }),
  badgeCode: text("badge_code").notNull(),
  title: text("title").notNull(),
  awardedById: text("awarded_by_id").references(() => user.id, { onDelete: "set null" }),
  awardedReason: text("awarded_reason").default(""),
  awardedAt: timestamp("awarded_at", { withTimezone: true }).defaultNow().notNull(),
});
