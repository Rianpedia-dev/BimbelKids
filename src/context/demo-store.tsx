"use client";

import React, { createContext, useContext, useMemo, useState, useCallback } from "react";
import type {
  AppRole,
  Assignment,
  AttendanceMethod,
  AttendanceRecord,
  AttendanceStatus,
  AuditLog,
  Branch,
  ClassGroup,
  ClassSession,
  ConsentType,
  CreditNote,
  CreditNoteStatus,
  CreditNoteType,
  DlqJob,
  Enrollment,
  Holiday,
  Invoice,
  KioskDevice,
  Lead,
  LeadStatus,
  Level,
  MaterialItem,
  MonthlyReport,
  NotificationLog,
  ParentProfile,
  PaymentMethod,
  PaymentRecord,
  Program,
  PromoCode,
  QuotaLedgerEntry,
  ReportStatus,
  RescheduleRequest,
  RescheduleStatus,
  Room,
  SessionEvaluation,
  StaffMember,
  Student,
  StudentBadge,
  StudyPackage,
  Submission,
} from "@/types/domain";
import {
  INITIAL_ASSIGNMENTS,
  INITIAL_ATTENDANCES,
  INITIAL_AUDIT_LOGS,
  INITIAL_BADGES,
  INITIAL_BRANCHES,
  INITIAL_CREDIT_NOTES,
  INITIAL_DLQ,
  INITIAL_ENROLLMENTS,
  INITIAL_EVALUATIONS,
  INITIAL_GROUPS,
  INITIAL_HOLIDAYS,
  INITIAL_INVOICES,
  INITIAL_KIOSKS,
  INITIAL_LEADS,
  INITIAL_LEDGER,
  INITIAL_LEVELS,
  INITIAL_MATERIALS,
  INITIAL_NOTIFICATIONS,
  INITIAL_PACKAGES,
  INITIAL_PARENTS,
  INITIAL_PAYMENTS,
  INITIAL_PROGRAMS,
  INITIAL_PROMOS,
  INITIAL_REPORTS,
  INITIAL_RESCHEDULES,
  INITIAL_ROOMS,
  INITIAL_SESSIONS,
  INITIAL_STAFF,
  INITIAL_STUDENTS,
  INITIAL_SUBMISSIONS,
} from "@/data/mock-db";

export interface KioskCheckResult {
  outcome: "check_in" | "check_out" | "cooldown" | "not_found";
  message: string;
  studentNickname?: string;
  studentCode?: string;
  timeLabel?: string;
  isLate?: boolean;
  lowQuotaFlag?: boolean;
}

interface DemoContextValue {
  // Active demo session
  role: AppRole;
  setRole: (role: AppRole) => void;
  activeBranchId: string;
  setActiveBranchId: (id: string) => void;
  activeBranch: Branch;
  activeParentId: string;
  activeChildId: string;
  setActiveChildId: (id: string) => void;
  activeTutorId: string;
  activeStudentId: string;

  // Data collections
  branches: Branch[];
  rooms: Room[];
  programs: Program[];
  levels: Level[];
  packages: StudyPackage[];
  holidays: Holiday[];
  staff: StaffMember[];
  kiosks: KioskDevice[];
  parents: ParentProfile[];
  students: Student[];
  enrollments: Enrollment[];
  ledger: QuotaLedgerEntry[];
  leads: Lead[];
  groups: ClassGroup[];
  sessions: ClassSession[];
  attendances: AttendanceRecord[];
  reschedules: RescheduleRequest[];
  materials: MaterialItem[];
  assignments: Assignment[];
  submissions: Submission[];
  evaluations: SessionEvaluation[];
  badges: StudentBadge[];
  invoices: Invoice[];
  payments: PaymentRecord[];
  creditNotes: CreditNote[];
  reports: MonthlyReport[];
  notifications: NotificationLog[];
  dlq: DlqJob[];
  auditLogs: AuditLog[];
  promos: PromoCode[];

  // Actions mirroring Plan_backend.md contracts
  addPublicLead: (input: Omit<Lead, "id" | "status" | "assignedAdminName" | "createdAt">) => Lead;
  updateLeadStatus: (leadId: string, status: LeadStatus, lostReason?: string) => void;
  scheduleTrial: (leadId: string, startsAt: string, tutorName: string, roomName: string) => void;
  saveTrialObservation: (leadId: string, obs: NonNullable<Lead["observation"]>) => void;
  convertLeadToStudent: (leadId: string, packageId: string) => { student: Student; invoice: Invoice } | null;

  rotateStudentQr: (studentId: string, reason: string) => void;
  resetStudentPin: (studentId: string, pin: string, reason: string) => void;
  updateConsent: (studentId: string, type: ConsentType, granted: boolean) => void;
  adjustQuota: (enrollmentId: string, delta: number, reason: string) => void;

  recordAttendance: (
    sessionId: string,
    studentId: string,
    status: AttendanceStatus,
    method?: AttendanceMethod,
    notes?: string
  ) => void;
  correctAttendance: (
    sessionId: string,
    studentId: string,
    newStatus: AttendanceStatus,
    reason: string
  ) => void;
  processKioskCheck: (input: {
    branchSlug: string;
    codeOrQr?: string;
    pin?: string;
    pickedUpBy?: string;
  }) => KioskCheckResult;

