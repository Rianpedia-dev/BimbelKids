import { pgEnum } from "drizzle-orm/pg-core";

export const appRoleEnum = pgEnum("app_role", [
  "owner",
  "admin_branch",
  "tutor",
  "parent",
  "student",
]);

export const leadStatusEnum = pgEnum("lead_status", [
  "new",
  "contacted",
  "trial_scheduled",
  "trial_completed",
  "no_show",
  "converted",
  "lost",
]);

export const packageTypeEnum = pgEnum("package_type", [
  "session_quota",
  "recurring_term",
  "annual_subscription",
]);

export const enrollmentStatusEnum = pgEnum("enrollment_status", [
  "pending_payment",
  "active",
  "paused",
  "completed",
  "expired",
  "cancelled",
]);

export const ledgerEntryTypeEnum = pgEnum("ledger_entry_type", [
  "topup_payment",
  "session_deduction",
  "manual_adjustment",
  "reschedule_refund",
  "carry_over_in",
  "carry_over_out",
  "expired_forfeit",
  "cancellation_credit",
]);

export const sessionStatusEnum = pgEnum("session_status", [
  "scheduled",
  "in_progress",
  "completed",
  "cancelled",
  "makeup",
]);

export const attendanceStatusEnum = pgEnum("attendance_status", [
  "present",
  "late",
  "excused",
  "absent",
]);

export const attendanceMethodEnum = pgEnum("attendance_method", [
  "qr_kiosk",
  "pin_kiosk",
  "tutor_manual",
  "admin_manual",
]);

export const rescheduleStatusEnum = pgEnum("reschedule_status", [
  "pending_approval",
  "approved",
  "rejected",
  "cancelled",
  "makeup_completed",
  "makeup_no_show",
]);

export const assignmentTypeEnum = pgEnum("assignment_type", [
  "multiple_choice",
  "short_essay",
  "file_upload",
]);

export const submissionStatusEnum = pgEnum("submission_status", [
  "draft",
  "submitted",
  "graded",
  "returned",
]);

export const invoiceStatusEnum = pgEnum("invoice_status", [
  "draft",
  "pending",
  "paid",
  "partially_refunded",
  "refunded",
  "expired",
  "void",
]);

export const paymentMethodEnum = pgEnum("payment_method", [
  "qris",
  "virtual_account",
  "ewallet",
  "bank_transfer_manual",
  "cash",
]);

export const paymentStatusEnum = pgEnum("payment_status", [
  "pending",
  "settled",
  "failed",
  "expired",
  "reversed",
]);

export const creditNoteTypeEnum = pgEnum("credit_note_type", [
  "refund_full",
  "refund_partial",
  "prorata_credit",
  "goodwill_credit",
]);

export const creditNoteStatusEnum = pgEnum("credit_note_status", [
  "pending_approval",
  "approved",
  "applied",
  "rejected",
]);

export const reportStatusEnum = pgEnum("report_status", [
  "draft",
  "reviewed",
  "published",
]);

export const notificationChannelEnum = pgEnum("notification_channel", [
  "whatsapp",
  "email",
  "in_app",
]);

export const notificationStatusEnum = pgEnum("notification_status", [
  "queued",
  "sent",
  "delivered",
  "read",
  "failed",
  "dead_letter",
]);

export const consentTypeEnum = pgEnum("consent_type", [
  "data_processing",
  "whatsapp_notification",
  "photo_publication",
]);
