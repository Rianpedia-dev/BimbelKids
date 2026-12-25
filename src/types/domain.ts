export type AppRole = "owner" | "admin_branch" | "tutor" | "parent" | "student";

export type LeadStatus =
  | "new"
  | "contacted"
  | "trial_scheduled"
  | "trial_completed"
  | "no_show"
  | "converted"
  | "lost";

export type PackageType = "session_quota" | "recurring_term" | "annual_subscription";

export type EnrollmentStatus =
  | "pending_payment"
  | "active"
  | "paused"
  | "completed"
  | "expired"
  | "cancelled";

export type LedgerEntryType =
  | "topup_payment"
  | "session_deduction"
  | "manual_adjustment"
  | "reschedule_refund"
  | "carry_over_in"
  | "carry_over_out"
  | "expired_forfeit"
  | "cancellation_credit";

export type SessionStatus = "scheduled" | "in_progress" | "completed" | "cancelled" | "makeup";

export type AttendanceStatus = "present" | "late" | "excused" | "absent";

export type AttendanceMethod = "qr_kiosk" | "pin_kiosk" | "tutor_manual" | "admin_manual";

export type RescheduleStatus =
  | "pending_approval"
  | "approved"
  | "rejected"
  | "cancelled"
  | "makeup_completed"
  | "makeup_no_show";

export type AssignmentType = "multiple_choice" | "short_essay" | "file_upload";

export type SubmissionStatus = "draft" | "submitted" | "graded" | "returned";

export type InvoiceStatus =
  | "draft"
  | "pending"
  | "paid"
  | "partially_refunded"
  | "refunded"
  | "expired"
  | "void";

export type PaymentMethod =
  | "qris"
  | "virtual_account"
  | "ewallet"
  | "bank_transfer_manual"
  | "cash";

export type PaymentStatus = "pending" | "settled" | "failed" | "expired" | "reversed";

export type CreditNoteType =
  | "refund_full"
  | "refund_partial"
  | "prorata_credit"
  | "goodwill_credit";

export type CreditNoteStatus = "pending_approval" | "approved" | "applied" | "rejected";

export type ReportStatus = "draft" | "reviewed" | "published";

export type NotificationChannel = "whatsapp" | "email" | "in_app";

export type NotificationStatus =
  | "queued"
  | "sent"
  | "delivered"
  | "read"
  | "failed"
  | "dead_letter";

export type ConsentType =
  | "data_processing"
  | "whatsapp_notification"
  | "photo_publication";

export interface Branch {
  id: string;
  code: string;
  slug: string;
  name: string;
  city: string;
  address: string;
  phoneWa: string;
  timezone: "Asia/Jakarta" | "Asia/Makassar" | "Asia/Jayapura";
  lateThresholdMinutes: number;
  rescheduleCutoffHours: number;
  operatingHours: string;
  isActive: boolean;
}

export interface Room {
  id: string;
  branchId: string;
  name: string;
  capacity: number;
  floor: string;
  isActive: boolean;
}

export interface Program {
  id: string;
  name: string;
  shortDesc: string;
  ageMin: number;
  ageMax: number;
  color: string;
  isActive: boolean;
}

export interface Level {
  id: string;
  programId: string;
  code: string;
  name: string;
  sortOrder: number;
  competencySummary: string;
}

export interface StudyPackage {
  id: string;
  branchId: string;
  programId: string;
  levelId: string | null;
  name: string;
  type: PackageType;
  priceIdr: number;
  registrationFeeIdr: number;
  sessionCount: number | null;
  validDays: number;
  maxCarryOverSessions: number;
  maxExcusedReschedule: number;
  deductOnAbsentWithoutNotice: boolean;
  deductOnLate: boolean;
  isActive: boolean;
}

export interface Holiday {
  id: string;
  branchId: string | null;
  date: string;
  name: string;
}

export interface StaffMember {
  id: string;
  name: string;
  nickname: string;
  email: string;
  role: AppRole;
  branchIds: string[];
  specialty?: string;
  status: "active" | "invited";
  twoFactorEnabled: boolean;
  joinedAt: string;
}