  assignSubstituteTutor: (sessionId: string, newTutorId: string, reason: string) => void;
  cancelSession: (sessionId: string, reason: string) => void;
  saveSessionTopic: (sessionId: string, topic: string) => void;

  submitReschedule: (studentId: string, sourceSessionId: string, reason: string) => void;
  reviewReschedule: (
    id: string,
    status: Extract<RescheduleStatus, "approved" | "rejected">,
    reviewNotes: string,
    makeupSessionLabel?: string
  ) => void;

  addMaterial: (item: Omit<MaterialItem, "id" | "createdAt" | "uploadedByName">) => void;
  submitAssignment: (assignmentId: string, studentId: string, payload: { answerText?: string; attachmentName?: string; score?: number }) => void;
  gradeSubmission: (submissionId: string, score: number, feedback: string) => void;
  saveEvaluation: (evalData: Omit<SessionEvaluation, "id" | "createdAt" | "tutorName">) => void;
  awardBadge: (badge: Omit<StudentBadge, "id" | "awardedAt">) => void;

  recordManualPayment: (invoiceId: string, method: PaymentMethod, amountIdr: number, ref: string) => void;
  payInvoiceDemo: (invoiceId: string, methodLabel: string) => void;
  voidInvoice: (invoiceId: string, reason: string) => void;
  requestCreditNote: (invoiceId: string, type: CreditNoteType, amountIdr: number, reason: string) => void;
  reviewCreditNote: (creditNoteId: string, decision: Extract<CreditNoteStatus, "approved" | "rejected">, reason: string) => void;

  updateReportStatus: (reportId: string, status: ReportStatus, narrative?: string) => void;
  retryDlqJob: (dlqId: string) => void;
  revokeKiosk: (kioskId: string, reason: string) => void;
  addHoliday: (date: string, name: string, branchId: string | null) => void;
  togglePromo: (promoId: string) => void;
}

const DemoContext = createContext<DemoContextValue | null>(null);

const uid = (prefix: string) => `${prefix}-${Math.random().toString(36).slice(2, 8)}`;

