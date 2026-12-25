# Plan Implementasi Backend — BimbelKids OS

- **Versi:** 1.0 (Implementation Blueprint)
- **Referensi Utama:** [prd.md](file:///c:/Rianpedia_Project/BimbelKids/prd.md) · Pasangan Frontend: [plan_frontend.md](file:///c:/Rianpedia_Project/BimbelKids/plan_frontend.md)
- **Target Stack Backend:** Next.js `16.5.3` (Route Handlers, Server Actions, `proxy.ts`) · Node.js `22 LTS` / `24 LTS` · PostgreSQL `19.0` · Drizzle ORM `0.45.4` & Drizzle Kit `0.31.11` · `pg` (`node-postgres`) · Better Auth `1.7.32` + `@better-auth/drizzle-adapter` · Zod `4.6.7` · `pg-boss` (atau BullMQ + Redis) · S3/R2 SDK v3 · `@react-pdf/renderer` · `pino`

---

## Daftar Isi

1. [Prinsip Arsitektur Backend](#1-prinsip-arsitektur-backend)
2. [Setup Fondasi, Environment & Tooling Dev](#2-setup-fondasi-environment--tooling-dev)
3. [Autentikasi, Multi-Cabang & RBAC (Better Auth 1.7.32)](#3-autentikasi-multi-cabang--rbac-better-auth-1732)
4. [Desain Skema Database & Migrasi (PostgreSQL 19 + Drizzle 0.45.4)](#4-desain-skema-database--migrasi-postgresql-19--drizzle-0454)
5. [Rencana Implementasi Bertahap (Fase BE-0 s.d. BE-3)](#5-rencana-implementasi-bertahap-fase-be-0-sd-be-3)
6. [Kontrak Lengkap Server Actions & Route Handlers](#6-kontrak-lengkap-server-actions--route-handlers)
7. [Background Worker, Queue, DLQ & Cron Jobs](#7-background-worker-queue-dlq--cron-jobs)
8. [Keamanan, Rate Limiting, Audit & Error Handling](#8-keamanan-rate-limiting-audit--error-handling)
9. [Observability, Backup/DR & Pipeline Deployment](#9-observability-backupdr--pipeline-deployment)
10. [Strategi Testing Backend](#10-strategi-testing-backend)
11. [Checklist Definition of Done (DoD) Backend](#11-checklist-definition-of-done-dod-backend)

---

## 1. Prinsip Arsitektur Backend

1. **Zero-Trust Server Layer:** `proxy.ts` hanya melakukan *optimistic cookie redirect*. Setiap Server Component, Server Action, dan Route Handler wajib memverifikasi sesi, cabang aktif, dan izin melalui `src/lib/dal.ts`.
2. **Modular Domain Services:** Seluruh logika bisnis berada di `src/features/*/services.ts` (bukan di dalam `route.ts` atau React component) sehingga mudah diuji unit/integration dan dipakai ulang oleh Server Actions, Route Handlers, dan Worker.
3. **Immutable Ledgers & Audit Trail:** `quota_ledgers` dan `audit_logs` bersifat *append-only*. Tidak pernah menimpa atau menghapus riwayat kuota, pembayaran, atau log audit.
4. **Atomic & Idempotent by Default:**
   - Semua mutasi kuota/pembayaran wajib di dalam `db.transaction()` dengan `FOR UPDATE` row lock pada `enrollments`.
   - Webhook pembayaran & pemotongan kuota wajib memiliki `idempotency_key` unik di level database.
5. **Integritas Tipe Uang & Waktu:**
   - Semua nilai Rupiah disimpan sebagai **`bigint` integer bulat** (tanpa float/decimal).
   - Semua timestamp disimpan sebagai **`timestamptz` (UTC)**; konversi zona waktu hanya terjadi saat memformat pesan WA/PDF/tampilan berdasarkan `branches.timezone`.
6. **Adapter Pattern untuk Eksternal:** Payment Gateway (Midtrans/Xendit/Mock), WhatsApp Gateway (Meta Cloud API/provider lokal/Mock), dan Email (Resend/SMTP/Mock) dibungkus interface agar mudah diganti dan diuji tanpa panggilan jaringan asli.

---

## 2. Setup Fondasi, Environment & Tooling Dev

### 2.1 Instalasi Paket Backend
```bash
# Database & ORM (gunakan lini stabil terbaru)
npm install drizzle-orm@0.45.4 pg zod@latest
npm install -D drizzle-kit@0.31.11 @types/pg tsx

# Autentikasi
npm install better-auth @better-auth/drizzle-adapter

# Queue, Storage, PDF, Logging & Monitoring
npm install pg-boss # direkomendasikan MVP di atas PostgreSQL; alternatif skala besar: bullmq ioredis
npm install @aws-sdk/client-s3 @aws-sdk/s3-request-presigner
npm install @react-pdf/renderer
npm install pino pino-pretty resend @sentry/nextjs
npm install file-type # deteksi magic bytes file upload (opsional saat verifikasi server)
```

### 2.2 Layanan Lokal Pengembangan (`docker-compose.yml`)
Sediakan layanan lokal yang menyerupai produksi:
- **`postgres`** (`postgres:19`): database utama dengan ekstensi `pgcrypto` dan `btree_gist`.
- **`minio`**: S3-compatible object storage lokal untuk menguji *presigned PUT/GET* bucket privat.
- **`mailpit`**: penangkap email lokal (verifikasi email, reset password, undangan staf).

### 2.3 Validasi Environment (`src/lib/env.ts`)
Gunakan Zod 4 untuk *fail-fast* saat startup apabila ada environment variable yang hilang atau tidak valid:
- App: `NODE_ENV`, `NEXT_PUBLIC_APP_URL`, `CRON_SECRET` (min 32 char)
- DB: `DATABASE_URL`
- Auth: `BETTER_AUTH_SECRET` (min 32 char), `BETTER_AUTH_URL`
- Internal Crypto: `KIOSK_TOKEN_PEPPER` (min 32 char)
- Storage: `S3_ENDPOINT`, `S3_REGION`, `S3_BUCKET`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`
- Payment: `PAYMENT_PROVIDER` (`mock` | `midtrans` | `xendit`), `PAYMENT_SERVER_KEY`, `PAYMENT_WEBHOOK_SECRET`
- WhatsApp: `WA_PROVIDER` (`mock` | `meta_cloud` | `fonnte`/`qontak`), `WA_API_URL`, `WA_API_TOKEN`, `WA_WEBHOOK_SECRET`
- Email & Ops: `RESEND_API_KEY`, `SENTRY_DSN` (opsional di dev)

### 2.4 Konfigurasi Drizzle (`drizzle.config.ts`) & Koneksi (`src/db/index.ts`)
```ts
// drizzle.config.ts
import { defineConfig } from "drizzle-kit";

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema/index.ts",
  out: "./src/db/migrations",
  dbCredentials: {
    url: process.env.DATABASE_URL!,
  },
  strict: true,
  verbose: true,
});
```
Pada `src/db/index.ts`:
- Buat `Pool` singleton (hindari *connection leak* saat HMR di development menggunakan `globalThis`).
- Atur `max: 15` (sesuaikan kapasitas PgBouncer/DB), `idleTimeoutMillis: 30_000`, `connectionTimeoutMillis: 5_000`.
- Export `export const db = drizzle(pool, { schema });` dan tipe `DbTransaction`.

### 2.5 Konfigurasi `next.config.ts` (Aspek Backend & Keamanan)
- `cacheComponents: true` (Next.js 16).
- `serverExternalPackages: ["pg", "pg-boss", "pino", "@react-pdf/renderer"]`.
- `headers()` global untuk `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, dan `Content-Security-Policy` terukur.

---

## 3. Autentikasi, Multi-Cabang & RBAC (Better Auth 1.7.32)

### 3.1 Definisi Access Control (`src/lib/permissions.ts`)
Gabungkan `defaultStatements` dan `adminAc` dari `better-auth/plugins/organization/access` dengan resource domain BimbelKids OS sesuai matriks RBAC [prd.md](file:///c:/Rianpedia_Project/BimbelKids/prd.md#42-matriks-rbac-granular):

```ts
import { createAccessControl } from "better-auth/plugins/access";
import { defaultStatements, adminAc, ownerAc } from "better-auth/plugins/organization/access";

export const statements = {
  ...defaultStatements,
  branch: ["read", "update"],
  master: ["create", "read", "update", "delete"],
  lead: ["create", "read", "update", "delete", "convert"],
  student: ["create", "read", "update", "delete", "read_pii"],
  enrollment: ["create", "read", "update", "adjust_quota"],
  schedule: ["create", "read", "update", "delete", "substitute"],
  attendance: ["create", "read", "update", "correct"],
  reschedule: ["create", "read", "approve", "cancel"],
  learning: ["create", "read", "update", "delete", "grade"],
  billing: ["create", "read", "update", "void", "export"],
  creditNote: ["request", "read", "approve"],
  report: ["create", "read", "update", "publish", "export"],
  notification: ["read", "retry"],
  audit: ["read", "export"],
} as const;

export const ac = createAccessControl(statements);

export const owner = ac.newRole({
  ...ownerAc.statements,
  branch: ["read", "update"],
  master: ["create", "read", "update", "delete"],
  lead: ["create", "read", "update", "delete", "convert"],
  student: ["create", "read", "update", "delete", "read_pii"],
  enrollment: ["create", "read", "update", "adjust_quota"],
  schedule: ["create", "read", "update", "delete", "substitute"],
  attendance: ["create", "read", "update", "correct"],
  reschedule: ["create", "read", "approve", "cancel"],
  learning: ["create", "read", "update", "delete", "grade"],
  billing: ["create", "read", "update", "void", "export"],
  creditNote: ["request", "read", "approve"],
  report: ["create", "read", "update", "publish", "export"],
  notification: ["read", "retry"],
  audit: ["read", "export"],
});

export const adminBranch = ac.newRole({
  ...adminAc.statements,
  branch: ["read"],
  master: ["create", "read", "update"],
  lead: ["create", "read", "update", "delete", "convert"],
  student: ["create", "read", "update", "read_pii"],
  enrollment: ["create", "read", "update", "adjust_quota"],
  schedule: ["create", "read", "update", "delete", "substitute"],
  attendance: ["create", "read", "update"],
  reschedule: ["create", "read", "approve", "cancel"],
  learning: ["create", "read", "update", "delete"],
  billing: ["create", "read", "update", "export"],
  creditNote: ["request", "read"],
  report: ["create", "read", "update", "export"],
  notification: ["read", "retry"],
  audit: ["read"],
});

export const tutor = ac.newRole({
  branch: ["read"],
  master: ["read"],
  lead: ["read", "update"], // dibatasi DAL ke trial yang ditugaskan
  student: ["read"],        // tanpa read_pii (tanpa no WA ortu/alamat)
  enrollment: ["read"],     // hanya sisa kuota
  schedule: ["read"],       // dibatasi DAL ke kelas/substitute yg ditugaskan
  attendance: ["create", "read", "update"],
  reschedule: ["create", "read"],
  learning: ["create", "read", "update", "delete", "grade"],
  report: ["create", "read", "update"], // hanya draft kelasnya
});

export const parent = ac.newRole({
  master: ["read"],
  student: ["read", "update"],          // dibatasi DAL ke family sendiri
  enrollment: ["read"],
  schedule: ["read"],
  attendance: ["read"],
  reschedule: ["create", "read", "cancel"],
  learning: ["read"],
  billing: ["read"],                    // dibatasi DAL ke invoice miliknya
  creditNote: ["read"],
  report: ["read", "export"],           // hanya published milik anaknya
});

export const student = ac.newRole({
  student: ["read"],                    // self only
  enrollment: ["read"],                 // jumlah sesi saja
  schedule: ["read"],
  learning: ["read"],
});
```

### 3.2 Konfigurasi Server Auth (`src/lib/auth.ts`)
- Gunakan `drizzleAdapter(db, { provider: "pg", schema })` dari `@better-auth/drizzle-adapter`.
- Aktifkan:
  - `emailAndPassword: { enabled: true, requireEmailVerification: true (prod) }` + hook kirim email via `Resend`/Mailpit.
  - `organization({ ac, roles: { owner, admin_branch: adminBranch, tutor, parent, student }, invitationExpiresIn: 60 * 60 * 72 })` + callback kirim email undangan staf.
  - `twoFactor()` (untuk Owner; enforcement opsional di Fase BE-3).
  - **`nextCookies()`** dari `better-auth/next-js` wajib diletakkan sebagai **plugin terakhir** di array `plugins` agar `Set-Cookie` bekerja di Server Actions.
- Mount catch-all handler di `src/app/api/auth/[...all]/route.ts`: `export const { GET, POST } = toNextJsHandler(auth);`.

### 3.3 Request Proxy (`proxy.ts` — Next.js 16)
- Gunakan `getSessionCookie(request)` dari `better-auth/cookies` untuk *optimistic redirect* ke `/sign-in?callbackUrl=...` bagi route di matcher: `["/dashboard/:path*", "/leads/:path*", "/students/:path*", "/schedules/:path*", "/attendance/:path*", "/learning/:path*", "/billing/:path*", "/reports/:path*", "/settings/:path*", "/tutor/:path*", "/parent/:path*", "/student/:path*"]`.
- **Jangan** query PostgreSQL di dalam `proxy.ts`.

### 3.4 Data Access Layer Guard (`src/lib/dal.ts`)
Fungsi wajib yang dipanggil di awal setiap Server Component, Server Action, dan Route Handler privat:
1. `requireSession()` → panggil `auth.api.getSession({ headers: await headers() })`; lempar `AppError("UNAUTHORIZED", 401)` atau redirect jika belum login.
2. `requireActiveBranch()` → resolve `activeOrganizationId` ke baris `branches` aktif + validasi keanggotaan user di `member`.
3. `requirePermission(resource, action)` → cek izin role menggunakan `ac` Better Auth (`role.authorize(...)`) untuk cabang aktif; lempar `AppError("FORBIDDEN_RESOURCE", 403)` jika gagal.
4. **Object-Level Scope Helpers (cegah IDOR):**
   - `assertParentOfStudent(userId, studentId)`
   - `assertTutorAssignedToSession(userId, sessionId)` (mencakup *primary tutor* & *substitute tutor* pada `class_sessions.tutor_id`)
   - `assertResourceInBranch(entityBranchId, activeBranchId)`
   - `requireKioskDevice(request, branchSlug)` (verifikasi `X-Kiosk-Token` atau cookie `HttpOnly` pairing terhadap `kiosk_devices.token_hash` dengan `timingSafeEqual`, cek `revoked_at IS NULL`).

### 3.5 Strategi Token QR & PIN Kiosk (`src/lib/crypto.ts`)
- **QR Code Siswa:** Generate random 32 byte base64url yang ditandatangani (atau berisi `{ studentCode, ver, sig }` HMAC-SHA256 dengan `KIOSK_TOKEN_PEPPER`). Simpan hanya `SHA-256(token + pepper)` di `students.qr_token_hash`. Saat *Rotate QR*, naikkan `qr_version` & ganti hash.
- **PIN 6 Digit Kiosk:** Hash dengan `crypto.scrypt` + per-student salt (jangan gunakan plaintext/MD5). Untuk pencarian cepat di kiosk, kombinasikan `student_code` atau lookup dalam branch aktif dengan rate limit ketat.

---

## 4. Desain Skema Database & Migrasi (PostgreSQL 19 + Drizzle 0.45.4)

### 4.1 Urutan File Skema (`src/db/schema/*`)
1. `enums.ts`: Seluruh 20 `pgEnum` sesuai PRD Bagian 8.2.
2. `auth.ts`: Hasil `npx @better-auth/cli generate --output src/db/schema/auth.ts` (tabel `user`, `session`, `account`, `verification`, `organization`, `member`, `invitation`, `two_factor`).
3. `master.ts`: `branches`, `rooms`, `programs`, `levels`, `packages`, `holidays`, `kiosk_devices`.
4. `crm.ts`: `leads`, `trial_sessions`, `trial_observations`.
5. `family.ts`: `parent_profiles`, `students`, `parent_student_links`, `student_consents`.
6. `enrollment.ts`: `enrollments`, `quota_ledgers`.
7. `scheduling.ts`: `class_groups`, `class_group_students`, `class_sessions`, `attendances`, `reschedule_requests`.
8. `learning.ts`: `materials`, `assignments`, `submissions`, `evaluations`, `student_badges`.
9. `billing.ts`: `invoices`, `invoice_items`, `payments`, `webhook_events`, `credit_notes`.
10. `system.ts`: `monthly_reports`, `notification_logs`, `job_dlq`, `audit_logs`, `churn_snapshots` (untuk Fase 3).
11. `index.ts`: Barrel export seluruh tabel & relasi Drizzle (`relations(...)`).

### 4.2 Konvensi Penulisan Skema Drizzle `0.45.4`
Gunakan syntax **array** pada argumen ke-3 `pgTable`:
```ts
// Contoh pola: quota_ledgers (append-only & idempoten)
import { sql } from "drizzle-orm";
import { check, index, integer, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { ledgerEntryTypeEnum } from "./enums";

export const quotaLedgers = pgTable(
  "quota_ledgers",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    enrollmentId: uuid("enrollment_id").notNull().references(() => enrollments.id, { onDelete: "restrict" }),
    branchId: uuid("branch_id").notNull().references(() => branches.id, { onDelete: "restrict" }),
    entryType: ledgerEntryTypeEnum("entry_type").notNull(),
    deltaSessions: integer("delta_sessions").notNull(),
    balanceAfter: integer("balance_after").notNull(),
    refSessionId: uuid("ref_session_id"),
    refPaymentId: uuid("ref_payment_id"),
    refCreditNoteId: uuid("ref_credit_note_id"),
    idempotencyKey: text("idempotency_key"),
    reason: text("reason").notNull(),
    actorId: text("actor_id"), // FK ke Better Auth user.id (text)
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    uniqueIndex("quota_ledgers_idempotency_uidx")
      .on(t.idempotencyKey)
      .where(sql`${t.idempotencyKey} IS NOT NULL`),
    index("quota_ledgers_enrollment_created_idx").on(t.enrollmentId, t.createdAt),
    check("quota_ledgers_delta_nonzero_chk", sql`${t.deltaSessions} <> 0`),
  ]
);
```
> **Perhatian tipe FK ke Better Auth:** Tabel `user.id` / `organization.id` bawaan Better Auth bertipe `text` secara default — pastikan kolom FK seperti `actor_id`, `tutor_id`, `organization_id` menyesuaikan tipe kolom yang dihasilkan CLI Better Auth (atau aktifkan UUID generator di Better Auth sejak awal sebelum migrasi pertama).

### 4.3 Custom SQL Migration Tambahan (Pasca `drizzle-kit generate`)
Tambahkan satu migrasi SQL kustom (`drizzle-kit generate --custom --name hardening_constraints`) untuk fitur level PostgreSQL yang tidak diekspresikan langsung lewat helper standar Drizzle:
1. **Extensions:**
   ```sql
   CREATE EXTENSION IF NOT EXISTS pgcrypto;
   CREATE EXTENSION IF NOT EXISTS btree_gist;
   ```
2. **Constraint Anti-Bentrok Jadwal (`class_sessions`):**
   ```sql
   ALTER TABLE class_sessions
     ADD CONSTRAINT class_sessions_room_no_overlap
     EXCLUDE USING gist (room_id WITH =, tstzrange(starts_at, ends_at) WITH &&)
     WHERE (status <> 'cancelled');

   ALTER TABLE class_sessions
     ADD CONSTRAINT class_sessions_tutor_no_overlap
     EXCLUDE USING gist (tutor_id WITH =, tstzrange(starts_at, ends_at) WITH &&)
     WHERE (status <> 'cancelled');
   ```
3. **Hardening *Append-Only* untuk Role Aplikasi:**
   ```sql
   -- Dijalankan oleh DB admin saat provisioning produksi
   REVOKE UPDATE, DELETE, TRUNCATE ON TABLE audit_logs, quota_ledgers FROM app_user;
   ```
4. **Partial Unique Index `class_group_students`:** pastikan siswa hanya aktif sekali di rombel yang sama (`WHERE left_at IS NULL`).
5. **Maintenance PostgreSQL 19:** Jadwalkan pemeliharaan berkala `REPACK (CONCURRENTLY)` untuk tabel `webhook_events` dan `notification_logs` bervolume tinggi tanpa memblokir read/write operasional.

### 4.4 Seeder Idempoten (`src/db/seed.ts`)
Jalankan via `npx tsx src/db/seed.ts` (aman diulang berkali-kali dengan `onConflictDoNothing`):
- 1 Organisasi/Cabang demo (`JKT01`, slug `jakarta-selatan`), 3 ruangan, 2 program (`Calistung`, `English Kids`), 6 level, 3 paket (`8 Sesi`, `12 Sesi`, `Rutin Bulanan`), daftar hari libur nasional.
- Akun demo per role (password dari env/dev only): `owner`, `admin_branch`, 2 `tutor`, 2 `parent`, 3 `student` lengkap dengan `enrollment`, `quota_ledgers`, jadwal rutin 4 minggu ke depan, dan 1 contoh invoice `paid` + `pending`.

---

## 5. Rencana Implementasi Bertahap (Fase BE-0 s.d. BE-3)

### Fase BE-0: Fondasi, DB, Auth, DAL & Observability (Minggu 1)
- [ ] Setup Docker Compose (`postgres:19`, `minio`, `mailpit`), `src/lib/env.ts`, `src/db/index.ts`, `drizzle.config.ts`.
- [ ] Buat seluruh file skema `src/db/schema/*` (termasuk `auth.ts` dari Better Auth CLI) dan jalankan migrasi awal + migrasi kustom (`btree_gist` + `EXCLUDE` constraints).
- [ ] Implementasikan `src/lib/permissions.ts`, `src/lib/auth.ts`, `src/app/api/auth/[...all]/route.ts`, `proxy.ts`, dan `src/lib/dal.ts`.
- [ ] Implementasikan `src/lib/errors.ts` (`AppError`, mapper error PG `23505` → `409`, `23P01` exclusion violation → `409`), `src/lib/logger.ts` (`pino` dengan *redaction* password/token/WA/cookie), dan `src/lib/audit.ts` (`writeAuditLog(tx, ...)`).
- [ ] Implementasikan `GET /api/health` (cek `SELECT 1` PostgreSQL 19 + status queue).
- [ ] Buat `src/db/seed.ts` dan verifikasi skrip `db:generate`, `db:migrate`, `db:seed`.

**Kriteria Selesai BE-0:** Migrasi berjalan bersih dari DB kosong, `EXCLUDE` constraint terbukti menolak overlap jadwal di DB, Better Auth signup/login/invite/org-switch lulus, `/api/health` mengembalikan `200 OK`.

---

### Fase BE-1: MVP Operasional Inti (Minggu 2–6)

#### 1. Master Data & Kiosk Pairing Service (`src/features/settings/services.ts`)
- CRUD `branches`, `rooms`, `programs`, `levels`, `packages`, `holidays` (semua ter-scope `branch_id` dan tercatat di `audit_logs` untuk perubahan sensitif seperti harga paket atau kebijakan kuota).
- Pairing perangkat kiosk (`POST /api/kiosk/pair` khusus `owner`/`admin_branch`): generate random 32 byte token, simpan hash di `kiosk_devices.token_hash`, set cookie `HttpOnly; Secure; SameSite=Strict`. Endpoint `revokeKioskDevice` mengisi `revoked_at`.

#### 2. Lead, Trial & Konversi Atomik (`src/features/leads/services.ts`)
- `createPublicLead`: validasi Zod + normalisasi nomor WA ke E.164 (`+62...`) + rate limit per IP (5 req / 10 menit) + honeypot check.
- `scheduleTrial`: validasi tidak bentrok ruang/tentor, insert `trial_sessions`, update status lead `trial_scheduled`, enqueue WA konfirmasi jadwal trial.
- `submitTrialObservation`: validasi tentor ditugaskan pada sesi trial, simpan `trial_observations`, update lead `trial_completed`.
- **`convertLeadToStudent` (1 transaksi atomik):**
  1. Lock baris `leads` (`FOR UPDATE`) dan pastikan status belum `converted`.
  2. Cari `parent_profiles` berdasarkan `phone_wa` / `email`; jika belum ada, buat akun Better Auth + kirim link aktivasi password (via email/WA).
  3. Buat `students` dengan `student_code` unik (`STD-{BRANCH_CODE}-{SEQ}`), hash QR token awal & PIN (jika diset), dan `parent_student_links`.
  4. Simpan baris `student_consents` awal (`data_processing`, `whatsapp_notification`, `photo_publication`).
  5. Buat `enrollments` (`pending_payment`) sesuai paket pilihan & opsional tempatkan ke `class_group_students`.
  6. Buat `invoices` berstatus `draft` + `invoice_items`.
  7. Update `leads.status = 'converted'`, `converted_student_id`, tulis `audit_logs`.

#### 3. Enrollment & Quota Ledger Service (`src/features/enrollment/services.ts`)
Mesin tunggal perubahan kuota — **tidak boleh** ada modul lain yang mengubah `cached_remaining_sessions` langsung:
- `appendQuotaEntry(tx, { enrollmentId, entryType, deltaSessions, idempotencyKey, reason, refs, actorId, allowOverdraft })`:
  1. `SELECT * FROM enrollments WHERE id = $1 FOR UPDATE`.
  2. Jika `idempotencyKey` sudah ada di `quota_ledgers`, kembalikan entri lama (*no-op idempoten*).
  3. Hitung saldo terkini dari `cached_remaining_sessions` (plus assertion rekonsiliasi berkala dari `SUM(delta_sessions)`).
  4. Jika `balanceAfter < 0` dan `!allowOverdraft`, lempar `AppError("INSUFFICIENT_QUOTA", 422)` (catatan: khusus auto-deduct check-in kiosk, izinkan `allowOverdraft: true` atau tandai warning sesuai aturan keselamatan anak PRD #7).
  5. Insert ke `quota_ledgers` + update `enrollments.cached_remaining_sessions`.
  6. Jika `balanceAfter <= 2` dan `deltaSessions < 0`, enqueue notif reminder kuota menipis (dengan `event_ref` unik per enrollment+saldo agar tidak spam).

#### 4. Scheduling & Anti-Bentrok Service (`src/features/scheduling/services.ts`)
- `generateRecurringSessions`: terima `classGroupId`, `startDate`, `weeks`, `daysOfWeek`, `startTime`, `durationMinutes`. Konversi tanggal lokal cabang ke UTC `timestamptz`, **lewati tanggal yang ada di `holidays`** (nasional + cabang). Insert batch di dalam transaksi; tangkap error PostgreSQL `23P01` (`exclusion_violation`) dan petakan menjadi `409 Conflict` beserta info sesi bentrok.
- `assignSubstituteTutor`: update `class_sessions.tutor_id` dengan menyimpan `original_tutor_id` (bila null), tulis `audit_logs`, dan kirim notif internal ke tentor pengganti.
- `cancelSession`: ubah status `cancelled` + alasan wajib; opsi kembalikan kuota jika ada absensi sebelumnya.

#### 5. Attendance & Kiosk Check Service (`src/features/attendance/services.ts`)
- **`processKioskCheck({ branchSlug, qrToken?, studentCode?, pin?, mode?, pickedUpBy? })`**:
  1. Validasi `kiosk_device` + rate limit (maks. 20 gagal/menit per device).
  2. Resolve siswa di cabang tersebut (cek `qr_token_hash` dengan `timingSafeEqual` atau verifikasi `scrypt` PIN).
  3. Cari sesi aktif/terdekat untuk siswa tersebut (jendela default ±90 menit dari `starts_at`).
  4. Cek **cooldown debounce** (jika ada `check_in_at` atau `check_out_at` dalam ≤ 2–5 menit terakhir → kembalikan `200 OK` dengan `code: "ALREADY_CHECKED"` tanpa duplikasi atau ubah status).
  5. Dalam `db.transaction()`:
     - Saat **check-in**: tentukan `present` vs `late` berdasarkan `branches.late_threshold_minutes`; upsert `attendances`; potong kuota via `appendQuotaEntry` dengan `idempotencyKey = "deduct:${enrollmentId}:${sessionId}"` bila kebijakan paket memotong (`deduct_on_late` dll.).
     - Saat **check-out**: update `check_out_at` & `picked_up_by`.
     - Insert `notification_logs` (`status: 'queued'`) + `boss.send("wa-send", ...)` (pola *outbox* agar tidak hilang saat gangguan jaringan).
  6. Kembalikan respons minimal ramah layar kiosk (`nickname`, `action`, `timeFormatted`, `lowQuotaFlag`).
- **`correctAttendance`** (khusus `owner` / `admin_branch` dengan `attendance.correct`):
  - Wajib `reason`. Dalam 1 transaksi: bandingkan status lama vs baru terhadap aturan potong kuota paket → jika berubah dari memotong ke tidak memotong, insert balik `+1` (`manual_adjustment`) di `quota_ledgers`; jika sebaliknya, `-1`. Catat `before_json` & `after_json` di `audit_logs`.

#### 6. Billing, Payment Adapter & Webhook Idempoten (`src/features/billing/services.ts`)
- **Interface `PaymentProvider`** (`src/lib/providers/payment/types.ts`): `createCharge(invoice)`, `verifyWebhook(rawBody, headers)`, `parseWebhookEvent(payload)`.
  - Implementasikan `MockPaymentProvider` (untuk dev/E2E) + adapter produksi (Midtrans atau Xendit).
- **`POST /api/webhooks/payment`:**
  1. Baca `rawBody = await request.text()` sebelum JSON parse.
  2. Verifikasi signature/callback token dengan `crypto.timingSafeEqual`. Jika gagal: simpan ke `webhook_events` (`signature_valid: false`, `status: 'failed'`) dan balas **`401`**.
  3. Insert ke `webhook_events` (`UNIQUE(provider, provider_event_id)`). Jika konflik & status sudah `processed` → balas **`200 OK`** (*idempoten no-op*).
  4. Dalam `db.transaction()`:
     - Lock baris `invoices` & `enrollments` (`FOR UPDATE`).
     - Terapkan **state transition guard**: tolak mengubah `paid`/`refunded` kembali menjadi `pending`/`expired`.
     - Jika event sukses (`settled`/`paid`): insert `payments`, update `invoices` (`paid`, `paid_idr`, `paid_at`), aktifkan `enrollments` + hitung `valid_until` baru dari `packages.valid_days` (+ terapkan aturan `max_carry_over_sessions` bila perpanjangan), panggil `appendQuotaEntry` (`topup_payment`, `idempotencyKey = "topup:${payment.id}"`), tandai `webhook_events.status = 'processed'`.
  5. Enqueue WA kwitansi ke orang tua & balas **`200 OK` (< 2 detik)**.
- **`recordManualPayment`:** Tunai / transfer bank manual + verifikasi admin + jalankan aktivasi & ledger yang sama dalam 1 transaksi.
- **`requestCreditNote` & `reviewCreditNote`:** Validasi kumulatif `credit_notes` untuk 1 invoice ≤ `paid_idr`. Hanya `owner` yang boleh `approve` (`creditNote.approve`), mengubah status invoice (`partially_refunded`/`refunded`), opsional menambahkan `cancellation_credit` ke ledger, dan mencatat `audit_logs`.

#### 7. Notification Worker, WhatsApp Adapter & Cron Fase 1
- **Interface `WhatsAppProvider`**: `sendTemplate({ to, templateCode, variables })`, `verifyWebhook(...)`.
- Template wajib terdaftar (`utility`): `trial_scheduled`, `attendance_checkin`, `attendance_checkout`, `invoice_created`, `payment_received`, `quota_low_reminder`, `expiry_reminder`, `report_published`.
- Handler `POST /api/webhooks/whatsapp`: update `notification_logs.status` (`delivered`/`read`/`failed`) berdasarkan `provider_message_id`.
- Endpoint `retryDlqJob` (khusus `owner`/`admin_branch`): antrekan ulang job dari `job_dlq` & tandai `resolved_at`.

---

### Fase BE-2: KBM, Storage, Reschedule & Rapor PDF (Minggu 7–10)

- **Storage Service (`src/lib/storage.ts`):**
  - `POST /api/uploads/presign`: validasi session + izin + ukuran (`≤ 10 MB` LKPD/tugas, `≤ 5 MB` foto) + allowlist MIME (`application/pdf`, `image/jpeg`, `image/png`, `image/webp`); generate object key aman `tenants/{branchId}/{purpose}/{uuid}.{ext}`; kembalikan presigned PUT URL (berlaku 5 menit).
  - `GET /api/files/[...key]`: validasi kepemilikan cabang/kelas/anak (dan cek `photo_publication` consent bila perlu); verifikasi magic bytes opsional setelah upload; redirect `302` ke presigned GET URL (berlaku 5 menit) dengan `Cache-Control: private, no-store`.
- **Learning Service (`src/features/learning/services.ts`):**
  - CRUD `materials` & `assignments` (sanitasi `questions_json` agar kunci jawaban PG **tidak pernah dikirim** ke client role `student`/`parent`!).
  - `submitAssignment`: simpan jawaban/storage keys; jika `multiple_choice`, auto-grade skor secara deterministik di server.
  - `gradeSubmission`: khusus `tutor` kelas tersebut atau `admin_branch`/`owner`; simpan skor, feedback, dan enqueue notif in-app/WA jika diperlukan.
  - `saveEvaluation` & `awardBadge`: upsert rubrik per `(class_session_id, student_id)`.
- **Reschedule & Makeup Workflow (`src/features/scheduling/reschedule.ts`):**
  - `requestReschedule`: validasi waktu ≥ `branches.reschedule_cutoff_hours` sebelum `starts_at`, hitung jumlah `excused` dalam periode berjalan vs `packages.max_excused_reschedule`.
  - `reviewReschedule`: dalam 1 transaksi, bila `approved` → tandai `attendances` sesi asal `excused` (kembalikan kuota via `reschedule_refund` bila sempat terpotong), tautkan atau buat `class_sessions` baru bertanda `makeup`, dan kirim notif WA jadwal pengganti ke ortu.
- **PDF & Monthly Reports (`src/features/reports/`):**
  - Agregasi otomatis data 1 bulan (`attendance_summary_json`, `assignment_summary_json`, `competency_summary_json`) ke `monthly_reports` berstatus `draft`.
  - Alur `draft` → `reviewed` → `published`. Saat `publish`, enqueue job `pdf-generate` (`@react-pdf/renderer`) untuk render & simpan PDF ke private S3/R2 (`pdf_storage_key`) + enqueue WA pemberitahuan rapor terbit.
  - `GET /api/reports/[id]/pdf` & `GET /api/invoices/[id]/pdf`: cek kepemilikan; stream PDF (dari cache S3/R2 jika sudah ada atau generate *on-demand* untuk invoice).

---

### Fase BE-3: Scale, Retensi, Analitik & UU PDP (Minggu 11–14)

- **Churn Snapshot Engine (`POST /api/cron/churn-snapshot`):** Hitung rule-based skor risiko per siswa aktif setiap malam (≥ 2× `absent` beruntun, kehadiran 30h < 65%, kuota ≤ 1 atau `valid_until` < 7h tanpa invoice renewal, tunggakan > 7h) dan simpan ke `churn_snapshots`.
- **Cross-Branch Analytics Queries (`src/features/reports/analytics.ts`):** Query agregasi SQL terindeks (siap diarahkan ke read-replica PostgreSQL 19 menggunakan `WAIT` bila konsistensi *read-your-writes* dibutuhkan).
- **Promo / Sibling Discount / Referral:** Validasi kode promo di server saat membuat `invoices`, cegah penggunaan ganda lewat unique constraint.
- **UU PDP Anonymization Service (`anonymizeStudentAndParent`):** Khusus `owner` (dengan konfirmasi ulang/2FA):
  - Anonimisasi `full_name`, `nickname`, `email`, `phone_wa`, `address`, hapus objek foto & submission sensitif di S3/R2, revoke QR/PIN, tandai `anonymized_at = now()`, putus sesi login.
  - Pertahankan baris agregat `invoices`, `payments`, `credit_notes`, dan `audit_logs` untuk kepatuhan pajak/audit.
- **2FA Enforcement:** Flag wajib 2FA untuk role `owner` pada endpoint sensitif (`creditNote.approve`, `anonymize`, `export`).

---

## 6. Kontrak Lengkap Server Actions & Route Handlers

### 6.1 Route Handlers

| Endpoint | Method | Auth | Rate Limit | Ringkasan |
| :--- | :--- | :--- | :--- | :--- |
| `/api/auth/[...all]` | `GET`/`POST` | Better Auth | Per IP (10–30/m pada sign-in) | Auth, org, invite, 2FA |
| `/api/kiosk/pair` | `POST` | `owner`/`admin_branch` | — | Pairing perangkat kiosk & set `HttpOnly` token |
| `/api/kiosk/check` | `POST` | `X-Kiosk-Token` / cookie kiosk | 60 req/m; 20 gagal/m | Check-in / check-out QR atau PIN |
| `/api/webhooks/payment` | `POST` | HMAC / callback token | — | Settlement idempoten invoice & kuota |
| `/api/webhooks/whatsapp` | `POST` | Secret/HMAC provider | — | Status delivery WA |
| `/api/uploads/presign` | `POST` | Session + RBAC | 30 req/m per user | Presigned PUT URL S3/R2 |
| `/api/files/[...key]` | `GET` | Session + ownership check | — | Redirect presigned GET (5 mnt) |
| `/api/invoices/[id]/pdf` | `GET` | Session (`owner`/`admin`/`parent` pemilik) | — | Unduh PDF invoice/kwitansi |
| `/api/reports/[id]/pdf` | `GET` | Session (`owner`/`admin`/`tutor` kelas/`parent` pemilik) | — | Unduh PDF rapor published |
| `/api/cron/billing-reminders` | `POST` | `Bearer CRON_SECRET` | — | Enqueue reminder H-7/H-3/H-1 |
| `/api/cron/expire-invoices` | `POST` | `Bearer CRON_SECRET` | — | Expire invoice & masa aktif paket |
| `/api/cron/churn-snapshot` | `POST` | `Bearer CRON_SECRET` | — | Hitung ulang skor risiko churn |
| `/api/health` | `GET` | Publik | — | Readiness check app + DB |

### 6.2 Format Standar Response Server Action
```ts
export type ActionResult<T = void> =
  | { ok: true; data: T }
  | {
      ok: false;
      error: {
        code: string;
        message: string;
        fieldErrors?: Record<string, string[]>;
        requestId: string;
      };
    };
```

### 6.3 Daftar Server Actions Inti per Feature
- **Leads:** `createPublicLead`, `updateLeadStatus`, `scheduleTrial`, `submitTrialObservation`, `convertLeadToStudent`
- **Students & Enrollment:** `createStudent`, `updateStudent`, `rotateStudentQr`, `setStudentKioskPin`, `updateConsent`, `createEnrollment`, `adjustQuotaLedger`
- **Scheduling:** `createClassGroup`, `addStudentToGroup`, `generateRecurringSessions`, `updateSession`, `assignSubstituteTutor`, `cancelSession`, `requestReschedule`, `reviewReschedule`
- **Attendance:** `recordAttendance`, `correctAttendance`, `saveSessionNote`
- **Learning:** `createMaterial`, `createAssignment`, `submitAssignment`, `gradeSubmission`, `saveEvaluation`, `awardBadge`
- **Billing:** `createInvoice`, `issuePaymentLink`, `recordManualPayment`, `voidInvoice`, `requestCreditNote`, `reviewCreditNote`
- **Reports & Settings:** `generateMonthlyReports`, `saveReportNarrative`, `publishReport`, `retryDlqJob`, `upsertBranch`, `upsertRoom`, `upsertPackage`, `upsertHoliday`, `revokeKioskDevice`

---

## 7. Background Worker, Queue, DLQ & Cron Jobs

Proses worker dijalankan terpisah di `src/workers/index.ts` (service container mandiri dengan graceful shutdown `SIGTERM`/`SIGINT`).

| Nama Queue Job | Trigger | Retry & Backoff | Idempotency / Singleton Key | Jika Gagal Habis |
| :--- | :--- | :--- | :--- | :--- |
| `wa-send` | Check-in/out, trial, invoice, payment, rapor, reminder | 5× (`15s`, `1m`, `5m`, `15m`, `1j`) | `notificationLogId` | Insert `job_dlq`, status `dead_letter` |
| `email-send` | Verifikasi, reset password, undangan staf | 4× eksponensial | `eventRef` | Insert `job_dlq` |
| `pdf-generate-report` | Saat `publishReport` | 3× (`10s`, `30s`, `2m`) | `report:{reportId}:v{n}` | Insert `job_dlq` + alert ops |
| `billing-reminder-fanout` | Cron harian `08:00 WIB` | 3× | `reminder:{date}` | Alert ops |
| `expire-invoices` | Cron tiap jam | 3× | `expire:{YYYYMMDDHH}` | Alert ops |
| `churn-snapshot` | Cron harian `02:00 WIB` | 2× | `churn:{date}` | Alert ops |

> **Catatan transaksional:** Saat men-dispatch notifikasi penting (seperti *check-in* atau *payment received*), selalu simpan baris `notification_logs` (`status: 'queued'`) di dalam transaksi DB yang sama agar bila proses worker sedang restart, *reconciler* ringan dapat memindai ulang baris `queued` berumur > 2 menit.

---

## 8. Keamanan, Rate Limiting, Audit & Error Handling

### 8.1 Pemetaan Error Terstandar (`src/lib/errors.ts`)
- `ZodError` → `400` (`VALIDATION_ERROR` + `fieldErrors`)
- Unauthenticated → `401` (`UNAUTHORIZED`)
- HMAC webhook gagal → `401` (`INVALID_SIGNATURE`)
- RBAC ditolak / beda ownership → `403` (`FORBIDDEN_RESOURCE`)
- Resource tidak ditemukan / beda cabang → `404` (`NOT_FOUND`)
- PostgreSQL `23505` (unique) / `23P01` (exclusion bentrok jadwal) / state transition ilegal → `409` (`CONFLICT` / `SCHEDULE_CONFLICT`)
- Aturan bisnis ditolak (kuota izin habis, refund > paid, cutoff terlewat) → `422` (`UNPROCESSABLE_RULE`)
- Rate limit tercapai → `429` (`RATE_LIMITED`)
- Error tak terduga → `500` (`INTERNAL_ERROR`, **stack trace hanya di log server/Sentry**)

### 8.2 Rate Limiting
Gunakan rate limiter berbasis Postgres/Redis (hindari in-memory bila deploy multi-instance):
- `/api/auth/sign-in`: 10 req / menit per IP+email
- `/api/kiosk/check`: 60 req / menit per device; blokir sementara 5 menit setelah 20 gagal berturut-turut
- `createPublicLead`: 5 req / 10 menit per IP

### 8.3 Kebijakan Audit Log Wajib
Setiap mutasi berikut **wajib** memanggil `writeAuditLog(tx, ...)` dalam transaksi yang sama:
- `attendance.correct`, `quota.adjust`, `schedule.substitute`, `schedule.cancel`, `invoice.void`, `payment.manual_verify`, `credit_note.approve`, `credit_note.reject`, `student.rotate_qr`, `student.reset_pin`, `kiosk.pair`, `kiosk.revoke`, `member.role_change`, `student.anonymize`, `report.publish`, `data.export`.

---

## 9. Observability, Backup/DR & Pipeline Deployment

### 9.1 Logging (`pino`)
Format JSON terstruktur dengan field wajib: `timestamp`, `level`, `service` (`web` | `worker`), `requestId`, `branchId`, `userId`, `durationMs`.
Konfigurasi `redact` wajib untuk path: `*.password`, `*.pin`, `*.token`, `*.authorization`, `*.cookie`, `*.parent_wa`, `*.phone_wa`, `req.headers.cookie`, `req.headers.authorization`.

### 9.2 Backup & Disaster Recovery (PostgreSQL 19)
- Full backup harian otomatis + continuous WAL archiving (**PITR**).
- Target: **RPO ≤ 15 menit**, **RTO ≤ 2 jam**.
- Uji *restore* ke database terisolasi setiap kuartal (termasuk verifikasi integritas `SUM(quota_ledgers.delta_sessions) = enrollments.cached_remaining_sessions`).

### 9.3 Urutan CI/CD & Migrasi Aman (*Expand-Contract*)
1. **CI Pipeline:** `npm ci` → `tsc --noEmit` → `eslint` → `drizzle-kit check` → Unit test → Integration test (service container `postgres:19`) → `next build` → Playwright E2E smoke test.
2. **Staging Deploy:** Jalankan `drizzle-kit migrate` sebelum rollover container baru; verifikasi `/api/health`.
3. **Production Deploy:** Zero-downtime rolling update untuk container `web` dan `worker` (`graceful shutdown` minimal 30 detik agar job WA yang sedang berjalan selesai bersih).

---

## 10. Strategi Testing Backend

| Jenis Uji | Infrastruktur | Skenario Kritis Wajib Lulus |
| :--- | :--- | :--- |
| **Unit Tests** | Vitest | Validasi Zod 4, state machine guards (`paid` → `expired` ditolak), generator jadwal melewati `holidays`, perhitungan prorata `credit_note`, normalisasi WA E.164, HMAC verification. |
| **Integration Tests (Concurrency & Idempotency)** | Vitest + `postgres:19` (Testcontainers/Docker) | 1. Kirim ulang payload webhook sukses **3× berurutan & 3× paralel** → tepat 1 `payment` & 1 entri `+N` di `quota_ledgers`.<br>2. Dua proses paralel memotong kuota `enrollment` yang sama → saldo akhir akurat (`FOR UPDATE`).<br>3. Dua insert paralel sesi di ruangan/tentor sama → tepat 1 sukses & 1 error `23P01` (`409`).<br>4. Koreksi absensi → menghasilkan entri reversal ledger + baris `audit_logs`.<br>5. Upaya `UPDATE`/`DELETE` langsung pada `audit_logs` & `quota_ledgers` dengan `app_user` → ditolak Postgres. |
| **RBAC / IDOR Security Tests** | Vitest | Matriks negatif lengkap: `tutor` akses billing/creditNote/read_pii (`403`); `parent A` akses data/invoice/rapor anak `parent B` (`403`/`404`); `admin_branch 1` akses data `branch 2` (`403`); webhook signature invalid (`401`). |
| **Worker & Resilience Tests** | Vitest | Simulasi WA gateway return `500` terus-menerus → job berpindah ke `job_dlq` & absensi tetap `200 OK`; panggil `retryDlqJob` saat mock WA pulih → terkirim & `resolved_at` terisi. |

---

## 11. Checklist Definition of Done (DoD) Backend

- [ ] Seluruh skema tabel, enum, foreign key, unique index, partial index, dan constraint `EXCLUDE USING gist` termigrasi bersih pada **PostgreSQL 19.0**.
- [ ] Seluruh validasi input Server Actions, Route Handlers, webhook, dan env vars menggunakan **Zod 4**.
- [ ] Tidak ada operasi mutasi kuota/pembayaran di luar `db.transaction()` + `FOR UPDATE` row lock + `idempotency_key`.
- [ ] Setiap endpoint/action privat memanggil helper `src/lib/dal.ts` (tidak hanya mengandalkan `proxy.ts`).
- [ ] Role DB aplikasi tidak memiliki hak `UPDATE`/`DELETE` pada `quota_ledgers` dan `audit_logs`.
- [ ] Rekonsiliasi `SELECT enrollment_id FROM enrollments e WHERE cached_remaining_sessions <> COALESCE((SELECT SUM(delta_sessions) FROM quota_ledgers q WHERE q.enrollment_id = e.id), 0)` mengembalikan **0 baris**.
- [ ] Webhook pembayaran invalid signature mengembalikan `401`; webhook duplikat 3× (paralel maupun berurutan) menghasilkan tepat 1 top-up kuota.
- [ ] Tes negatif RBAC/IDOR lulus 100%, log `pino` ter-redaction, dan tidak ada secret/PII di repo maupun output log.
- [ ] `tsc --noEmit`, `eslint`, `drizzle-kit check`, suite Vitest unit/integration, dan `next build` lulus di CI.