export interface KioskDevice {
  id: string;
  branchId: string;
  name: string;
  location: string;
  lastSeenAt: string;
  status: "online" | "offline" | "revoked";
}

export interface Lead {
  id: string;
  branchId: string;
  parentName: string;
  parentWa: string;
  parentEmail?: string;
  childName: string;
  childAgeYears: number;
  schoolGrade: string;
  programId: string;
  source: string;
  status: LeadStatus;
  lostReason?: string;
  assignedAdminName: string;
  trialScheduledAt?: string;
  trialTutorName?: string;
  trialRoomName?: string;
  notes: string;
  createdAt: string;
  observation?: {
    focusScore: number;
    literacyScore: number;
    numeracyScore: number;
    confidenceScore: number;
    recommendedLevelName: string;
    notes: string;
  };
}

export interface ParentProfile {
  id: string;
  fullName: string;
  email: string;
  phoneWa: string;
  address: string;
  emergencyContactName: string;
  emergencyContactWa: string;
}

export interface StudentConsent {
  type: ConsentType;
  granted: boolean;
  policyVersion: string;
  updatedAt: string;
}

export interface Student {
  id: string;
  branchId: string;
  studentCode: string;
  fullName: string;
  nickname: string;
  birthDate: string;
  ageYears: number;
  gender: "L" | "P";
  schoolName: string;
  schoolGrade: string;
  programId: string;
  levelId: string;
  levelName: string;
  allergyNotes: string;
  parentId: string;
  parentRelationship: "Ibu" | "Ayah" | "Wali";
  qrVersion: number;
  qrPayload: string;
  hasPin: boolean;
  kioskDemoPin: string;
  isActive: boolean;
  consents: StudentConsent[];
  churnRisk?: {
    level: "high" | "medium" | "low";
    reasons: string[];
    attendance30dPct: number;
    consecutiveAbsences: number;
  };
}

export interface Enrollment {
  id: string;
  branchId: string;
  studentId: string;
  packageId: string;
  packageName: string;
  levelName: string;
  status: EnrollmentStatus;
  validFrom: string;
  validUntil: string;
  totalSessions: number;
  remainingSessions: number;
  usedExcusedReschedules: number;
  maxExcusedReschedules: number;
}

export interface QuotaLedgerEntry {
  id: string;
  enrollmentId: string;
  studentId: string;
  branchId: string;
  entryType: LedgerEntryType;
  deltaSessions: number;
  balanceAfter: number;
  refLabel: string;
  idempotencyKey: string;
  reason: string;
  actorName: string;
  createdAt: string;
}

export interface ClassGroup {
  id: string;
  branchId: string;
  programId: string;
  levelId: string;
  levelName: string;
  roomId: string;
  roomName: string;
  primaryTutorId: string;
  primaryTutorName: string;
  backupTutorName?: string;
  name: string;
  scheduleSummary: string;
  maxStudents: number;
  studentIds: string[];
}

export interface ClassSession {
  id: string;
  branchId: string;
  classGroupId: string;
  classGroupName: string;
  roomId: string;
  roomName: string;
  tutorId: string;
  tutorName: string;
  originalTutorName?: string;
  startsAt: string;
  endsAt: string;
  dateStr: string;
  timeRange: string;
  topicSummary: string;
  status: SessionStatus;
  isMakeup?: boolean;
  studentIds: string[];
}

export interface AttendanceRecord {
  id: string;
  classSessionId: string;
  branchId: string;
  studentId: string;
  status: AttendanceStatus;
  method: AttendanceMethod;
  checkInAt?: string;
  checkOutAt?: string;
  pickedUpBy?: string;
  quotaDeducted: boolean;
  recordedByName: string;
  notes?: string;
}

export interface RescheduleRequest {
  id: string;
  branchId: string;
  studentId: string;
  sourceSessionId: string;
  sourceSessionLabel: string;
  requestedByName: string;
  reason: string;
  status: RescheduleStatus;
  makeupSessionLabel?: string;
  reviewNotes?: string;
  createdAt: string;
}

export interface MaterialItem {
  id: string;
  branchId: string;
  programId: string;
  levelName: string;
  sessionOrder: number;
  title: string;
  description: string;
  format: "PDF" | "Gambar" | "Video Link";
  sizeLabel: string;
  url: string;
  uploadedByName: string;
  createdAt: string;
}

