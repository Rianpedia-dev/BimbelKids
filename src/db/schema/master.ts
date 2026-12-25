import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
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
import { organization } from "./auth";
import { packageTypeEnum } from "./enums";

export const branches = pgTable("branches", {
  id: uuid("id").defaultRandom().primaryKey(),
  organizationId: text("organization_id")
    .notNull()
    .unique()
    .references(() => organization.id, { onDelete: "restrict" }),
  code: text("code").notNull().unique(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  city: text("city").notNull(),
  address: text("address").notNull(),
  phoneWa: text("phone_wa").notNull(),
  timezone: text("timezone").notNull().default("Asia/Jakarta"),
  lateThresholdMinutes: smallint("late_threshold_minutes").notNull().default(15),
  rescheduleCutoffHours: smallint("reschedule_cutoff_hours").notNull().default(6),
  operatingHours: text("operating_hours").notNull().default("Senin–Sabtu · 08.00–20.00 WIB"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const rooms = pgTable(
  "rooms",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    branchId: uuid("branch_id")
      .notNull()
      .references(() => branches.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    capacity: smallint("capacity").notNull(),
    floor: text("floor").default("Lantai 1"),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    uniqueIndex("rooms_branch_name_uidx").on(t.branchId, t.name),
    check("rooms_capacity_positive_chk", sql`${t.capacity} > 0`),
  ]
);

export const programs = pgTable("programs", {
  id: uuid("id").defaultRandom().primaryKey(),
  branchId: uuid("branch_id").references(() => branches.id, { onDelete: "set null" }),
  name: text("name").notNull(),
  shortDesc: text("short_desc").notNull().default(""),
  ageMin: smallint("age_min").notNull().default(4),
  ageMax: smallint("age_max").notNull().default(15),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const levels = pgTable(
  "levels",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    programId: uuid("program_id")
      .notNull()
      .references(() => programs.id, { onDelete: "cascade" }),
    code: text("code").notNull(),
    name: text("name").notNull(),
    sortOrder: smallint("sort_order").notNull().default(1),
    competencySummary: text("competency_summary").notNull().default(""),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex("levels_program_code_uidx").on(t.programId, t.code)]
);

export const packages = pgTable(
  "packages",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    branchId: uuid("branch_id")
      .notNull()
      .references(() => branches.id, { onDelete: "cascade" }),
    programId: uuid("program_id")
      .notNull()
      .references(() => programs.id, { onDelete: "restrict" }),
    levelId: uuid("level_id").references(() => levels.id, { onDelete: "set null" }),
    name: text("name").notNull(),
    type: packageTypeEnum("type").notNull(),
    priceIdr: bigint("price_idr", { mode: "number" }).notNull(),
    registrationFeeIdr: bigint("registration_fee_idr", { mode: "number" }).notNull().default(0),
    sessionCount: smallint("session_count"),
    validDays: smallint("valid_days").notNull().default(45),
    maxCarryOverSessions: smallint("max_carry_over_sessions").notNull().default(0),
    maxExcusedReschedule: smallint("max_excused_reschedule").notNull().default(2),
    deductOnAbsentWithoutNotice: boolean("deduct_on_absent_without_notice").notNull().default(true),
    deductOnLate: boolean("deduct_on_late").notNull().default(true),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    check("packages_price_nonneg_chk", sql`${t.priceIdr} >= 0`),
    index("packages_branch_active_idx").on(t.branchId, t.isActive),
  ]
);

export const holidays = pgTable(
  "holidays",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    branchId: uuid("branch_id").references(() => branches.id, { onDelete: "cascade" }),
    date: date("date").notNull(),
    name: text("name").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("holidays_branch_date_idx").on(t.branchId, t.date)]
);

export const kioskDevices = pgTable("kiosk_devices", {
  id: uuid("id").defaultRandom().primaryKey(),
  branchId: uuid("branch_id")
    .notNull()
    .references(() => branches.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  location: text("location").notNull().default("Lobby"),
  tokenHash: text("token_hash").notNull().unique(),
  lastSeenAt: timestamp("last_seen_at", { withTimezone: true }),
  revokedAt: timestamp("revoked_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const promos = pgTable("promos", {
  id: uuid("id").defaultRandom().primaryKey(),
  branchId: uuid("branch_id").references(() => branches.id, { onDelete: "cascade" }),
  code: text("code").notNull().unique(),
  title: text("title").notNull(),
  discountAmountIdr: bigint("discount_amount_idr", { mode: "number" }).notNull(),
  quota: integer("quota").notNull().default(100),
  usedCount: integer("used_count").notNull().default(0),
  validUntil: date("valid_until").notNull(),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});
