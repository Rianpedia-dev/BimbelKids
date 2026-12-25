import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().email("Format email tidak valid"),
  password: z.string().min(6, "Password minimal 6 karakter"),
});

export const signUpParentSchema = z.object({
  fullName: z.string().min(3, "Nama lengkap minimal 3 karakter"),
  phoneWa: z.string().min(9, "Nomor WhatsApp tidak valid"),
  email: z.string().email("Format email tidak valid"),
  password: z.string().min(8, "Password minimal 8 karakter"),
  agreePrivacy: z.boolean().refine((v) => v, {
    message: "Anda harus menyetujui Kebijakan Privasi UU PDP",
  }),
});

export const publicLeadSchema = z.object({
  parentName: z.string().min(2, "Nama orang tua wajib diisi"),
  parentWa: z
    .string()
    .min(9, "Nomor WhatsApp tidak valid")
    .regex(/^[+0-9\s-]+$/, "Gunakan hanya angka"),
  parentEmail: z.string().email("Email tidak valid").optional().or(z.literal("")),
  branchId: z.string().min(1, "Pilih cabang bimbel"),
  childName: z.string().min(2, "Nama anak wajib diisi"),
  childAgeYears: z.coerce.number().int().min(3, "Minimal usia 3 tahun").max(16, "Maksimal usia 16 tahun"),
  schoolGrade: z.string().min(1, "Pilih jenjang/kelas"),
  programId: z.string().min(1, "Pilih minat program"),
  notes: z.string().max(400, "Catatan maksimal 400 karakter").optional(),
});

export const auditReasonSchema = z.object({
  reason: z.string().trim().min(5, "Alasan audit wajib diisi minimal 5 karakter"),
});

export const rescheduleRequestSchema = z.object({
  studentId: z.string().min(1, "Pilih anak"),
  sourceSessionId: z.string().min(1, "Pilih sesi yang ingin dijadwalkan ulang"),
  reason: z.string().min(5, "Tuliskan alasan izin minimal 5 karakter"),
});

export const creditNoteSchema = z.object({
  type: z.enum(["refund_full", "refund_partial", "prorata_credit", "goodwill_credit"]),
  amountIdr: z.coerce.number().int().positive("Nominal harus lebih dari Rp 0"),
  reason: z.string().min(5, "Alasan wajib diisi minimal 5 karakter"),
});

export const adjustQuotaSchema = z.object({
  deltaSessions: z.coerce
    .number()
    .int()
    .refine((n) => n !== 0, "Perubahan kuota tidak boleh 0"),
  reason: z.string().min(5, "Alasan wajib diisi minimal 5 karakter"),
});

export const resetPinSchema = z.object({
  pin: z.string().regex(/^\d{6}$/, "PIN harus tepat 6 digit angka"),
});

export const trialObservationSchema = z.object({
  focusScore: z.coerce.number().int().min(1).max(5),
  literacyScore: z.coerce.number().int().min(1).max(5),
  numeracyScore: z.coerce.number().int().min(1).max(5),
  confidenceScore: z.coerce.number().int().min(1).max(5),
  recommendedLevelName: z.string().min(2, "Pilih rekomendasi level"),
  notes: z.string().min(5, "Catatan observasi wajib diisi"),
});

export const manualPaymentSchema = z.object({
  method: z.enum(["bank_transfer_manual", "cash"]),
  amountIdr: z.coerce.number().int().positive("Nominal harus lebih dari 0"),
  providerRef: z.string().min(3, "Nomor referensi/kwitansi wajib diisi"),
});