export function DemoStoreProvider({ children }: { children: React.ReactNode }) {
  const [role, setRole] = useState<AppRole>("owner");
  const [activeBranchId, setActiveBranchId] = useState<string>("br-kemang");
  const [activeChildId, setActiveChildId] = useState<string>("std-aisyah");

  const activeParentId = "par-1";
  const activeTutorId = "usr-tutor-1";
  const activeStudentId = "std-aisyah";

  const [branches] = useState<Branch[]>(INITIAL_BRANCHES);
  const [rooms] = useState<Room[]>(INITIAL_ROOMS);
  const [programs] = useState<Program[]>(INITIAL_PROGRAMS);
  const [levels] = useState<Level[]>(INITIAL_LEVELS);
  const [packages] = useState<StudyPackage[]>(INITIAL_PACKAGES);
  const [holidays, setHolidays] = useState<Holiday[]>(INITIAL_HOLIDAYS);
  const [staff] = useState<StaffMember[]>(INITIAL_STAFF);
  const [kiosks, setKiosks] = useState<KioskDevice[]>(INITIAL_KIOSKS);
  const [parents] = useState<ParentProfile[]>(INITIAL_PARENTS);
  const [students, setStudents] = useState<Student[]>(INITIAL_STUDENTS);
  const [enrollments, setEnrollments] = useState<Enrollment[]>(INITIAL_ENROLLMENTS);
  const [ledger, setLedger] = useState<QuotaLedgerEntry[]>(INITIAL_LEDGER);
  const [leads, setLeads] = useState<Lead[]>(INITIAL_LEADS);
  const [groups] = useState<ClassGroup[]>(INITIAL_GROUPS);
  const [sessions, setSessions] = useState<ClassSession[]>(INITIAL_SESSIONS);
  const [attendances, setAttendances] = useState<AttendanceRecord[]>(INITIAL_ATTENDANCES);
  const [reschedules, setReschedules] = useState<RescheduleRequest[]>(INITIAL_RESCHEDULES);
  const [materials, setMaterials] = useState<MaterialItem[]>(INITIAL_MATERIALS);
  const [assignments] = useState<Assignment[]>(INITIAL_ASSIGNMENTS);
  const [submissions, setSubmissions] = useState<Submission[]>(INITIAL_SUBMISSIONS);
  const [evaluations, setEvaluations] = useState<SessionEvaluation[]>(INITIAL_EVALUATIONS);
  const [badges, setBadges] = useState<StudentBadge[]>(INITIAL_BADGES);
  const [invoices, setInvoices] = useState<Invoice[]>(INITIAL_INVOICES);
  const [payments, setPayments] = useState<PaymentRecord[]>(INITIAL_PAYMENTS);
  const [creditNotes, setCreditNotes] = useState<CreditNote[]>(INITIAL_CREDIT_NOTES);
  const [reports, setReports] = useState<MonthlyReport[]>(INITIAL_REPORTS);
  const [notifications, setNotifications] = useState<NotificationLog[]>(INITIAL_NOTIFICATIONS);
  const [dlq, setDlq] = useState<DlqJob[]>(INITIAL_DLQ);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>(INITIAL_AUDIT_LOGS);
  const [promos, setPromos] = useState<PromoCode[]>(INITIAL_PROMOS);

  const activeBranch = useMemo(
    () => branches.find((b) => b.id === activeBranchId) ?? branches[0],
    [branches, activeBranchId]
  );

  const currentActorName = useMemo(() => {
    switch (role) {
      case "owner":
        return "Budi Santoso";
      case "admin_branch":
        return "Siti Rahma";
      case "tutor":
        return "Kak Rina";
      case "parent":
        return "Ibu Maya Putri";
      case "student":
        return "Aisyah";
    }
  }, [role]);

  const pushAudit = useCallback(
    (
      action: string,
      entityType: string,
      entityLabel: string,
      reason: string,
      beforeJson?: Record<string, unknown>,
      afterJson?: Record<string, unknown>
    ) => {
      setAuditLogs((prev) => [
        {
          id: uid("aud"),
          branchId: activeBranchId,
          actorName: currentActorName,
          actorRole: role,
          action,
          entityType,
          entityLabel,
          reason,
          beforeJson,
          afterJson,
          createdAt: new Date().toISOString(),
        },
        ...prev,
      ]);
    },
    [activeBranchId, currentActorName, role]
  );

  const addPublicLead = useCallback<DemoContextValue["addPublicLead"]>((input) => {
    const newLead: Lead = {
      ...input,
      id: uid("lead"),
      status: "new",
      assignedAdminName: input.branchId === "br-dago" ? "Dewi Lestari" : "Siti Rahma",
      createdAt: new Date().toISOString(),
    };
    setLeads((prev) => [newLead, ...prev]);
    return newLead;
  }, []);

  const updateLeadStatus = useCallback<DemoContextValue["updateLeadStatus"]>(
    (leadId, status, lostReason) => {
      setLeads((prev) =>
        prev.map((l) => (l.id === leadId ? { ...l, status, lostReason: lostReason ?? l.lostReason } : l))
      );
      pushAudit("lead.status_update", "lead", leadId, lostReason ?? `Ubah status ke ${status}`);
    },
    [pushAudit]
  );

  const scheduleTrial = useCallback<DemoContextValue["scheduleTrial"]>(
    (leadId, startsAt, tutorName, roomName) => {
      setLeads((prev) =>
        prev.map((l) =>
          l.id === leadId
            ? { ...l, status: "trial_scheduled", trialScheduledAt: startsAt, trialTutorName: tutorName, trialRoomName: roomName }
            : l
        )
      );
    },
    []
  );

  const saveTrialObservation = useCallback<DemoContextValue["saveTrialObservation"]>((leadId, observation) => {
    setLeads((prev) =>
      prev.map((l) => (l.id === leadId ? { ...l, status: "trial_completed", observation } : l))
    );
  }, []);

  const convertLeadToStudent = useCallback<DemoContextValue["convertLeadToStudent"]>(
    (leadId, packageId) => {
      const lead = leads.find((l) => l.id === leadId);
      const pkg = packages.find((p) => p.id === packageId) ?? packages[0];
      if (!lead || !pkg) return null;

      const studentId = uid("std");
      const enrollmentId = uid("enr");
      const invoiceId = uid("inv");
      const studentCode = `STD-JKT01-${String(students.length + 10).padStart(4, "0")}`;
      const newStudent: Student = {
        id: studentId,
        branchId: lead.branchId,
        studentCode,
        fullName: lead.childName,
        nickname: lead.childName.split(" ")[0] ?? lead.childName,
        birthDate: "2020-01-01",
        ageYears: lead.childAgeYears,
        gender: "L",
        schoolName: "Belum diisi",
        schoolGrade: lead.schoolGrade,
        programId: lead.programId,
        levelId: pkg.levelId ?? "lv-cal-1",
        levelName: lead.observation?.recommendedLevelName ?? "Level Dasar",
        allergyNotes: "",
        parentId: "par-1",
        parentRelationship: "Wali",
        qrVersion: 1,
        qrPayload: `BK:${studentCode}:V1:NEW`,
        hasPin: false,
        kioskDemoPin: "112233",
        isActive: true,
        consents: [
          { type: "data_processing", granted: true, policyVersion: "v2.0", updatedAt: new Date().toISOString().slice(0, 10) },
          { type: "whatsapp_notification", granted: true, policyVersion: "v2.0", updatedAt: new Date().toISOString().slice(0, 10) },
          { type: "photo_publication", granted: false, policyVersion: "v2.0", updatedAt: new Date().toISOString().slice(0, 10) },
        ],
      };

      const newEnrollment: Enrollment = {
        id: enrollmentId,
        branchId: lead.branchId,
        studentId,
        packageId: pkg.id,
        packageName: pkg.name,
        levelName: newStudent.levelName,
        status: "pending_payment",
        validFrom: new Date().toISOString().slice(0, 10),
        validUntil: "2027-02-15",
        totalSessions: pkg.sessionCount ?? 8,
        remainingSessions: 0,
        usedExcusedReschedules: 0,
        maxExcusedReschedules: pkg.maxExcusedReschedule,
      };

      const total = pkg.priceIdr + pkg.registrationFeeIdr;
      const newInvoice: Invoice = {
        id: invoiceId,
        branchId: lead.branchId,
        parentId: "par-1",
        studentId,
        enrollmentId,
        invoiceNumber: `INV/JKT01/202612/${String(invoices.length + 20).padStart(4, "0")}`,
        status: "draft",
        items: [
          { id: uid("ii"), description: pkg.name, quantity: 1, unitPriceIdr: pkg.priceIdr, amountIdr: pkg.priceIdr },
          ...(pkg.registrationFeeIdr > 0
            ? [{ id: uid("ii"), description: "Biaya Pendaftaran & Modul", quantity: 1, unitPriceIdr: pkg.registrationFeeIdr, amountIdr: pkg.registrationFeeIdr }]
            : []),
        ],
        subtotalIdr: total,
        discountIdr: 0,
        totalIdr: total,
        paidIdr: 0,
        creditAppliedIdr: 0,
        dueAt: "2027-01-03T16:59:00Z",
        issuedAt: new Date().toISOString(),
      };

      setStudents((prev) => [newStudent, ...prev]);
      setEnrollments((prev) => [newEnrollment, ...prev]);
      setInvoices((prev) => [newInvoice, ...prev]);
      setLeads((prev) => prev.map((l) => (l.id === leadId ? { ...l, status: "converted" } : l)));
      pushAudit("lead.convert", "student", `${newStudent.fullName} (${studentCode})`, `Konversi dari lead ${lead.parentName}`);

      return { student: newStudent, invoice: newInvoice };
    },
    [leads, packages, students.length, invoices.length, pushAudit]
  );

  const rotateStudentQr = useCallback<DemoContextValue["rotateStudentQr"]>(
    (studentId, reason) => {
      setStudents((prev) =>
        prev.map((s) => {
          if (s.id !== studentId) return s;
          const nextVer = s.qrVersion + 1;
          pushAudit(
            "student.rotate_qr",
            "student",
            `${s.fullName} (${s.studentCode})`,
            reason,
            { qrVersion: s.qrVersion },
            { qrVersion: nextVer }
          );
          return {
            ...s,
            qrVersion: nextVer,
            qrPayload: `BK:${s.studentCode}:V${nextVer}:${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
          };
        })
      );
    },
    [pushAudit]
  );

  const resetStudentPin = useCallback<DemoContextValue["resetStudentPin"]>(
    (studentId, pin, reason) => {
      const target = students.find((s) => s.id === studentId);
      setStudents((prev) =>
        prev.map((s) => (s.id === studentId ? { ...s, hasPin: true, kioskDemoPin: pin } : s))
      );
      if (target) {
        pushAudit("student.reset_pin", "student", `${target.fullName} (${target.studentCode})`, reason);
      }
    },
    [students, pushAudit]
  );

  const updateConsent = useCallback<DemoContextValue["updateConsent"]>(
    (studentId, type, granted) => {
      setStudents((prev) =>
        prev.map((s) =>
          s.id === studentId
            ? {
                ...s,
                consents: s.consents.map((c) =>
                  c.type === type ? { ...c, granted, updatedAt: new Date().toISOString().slice(0, 10) } : c
                ),
              }
            : s
        )
      );
      pushAudit("student.consent_update", "student_consent", `${studentId}:${type}`, granted ? "Persetujuan diberikan" : "Persetujuan dicabut");
    },
    [pushAudit]
  );

  const adjustQuota = useCallback<DemoContextValue["adjustQuota"]>(
    (enrollmentId, delta, reason) => {
      const enr = enrollments.find((e) => e.id === enrollmentId);
      if (!enr) return;
      const balanceAfter = enr.remainingSessions + delta;
      setEnrollments((prev) =>
        prev.map((e) => (e.id === enrollmentId ? { ...e, remainingSessions: balanceAfter } : e))
      );
      setLedger((prev) => [
        {
          id: uid("ldg"),
          enrollmentId,
          studentId: enr.studentId,
          branchId: enr.branchId,
          entryType: "manual_adjustment",
          deltaSessions: delta,
          balanceAfter,
          refLabel: "ADJ-MANUAL",
          idempotencyKey: `adj:${enrollmentId}:${Date.now()}`,
          reason,
          actorName: currentActorName,
          createdAt: new Date().toISOString(),
        },
        ...prev,
      ]);
      pushAudit(
        "quota.adjust",
        "enrollment",
        enr.packageName,
        reason,
        { remainingSessions: enr.remainingSessions },
        { remainingSessions: balanceAfter }
      );
    },
    [enrollments, currentActorName, pushAudit]
  );

  const recordAttendance = useCallback<DemoContextValue["recordAttendance"]>(
    (sessionId, studentId, status, method = "tutor_manual", notes) => {
      setAttendances((prev) => {
        const exists = prev.find((a) => a.classSessionId === sessionId && a.studentId === studentId);
        if (exists) {
          return prev.map((a) =>
            a.id === exists.id ? { ...a, status, method, notes: notes ?? a.notes } : a
          );
        }
        return [
          {
            id: uid("att"),
            classSessionId: sessionId,
            branchId: activeBranchId,
            studentId,
            status,
            method,
            checkInAt: status === "present" || status === "late" ? new Date().toISOString() : undefined,
            quotaDeducted: status !== "excused",
            recordedByName: currentActorName,
            notes,
          },
          ...prev,
        ];
      });
    },
    [activeBranchId, currentActorName]
  );

  const correctAttendance = useCallback<DemoContextValue["correctAttendance"]>(
    (sessionId, studentId, newStatus, reason) => {
      const existing = attendances.find((a) => a.classSessionId === sessionId && a.studentId === studentId);
      const oldStatus = existing?.status ?? "absent";
      const student = students.find((s) => s.id === studentId);
      const enr = enrollments.find((e) => e.studentId === studentId && e.status === "active");

      const oldDeducts = oldStatus !== "excused";
      const newDeducts = newStatus !== "excused";

      setAttendances((prev) =>
        prev.map((a) =>
          a.classSessionId === sessionId && a.studentId === studentId
            ? { ...a, status: newStatus, quotaDeducted: newDeducts, notes: reason }
            : a
        )
      );

      if (enr && oldDeducts !== newDeducts) {
        const delta = newDeducts ? -1 : 1;
        adjustQuota(enr.id, delta, `Koreksi absen (${oldStatus} → ${newStatus}): ${reason}`);
      }
      pushAudit(
        "attendance.correct",
        "attendance",
        student?.fullName ?? studentId,
        reason,
        { status: oldStatus, quotaDeducted: oldDeducts },
        { status: newStatus, quotaDeducted: newDeducts }
      );
    },
    [attendances, students, enrollments, adjustQuota, pushAudit]
  );

  const processKioskCheck = useCallback<DemoContextValue["processKioskCheck"]>(
    ({ branchSlug, codeOrQr, pin, pickedUpBy }) => {
      const branch = branches.find((b) => b.slug === branchSlug) ?? branches[0];
      const student = students.find((s) => {
        if (s.branchId !== branch.id) return false;
        if (codeOrQr) {
          const q = codeOrQr.trim().toUpperCase();
          return s.qrPayload.toUpperCase() === q || s.studentCode.toUpperCase() === q;
        }
        if (pin) return s.kioskDemoPin === pin.trim();
        return false;
      });

      if (!student) {
        return {
          outcome: "not_found",
          message: "Data QR atau PIN tidak ditemukan untuk cabang ini. Silakan coba lagi atau hubungi admin.",
        };
      }

      const now = new Date();
      const timeLabel = new Intl.DateTimeFormat("id-ID", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
        timeZone: branch.timezone,
      })
        .format(now)
        .replace(".", ":") + " WIB";

      const enr = enrollments.find((e) => e.studentId === student.id && e.status === "active");
      const lowQuotaFlag = (enr?.remainingSessions ?? 0) <= 1;
      const session =
        sessions.find((ses) => ses.branchId === branch.id && ses.studentIds.includes(student.id)) ??
        sessions.find((ses) => ses.branchId === branch.id);
      const existingAtt = session
        ? attendances.find((a) => a.classSessionId === session.id && a.studentId === student.id)
        : undefined;

      // Cooldown check (2 menit simulasi)
      if (existingAtt?.checkInAt && !existingAtt.checkOutAt) {
        const diffMs = now.getTime() - new Date(existingAtt.checkInAt).getTime();
        if (diffMs < 2 * 60 * 1000) {
          return {
            outcome: "cooldown",
            studentNickname: student.nickname,
            studentCode: student.studentCode,
            timeLabel,
            message: `Halo ${student.nickname}, kamu baru saja check-in! Tunggu sebentar jika ingin check-out.`,
          };
        }
        // Check-out
        setAttendances((prev) =>
          prev.map((a) =>
            a.id === existingAtt.id
              ? { ...a, checkOutAt: now.toISOString(), pickedUpBy: pickedUpBy ?? "Orang Tua / Wali" }
              : a
          )
        );
        setNotifications((prev) => [
          {
            id: uid("ntf"),
            branchId: branch.id,
            recipientName: "Orang Tua / Wali",
            recipientTarget: "+62812••••890",
            channel: "whatsapp",
            templateCode: "attendance_checkout",
            summary: `${student.nickname} selesai & dijemput (${pickedUpBy ?? "Wali"}) pukul ${timeLabel}.`,
            status: "queued",
            retryCount: 0,
            sentAt: now.toISOString(),
          },
          ...prev,
        ]);
        return {
          outcome: "check_out",
          studentNickname: student.nickname,
          studentCode: student.studentCode,
          timeLabel,
          lowQuotaFlag,
          message: `Sampai jumpa, ${student.nickname}! Bukti pulang sedang dikirim ke orang tua.`,
        };
      }

      // Check-in
      if (session) {
        recordAttendance(session.id, student.id, "present", codeOrQr ? "qr_kiosk" : "pin_kiosk");
      }
      if (enr && !existingAtt) {
        const balanceAfter = Math.max(-1, enr.remainingSessions - 1);
        setEnrollments((prev) =>
          prev.map((e) => (e.id === enr.id ? { ...e, remainingSessions: balanceAfter } : e))
        );
        setLedger((prev) => [
          {
            id: uid("ldg"),
            enrollmentId: enr.id,
            studentId: student.id,
            branchId: branch.id,
            entryType: "session_deduction",
            deltaSessions: -1,
            balanceAfter,
            refLabel: session?.classGroupName ?? "KIOSK",
            idempotencyKey: `deduct:${enr.id}:${session?.id ?? Date.now()}`,
            reason: `Check-in kiosk (${codeOrQr ? "QR" : "PIN"})`,
            actorName: "Tablet Kiosk",
            createdAt: now.toISOString(),
          },
          ...prev,
        ]);
      }

      setNotifications((prev) => [
        {
          id: uid("ntf"),
          branchId: branch.id,
          recipientName: "Orang Tua / Wali",
          recipientTarget: "+62812••••890",
          channel: "whatsapp",
          templateCode: "attendance_checkin",
          summary: `${student.nickname} tiba di ${branch.name} pukul ${timeLabel}.`,
          status: "sent",
          retryCount: 0,
          sentAt: now.toISOString(),
        },
        ...prev,
      ]);

      return {
        outcome: "check_in",
        studentNickname: student.nickname,
        studentCode: student.studentCode,
        timeLabel,
        isLate: false,
        lowQuotaFlag,
        message: `Selamat datang, ${student.nickname}! Notifikasi tiba dikirim ke orang tua.`,
      };
    },
    [branches, students, enrollments, sessions, attendances, recordAttendance]
  );

  const assignSubstituteTutor = useCallback<DemoContextValue["assignSubstituteTutor"]>(
    (sessionId, newTutorId, reason) => {
      const tutor = staff.find((s) => s.id === newTutorId);
      const ses = sessions.find((s) => s.id === sessionId);
      if (!tutor || !ses) return;
      setSessions((prev) =>
        prev.map((s) =>
          s.id === sessionId
            ? { ...s, tutorId: tutor.id, tutorName: tutor.nickname, originalTutorName: s.originalTutorName ?? s.tutorName }
            : s
        )
      );
      pushAudit("schedule.substitute", "class_session", ses.classGroupName, reason, { tutorName: ses.tutorName }, { tutorName: tutor.nickname });
    },
    [staff, sessions, pushAudit]
  );

  const cancelSession = useCallback<DemoContextValue["cancelSession"]>(
    (sessionId, reason) => {
      const ses = sessions.find((s) => s.id === sessionId);
      setSessions((prev) => prev.map((s) => (s.id === sessionId ? { ...s, status: "cancelled" } : s)));
      if (ses) pushAudit("schedule.cancel", "class_session", ses.classGroupName, reason);
    },
    [sessions, pushAudit]
  );

  const saveSessionTopic = useCallback<DemoContextValue["saveSessionTopic"]>((sessionId, topic) => {
    setSessions((prev) => prev.map((s) => (s.id === sessionId ? { ...s, topicSummary: topic } : s)));
  }, []);

  const submitReschedule = useCallback<DemoContextValue["submitReschedule"]>(
    (studentId, sourceSessionId, reason) => {
      const ses = sessions.find((s) => s.id === sourceSessionId);
      setReschedules((prev) => [
        {
          id: uid("rsc"),
          branchId: activeBranchId,
          studentId,
          sourceSessionId,
          sourceSessionLabel: ses ? `${ses.dateStr} · ${ses.timeRange} (${ses.classGroupName})` : sourceSessionId,
          requestedByName: currentActorName,
          reason,
          status: "pending_approval",
          createdAt: new Date().toISOString(),
        },
        ...prev,
      ]);
    },
    [sessions, activeBranchId, currentActorName]
  );

  const reviewReschedule = useCallback<DemoContextValue["reviewReschedule"]>(
    (id, status, reviewNotes, makeupSessionLabel) => {
      setReschedules((prev) =>
        prev.map((r) => (r.id === id ? { ...r, status, reviewNotes, makeupSessionLabel } : r))
      );
      pushAudit(`reschedule.${status}`, "reschedule_request", id, reviewNotes);
    },
    [pushAudit]
  );

  const addMaterial = useCallback<DemoContextValue["addMaterial"]>(
    (item) => {
      setMaterials((prev) => [
        { ...item, id: uid("mat"), uploadedByName: currentActorName, createdAt: new Date().toISOString().slice(0, 10) },
        ...prev,
      ]);
    },
    [currentActorName]
  );

  const submitAssignment = useCallback<DemoContextValue["submitAssignment"]>(
    (assignmentId, studentId, payload) => {
      setSubmissions((prev) => {
        const exists = prev.find((s) => s.assignmentId === assignmentId && s.studentId === studentId);
        const status = payload.score !== undefined ? "graded" : "submitted";
        if (exists) {
          return prev.map((s) =>
            s.id === exists.id
              ? { ...s, ...payload, status, submittedAt: new Date().toISOString() }
              : s
          );
        }
        return [
          {
            id: uid("sub"),
            assignmentId,
            studentId,
            status,
            ...payload,
            submittedAt: new Date().toISOString(),
            gradedAt: payload.score !== undefined ? new Date().toISOString() : undefined,
          },
          ...prev,
        ];
      });
    },
    []
  );

  const gradeSubmission = useCallback<DemoContextValue["gradeSubmission"]>((submissionId, score, feedback) => {
    setSubmissions((prev) =>
      prev.map((s) =>
        s.id === submissionId ? { ...s, score, feedback, status: "graded", gradedAt: new Date().toISOString() } : s
      )
    );
  }, []);

  const saveEvaluation = useCallback<DemoContextValue["saveEvaluation"]>(
    (evalData) => {
      setEvaluations((prev) => {
        const exists = prev.find(
          (e) => e.classSessionId === evalData.classSessionId && e.studentId === evalData.studentId
        );
        if (exists) {
          return prev.map((e) => (e.id === exists.id ? { ...e, ...evalData } : e));
        }
        return [
          { ...evalData, id: uid("ev"), tutorName: currentActorName, createdAt: new Date().toISOString() },
          ...prev,
        ];
      });
    },
    [currentActorName]
  );

  const awardBadge = useCallback<DemoContextValue["awardBadge"]>((badge) => {
    setBadges((prev) => [
      { ...badge, id: uid("bdg"), awardedAt: new Date().toISOString().slice(0, 10) },
      ...prev,
    ]);
  }, []);

  const recordManualPayment = useCallback<DemoContextValue["recordManualPayment"]>(
    (invoiceId, method, amountIdr, ref) => {
      const inv = invoices.find((i) => i.id === invoiceId);
      if (!inv) return;
      const payId = uid("pay");
      setPayments((prev) => [
        {
          id: payId,
          invoiceId,
          invoiceNumber: inv.invoiceNumber,
          branchId: inv.branchId,
          method,
          status: "settled",
          amountIdr,
          provider: "manual",
          providerRef: ref,
          paidAt: new Date().toISOString(),
          verifiedByName: currentActorName,
        },
        ...prev,
      ]);
      setInvoices((prev) =>
        prev.map((i) =>
          i.id === invoiceId
            ? {
                ...i,
                status: i.paidIdr + amountIdr >= i.totalIdr ? "paid" : "pending",
                paidIdr: i.paidIdr + amountIdr,
                paidAt: new Date().toISOString(),
                paymentMethodLabel: method === "cash" ? "Tunai" : "Transfer Manual",
              }
            : i
        )
      );
      pushAudit("payment.manual_verify", "invoice", inv.invoiceNumber, `Verifikasi pembayaran manual (${ref})`);
    },
    [invoices, currentActorName, pushAudit]
  );

  const payInvoiceDemo = useCallback<DemoContextValue["payInvoiceDemo"]>(
    (invoiceId, methodLabel) => {
      const inv = invoices.find((i) => i.id === invoiceId);
      if (!inv) return;
      setInvoices((prev) =>
        prev.map((i) =>
          i.id === invoiceId
            ? {
                ...i,
                status: "paid",
                paidIdr: i.totalIdr,
                paidAt: new Date().toISOString(),
                provider: "Midtrans (Demo)",
                paymentMethodLabel: methodLabel,
              }
            : i
        )
      );
      setPayments((prev) => [
        {
          id: uid("pay"),
          invoiceId,
          invoiceNumber: inv.invoiceNumber,
          branchId: inv.branchId,
          method: methodLabel === "QRIS" ? "qris" : "virtual_account",
          status: "settled",
          amountIdr: inv.totalIdr,
          provider: "midtrans-demo",
          providerRef: `DEMO-${Date.now()}`,
          paidAt: new Date().toISOString(),
          verifiedByName: "Webhook Simulator",
        },
        ...prev,
      ]);
    },
    [invoices]
  );

  const voidInvoice = useCallback<DemoContextValue["voidInvoice"]>(
    (invoiceId, reason) => {
      const inv = invoices.find((i) => i.id === invoiceId);
      setInvoices((prev) => prev.map((i) => (i.id === invoiceId ? { ...i, status: "void" } : i)));
      if (inv) pushAudit("invoice.void", "invoice", inv.invoiceNumber, reason);
    },
    [invoices, pushAudit]
  );

  const requestCreditNote = useCallback<DemoContextValue["requestCreditNote"]>(
    (invoiceId, type, amountIdr, reason) => {
      const inv = invoices.find((i) => i.id === invoiceId);
      if (!inv) return;
      setCreditNotes((prev) => [
        {
          id: uid("cn"),
          branchId: inv.branchId,
          invoiceId: inv.id,
          invoiceNumber: inv.invoiceNumber,
          parentId: inv.parentId,
          studentId: inv.studentId,
          creditNoteNumber: `CN/JKT01/202612/${String(prev.length + 2).padStart(4, "0")}`,
          type,
          amountIdr,
          reason,
          status: "pending_approval",
          requestedByName: currentActorName,
          createdAt: new Date().toISOString(),
        },
        ...prev,
      ]);
    },
    [invoices, currentActorName]
  );

  const reviewCreditNote = useCallback<DemoContextValue["reviewCreditNote"]>(
    (creditNoteId, decision, reason) => {
      const cn = creditNotes.find((c) => c.id === creditNoteId);
      if (!cn) return;
      setCreditNotes((prev) =>
        prev.map((c) =>
          c.id === creditNoteId ? { ...c, status: decision, approvedByName: currentActorName } : c
        )
      );
      if (decision === "approved" && (cn.type === "refund_full" || cn.type === "refund_partial")) {
        setInvoices((prev) =>
          prev.map((i) =>
            i.id === cn.invoiceId
              ? { ...i, status: cn.type === "refund_full" ? "refunded" : "partially_refunded" }
              : i
          )
        );
      }
      pushAudit(`credit_note.${decision}`, "credit_note", cn.creditNoteNumber, reason);
    },
    [creditNotes, currentActorName, pushAudit]
  );

  const updateReportStatus = useCallback<DemoContextValue["updateReportStatus"]>(
    (reportId, status, narrative) => {
      setReports((prev) =>
        prev.map((r) =>
          r.id === reportId
            ? {
                ...r,
                status,
                tutorNarrative: narrative ?? r.tutorNarrative,
                publishedAt: status === "published" ? new Date().toISOString() : r.publishedAt,
              }
            : r
        )
      );
      if (status === "published") {
        pushAudit("report.publish", "monthly_report", reportId, "Rapor bulanan diterbitkan ke orang tua");
      }
    },
    [pushAudit]
  );

  const retryDlqJob = useCallback<DemoContextValue["retryDlqJob"]>(
    (dlqId) => {
      setDlq((prev) =>
        prev.map((d) => (d.id === dlqId ? { ...d, resolvedAt: new Date().toISOString() } : d))
      );
      setNotifications((prev) =>
        prev.map((n) => (n.status === "dead_letter" ? { ...n, status: "delivered", lastError: undefined } : n))
      );
      pushAudit("dlq.retry", "job_dlq", dlqId, "Retry manual job WA gagal oleh admin");
    },
    [pushAudit]
  );

  const revokeKiosk = useCallback<DemoContextValue["revokeKiosk"]>(
    (kioskId, reason) => {
      setKiosks((prev) => prev.map((k) => (k.id === kioskId ? { ...k, status: "revoked" } : k)));
      pushAudit("kiosk.revoke", "kiosk_device", kioskId, reason);
    },
    [pushAudit]
  );

  const addHoliday = useCallback<DemoContextValue["addHoliday"]>((date, name, branchId) => {
    setHolidays((prev) => [...prev, { id: uid("hol"), date, name, branchId }]);
  }, []);

  const togglePromo = useCallback<DemoContextValue["togglePromo"]>((promoId) => {
    setPromos((prev) => prev.map((p) => (p.id === promoId ? { ...p, isActive: !p.isActive } : p)));
  }, []);

  const value = useMemo<DemoContextValue>(
    () => ({
      role,
      setRole,
      activeBranchId,
      setActiveBranchId,
      activeBranch,
      activeParentId,
      activeChildId,
      setActiveChildId,
      activeTutorId,
      activeStudentId,
      branches,
      rooms,
      programs,
      levels,
      packages,
      holidays,
      staff,
      kiosks,
      parents,
      students,
      enrollments,
      ledger,
      leads,
      groups,
      sessions,
      attendances,
      reschedules,
      materials,
      assignments,
      submissions,
      evaluations,
      badges,
      invoices,
      payments,
      creditNotes,
      reports,
      notifications,
      dlq,
      auditLogs,
      promos,
      addPublicLead,
      updateLeadStatus,
      scheduleTrial,
      saveTrialObservation,
      convertLeadToStudent,
      rotateStudentQr,
      resetStudentPin,
      updateConsent,
      adjustQuota,
      recordAttendance,
      correctAttendance,
      processKioskCheck,
      assignSubstituteTutor,
      cancelSession,
      saveSessionTopic,
      submitReschedule,
      reviewReschedule,
      addMaterial,
      submitAssignment,
      gradeSubmission,
      saveEvaluation,
      awardBadge,
      recordManualPayment,
      payInvoiceDemo,
      voidInvoice,
      requestCreditNote,
      reviewCreditNote,
      updateReportStatus,
      retryDlqJob,
      revokeKiosk,
      addHoliday,
      togglePromo,
    }),
    [
      role,
      activeBranchId,
      activeBranch,
      activeChildId,
      branches,
      rooms,
      programs,
      levels,
      packages,
      holidays,
      staff,
      kiosks,
      parents,
      students,
      enrollments,
      ledger,
      leads,
      groups,
      sessions,
      attendances,
      reschedules,
      materials,
      assignments,
      submissions,
      evaluations,
      badges,
      invoices,
      payments,
      creditNotes,
      reports,
      notifications,
      dlq,
      auditLogs,
      promos,
      addPublicLead,
      updateLeadStatus,
      scheduleTrial,
      saveTrialObservation,
      convertLeadToStudent,
      rotateStudentQr,
      resetStudentPin,
      updateConsent,
      adjustQuota,
      recordAttendance,
      correctAttendance,
      processKioskCheck,
      assignSubstituteTutor,
      cancelSession,
      saveSessionTopic,
      submitReschedule,
      reviewReschedule,
      addMaterial,
      submitAssignment,
      gradeSubmission,
      saveEvaluation,
      awardBadge,
      recordManualPayment,
      payInvoiceDemo,
      voidInvoice,
      requestCreditNote,
      reviewCreditNote,
      updateReportStatus,
      retryDlqJob,
      revokeKiosk,
      addHoliday,
      togglePromo,
    ]
  );

  return <DemoContext.Provider value={value}>{children}</DemoContext.Provider>;
}

export function useDemoStore() {
  const ctx = useContext(DemoContext);
  if (!ctx) throw new Error("useDemoStore must be used inside DemoStoreProvider");
  return ctx;
}
