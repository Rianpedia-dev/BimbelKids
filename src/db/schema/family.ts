import {
  boolean,
  date,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { user } from "./auth";
import { branches, levels, programs } from "./master";
import { consentTypeEnum } from "./enums";

export const parentProfiles = pgTable(
  "parent_profiles",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .unique()
      .references(() => user.id, { onDelete: "restrict" }),
    fullName: text("full_name").notNull(),
    phoneWa: text("phone_wa").notNull(),
    address: text("address").notNull().default(""),
    emergencyContactName: text("emergency_contact_name").default(""),
    emergencyContactWa: text("emergency_contact_wa").default(""),
    anonymizedAt: timestamp("anonymized_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("parent_profiles_phone_idx").on(t.phoneWa)]
);

export const students = pgTable(
  "students",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    branchId: uuid("branch_id")
      .notNull()
      .references(() => branches.id, { onDelete: "restrict" }),
    studentCode: text("student_code").notNull().unique(),
    userId: text("user_id").references(() => user.id, { onDelete: "set null" }),
    fullName: text("full_name").notNull(),
    nickname: text("nickname").notNull(),
    birthDate: date("birth_date").notNull(),
    gender: text("gender"),
    schoolName: text("school_name").default(""),
    schoolGrade: text("school_grade").default(""),
    programId: uuid("program_id").references(() => programs.id, { onDelete: "set null" }),
    currentLevelId: uuid("current_level_id").references(() => levels.id, { onDelete: "set null" }),
    allergyOrSpecialNotes: text("allergy_or_special_notes").default(""),
    qrTokenHash: text("qr_token_hash").unique(),
    qrVersion: integer("qr_version").notNull().default(1),
    kioskPinHash: text("kiosk_pin_hash"),
    photoStorageKey: text("photo_storage_key"),
    isActive: boolean("is_active").notNull().default(true),
    anonymizedAt: timestamp("anonymized_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("students_branch_active_idx").on(t.branchId, t.isActive)]
);

export const parentStudentLinks = pgTable(
  "parent_student_links",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    parentId: uuid("parent_id")
      .notNull()
      .references(() => parentProfiles.id, { onDelete: "cascade" }),
    studentId: uuid("student_id")
      .notNull()
      .references(() => students.id, { onDelete: "cascade" }),
    relationship: text("relationship").notNull().default("guardian"),
    isPrimary: boolean("is_primary").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex("parent_student_uidx").on(t.parentId, t.studentId)]
);

export const studentConsents = pgTable(
  "student_consents",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    studentId: uuid("student_id")
      .notNull()
      .references(() => students.id, { onDelete: "cascade" }),
    parentId: uuid("parent_id")
      .notNull()
      .references(() => parentProfiles.id, { onDelete: "cascade" }),
    type: consentTypeEnum("type").notNull(),
    granted: boolean("granted").notNull().default(false),
    policyVersion: text("policy_version").notNull().default("v2.0"),
    grantedAt: timestamp("granted_at", { withTimezone: true }).defaultNow().notNull(),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
    ipAddress: text("ip_address"),
  },
  (t) => [index("student_consents_student_type_idx").on(t.studentId, t.type)]
);
