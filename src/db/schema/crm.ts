import { sql } from "drizzle-orm";
import { check, index, pgTable, smallint, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { user } from "./auth";
import { branches, levels, programs, rooms } from "./master";
import { leadStatusEnum, sessionStatusEnum } from "./enums";

export const leads = pgTable(
  "leads",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    branchId: uuid("branch_id")
      .notNull()
      .references(() => branches.id, { onDelete: "cascade" }),
    parentName: text("parent_name").notNull(),
    parentWa: text("parent_wa").notNull(),
    parentEmail: text("parent_email"),
    childName: text("child_name").notNull(),
    childAgeYears: smallint("child_age_years").notNull(),
    schoolGrade: text("school_grade").notNull(),
    programId: uuid("program_id").references(() => programs.id, { onDelete: "set null" }),
    source: text("source").notNull().default("web_form"),
    status: leadStatusEnum("status").notNull().default("new"),
    lostReason: text("lost_reason"),
    notes: text("notes").default(""),
    assignedAdminId: text("assigned_admin_id").references(() => user.id, { onDelete: "set null" }),
    convertedStudentId: uuid("converted_student_id"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("leads_branch_status_created_idx").on(t.branchId, t.status, t.createdAt)]
);

export const trialSessions = pgTable(
  "trial_sessions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    leadId: uuid("lead_id")
      .notNull()
      .references(() => leads.id, { onDelete: "cascade" }),
    branchId: uuid("branch_id")
      .notNull()
      .references(() => branches.id, { onDelete: "cascade" }),
    roomId: uuid("room_id").references(() => rooms.id, { onDelete: "set null" }),
    tutorId: text("tutor_id")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    endsAt: timestamp("ends_at", { withTimezone: true }).notNull(),
    status: sessionStatusEnum("status").notNull().default("scheduled"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("trial_sessions_tutor_starts_idx").on(t.tutorId, t.startsAt)]
);

export const trialObservations = pgTable(
  "trial_observations",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    trialSessionId: uuid("trial_session_id")
      .notNull()
      .references(() => trialSessions.id, { onDelete: "cascade" }),
    focusScore: smallint("focus_score").notNull(),
    literacyScore: smallint("literacy_score").notNull(),
    numeracyScore: smallint("numeracy_score").notNull(),
    confidenceScore: smallint("confidence_score").notNull(),
    notes: text("notes").notNull().default(""),
    recommendedProgramId: uuid("recommended_program_id").references(() => programs.id, {
      onDelete: "set null",
    }),
    recommendedLevelId: uuid("recommended_level_id").references(() => levels.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    uniqueIndex("trial_obs_session_uidx").on(t.trialSessionId),
    check("trial_obs_scores_chk", sql`${t.focusScore} BETWEEN 1 AND 5 AND ${t.literacyScore} BETWEEN 1 AND 5 AND ${t.numeracyScore} BETWEEN 1 AND 5 AND ${t.confidenceScore} BETWEEN 1 AND 5`),
  ]
);