export interface AssignmentQuestion {
  id: string;
  prompt: string;
  options?: string[];
  correctOptionIndex?: number;
}

export interface Assignment {
  id: string;
  branchId: string;
  classGroupId: string;
  classGroupName: string;
  title: string;
  instructions: string;
  type: AssignmentType;
  maxScore: number;
  dueAt: string;
  createdByName: string;
  questions?: AssignmentQuestion[];
}

export interface Submission {
  id: string;
  assignmentId: string;
  studentId: string;
  status: SubmissionStatus;
  answerText?: string;
  attachmentName?: string;
  score?: number;
  feedback?: string;
  submittedAt?: string;
  gradedAt?: string;
}

export interface SessionEvaluation {
  id: string;
  classSessionId: string;
  studentId: string;
  tutorName: string;
  accuracyScore: number;
  independenceScore: number;
  focusScore: number;
  behaviorTags: string[];
  strengthNote: string;
  improvementNote: string;
  createdAt: string;
}

export interface StudentBadge {
  id: string;
  studentId: string;
  badgeCode: string;
  title: string;
  description: string;
  color: "amber" | "teal" | "emerald" | "sky" | "rose";
  awardedReason: string;
  awardedAt: string;
}

export interface InvoiceItem {
  id: string;
  description: string;
  quantity: number;
  unitPriceIdr: number;
  amountIdr: number;
}

export interface Invoice {
  id: string;
  branchId: string;
  parentId: string;
  studentId: string;
  enrollmentId: string;
  invoiceNumber: string;
  status: InvoiceStatus;
  items: InvoiceItem[];
  subtotalIdr: number;
  discountIdr: number;
  totalIdr: number;
  paidIdr: number;
  creditAppliedIdr: number;
  dueAt: string;
  issuedAt: string;
  paidAt?: string;
  provider?: string;
  paymentMethodLabel?: string;
}

export interface PaymentRecord {
  id: string;
  invoiceId: string;
  invoiceNumber: string;
  branchId: string;
  method: PaymentMethod;
  status: PaymentStatus;
  amountIdr: number;
  provider: string;
  providerRef: string;
  paidAt: string;
  verifiedByName: string;
}

export interface CreditNote {
  id: string;
  branchId: string;
  invoiceId: string;
  invoiceNumber: string;
  parentId: string;
  studentId: string;
  creditNoteNumber: string;
  type: CreditNoteType;
  amountIdr: number;
  reason: string;
  status: CreditNoteStatus;
  requestedByName: string;
  approvedByName?: string;
  createdAt: string;
}

export interface MonthlyReport {
  id: string;
  branchId: string;
  studentId: string;
  periodMonth: string;
  periodLabel: string;
  status: ReportStatus;
  attendancePresent: number;
  attendanceTotal: number;
  assignmentsCompleted: number;
  assignmentsTotal: number;
  avgAccuracy: number;
  avgIndependence: number;
  avgFocus: number;
  tutorNarrative: string;
  publishedAt?: string;
}

export interface NotificationLog {
  id: string;
  branchId: string;
  recipientName: string;
  recipientTarget: string;
  channel: NotificationChannel;
  templateCode: string;
  summary: string;
  status: NotificationStatus;
  retryCount: number;
  lastError?: string;
  sentAt: string;
}

export interface DlqJob {
  id: string;
  queueName: string;
  jobKey: string;
  summary: string;
  errorMessage: string;
  attempts: number;
  failedAt: string;
  resolvedAt?: string;
}

export interface AuditLog {
  id: string;
  branchId: string;
  actorName: string;
  actorRole: AppRole;
  action: string;
  entityType: string;
  entityLabel: string;
  reason: string;
  beforeJson?: Record<string, unknown>;
  afterJson?: Record<string, unknown>;
  createdAt: string;
}

export interface PromoCode {
  id: string;
  code: string;
  title: string;
  discountLabel: string;
  discountAmountIdr: number;
  usedCount: number;
  quota: number;
  validUntil: string;
  isActive: boolean;
}
