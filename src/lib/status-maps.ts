import type {
  AppRole,
  AssignmentType,
  AttendanceMethod,
  AttendanceStatus,
  CreditNoteStatus,
  EnrollmentStatus,
  InvoiceStatus,
  LeadStatus,
  LedgerEntryType,
  NotificationStatus,
  PaymentMethod,
  ReportStatus,
  RescheduleStatus,
  SessionStatus,
  SubmissionStatus,
} from "@/types/domain";

export type BadgeTone = "neutral" | "info" | "success" | "warning" | "danger" | "accent";

export interface StatusMeta {
  label: string;
  tone: BadgeTone;
}

export const ROLE_META: Record<AppRole, StatusMeta> = {
  owner: { label: "Owner", tone: "info" },
  admin_branch: { label: "Admin Cabang", tone: "neutral" },
  tutor: { label: "Tentor", tone: "success" },
  parent: { label: "Orang Tua", tone: "accent" },
  student: { label: "Siswa", tone: "info" },
};

export const LEAD_STATUS_META: Record<LeadStatus, StatusMeta> = {
  new: { label: "Baru", tone: "info" },
  contacted: { label: "Dihubungi", tone: "neutral" },
  trial_scheduled: { label: "Terjadwal", tone: "warning" },
  trial_completed: { label: "Selesai", tone: "accent" },
  no_show: { label: "No-show", tone: "danger" },
  converted: { label: "Terdaftar", tone: "success" },
  lost: { label: "Batal", tone: "neutral" },
};

export const ENROLLMENT_STATUS_META: Record<EnrollmentStatus, StatusMeta> = {
  pending_payment: { label: "Belum Bayar", tone: "warning" },
  active: { label: "Aktif", tone: "success" },
  paused: { label: "Dijeda", tone: "neutral" },
  completed: { label: "Selesai", tone: "info" },
  expired: { label: "Kedaluwarsa", tone: "danger" },
  cancelled: { label: "Dibatalkan", tone: "danger" },
};

export const SESSION_STATUS_META: Record<SessionStatus, StatusMeta> = {
  scheduled: { label: "Terjadwal", tone: "info" },
  in_progress: { label: "Berlangsung", tone: "warning" },
  completed: { label: "Selesai", tone: "success" },
  cancelled: { label: "Dibatalkan", tone: "danger" },
  makeup: { label: "Pengganti", tone: "accent" },
};

export const ATTENDANCE_STATUS_META: Record<AttendanceStatus, StatusMeta> = {
  present: { label: "Hadir", tone: "success" },
  late: { label: "Terlambat", tone: "warning" },
  excused: { label: "Izin", tone: "info" },
  absent: { label: "Alpha", tone: "danger" },
};

export const RESCHEDULE_STATUS_META: Record<RescheduleStatus, StatusMeta> = {
  pending_approval: { label: "Menunggu", tone: "warning" },
  approved: { label: "Disetujui", tone: "success" },
  rejected: { label: "Ditolak", tone: "danger" },
  cancelled: { label: "Dibatalkan", tone: "neutral" },
  makeup_completed: { label: "Selesai", tone: "success" },
  makeup_no_show: { label: "Alpha", tone: "danger" },
};

export const INVOICE_STATUS_META: Record<InvoiceStatus, StatusMeta> = {
  draft: { label: "Draft", tone: "neutral" },
  pending: { label: "Belum Bayar", tone: "warning" },
  paid: { label: "Lunas", tone: "success" },
  partially_refunded: { label: "Refund", tone: "accent" },
  refunded: { label: "Direfund", tone: "danger" },
  expired: { label: "Kedaluwarsa", tone: "danger" },
  void: { label: "Void", tone: "neutral" },
};

export const CREDIT_NOTE_STATUS_META: Record<CreditNoteStatus, StatusMeta> = {
  pending_approval: { label: "Menunggu", tone: "warning" },
  approved: { label: "Disetujui", tone: "info" },
  applied: { label: "Diterapkan", tone: "success" },
  rejected: { label: "Ditolak", tone: "danger" },
};

export const REPORT_STATUS_META: Record<ReportStatus, StatusMeta> = {
  draft: { label: "Draft", tone: "neutral" },
  reviewed: { label: "Direview", tone: "warning" },
  published: { label: "Terbit", tone: "success" },
};

export const SUBMISSION_STATUS_META: Record<SubmissionStatus, StatusMeta> = {
  draft: { label: "Draft", tone: "neutral" },
  submitted: { label: "Terkirim", tone: "info" },
  graded: { label: "Dinilai", tone: "success" },
  returned: { label: "Revisi", tone: "warning" },
};

export const NOTIFICATION_STATUS_META: Record<NotificationStatus, StatusMeta> = {
  queued: { label: "Antrean", tone: "neutral" },
  sent: { label: "Terkirim", tone: "info" },
  delivered: { label: "Diterima", tone: "success" },
  read: { label: "Dibaca", tone: "success" },
  failed: { label: "Gagal", tone: "warning" },
  dead_letter: { label: "Tertahan", tone: "danger" },
};

export const LEDGER_TYPE_LABEL: Record<LedgerEntryType, string> = {
  topup_payment: "Top-up Pembayaran",
  session_deduction: "Potongan Sesi",
  manual_adjustment: "Penyesuaian Manual",
  reschedule_refund: "Pengembalian Izin",
  carry_over_in: "Carry-Over Masuk",
  carry_over_out: "Carry-Over Keluar",
  expired_forfeit: "Hangus Kedaluwarsa",
  cancellation_credit: "Kredit Pembatalan",
};

export const PAYMENT_METHOD_LABEL: Record<PaymentMethod, string> = {
  qris: "QRIS",
  virtual_account: "Virtual Account",
  ewallet: "E-Wallet",
  bank_transfer_manual: "Transfer Manual",
  cash: "Tunai",
};

export const ATTENDANCE_METHOD_LABEL: Record<AttendanceMethod, string> = {
  qr_kiosk: "QR Kiosk",
  pin_kiosk: "PIN Kiosk",
  tutor_manual: "Manual Tentor",
  admin_manual: "Manual Admin",
};

export const ASSIGNMENT_TYPE_LABEL: Record<AssignmentType, string> = {
  multiple_choice: "Kuis Pilihan",
  short_essay: "Cerita Singkat",
  file_upload: "Foto Tugas",
};

export const BADGE_TONE_CLASSES: Record<BadgeTone, string> = {
  neutral:
    "bg-subtle text-text-secondary border-hairline",
  info:
    "bg-status-info/10 text-status-info border-status-info/25",
  success:
    "bg-status-ok/10 text-status-ok border-status-ok/25",
  warning:
    "bg-status-warn/10 text-status-warn border-status-warn/25",
  danger:
    "bg-status-danger/10 text-status-danger border-status-danger/25",
  accent:
    "bg-accent text-accent-foreground border-primary/20",
};
