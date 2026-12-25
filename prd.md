# Product Requirements Document (PRD)
## Sistem Manajemen Bimbel Anak-Anak (BimbelKids OS)

- **Versi:** 2.0 (Spesifikasi Produk & Arsitektur Teknis Lengkap)
- **Status:** Siap Implementasi (Review Produk, UI/UX, & Engineering)
- **Terakhir Diperbarui:** 25 Desember 2026
- **Target Pengguna:** Pemilik Bimbel (*Owner*), Admin Cabang/Operasional, Tentor/Pengajar, Orang Tua/Wali, Siswa Anak-Anak (PAUD/TK–SMP)
- **Model Bisnis Target:** SaaS Multi-Tenant / Langganan Bulanan atau Tahunan per Cabang / Bimbel
- **Primary Tech Stack:** Next.js `16.5.3` · React `19.3.1` · PostgreSQL `19.0` · Tailwind CSS `4.3.5` · shadcn/ui (`shadcn` `4.24.1`) · Better Auth `1.7.32` · Drizzle ORM `0.45.4`

---

## Daftar Isi

1. [Ringkasan Eksekutif & Latar Belakang](#1-ringkasan-eksekutif--latar-belakang)
2. [Glosarium Domain](#2-glosarium-domain)
3. [Scope (In-Scope & Out-of-Scope)](#3-scope-in-scope--out-of-scope)
4. [Personas, User Journey & Matriks RBAC](#4-personas-user-journey--matriks-rbac)
5. [Tech Stack & Arsitektur Sistem](#5-tech-stack--arsitektur-sistem)
6. [Functional Requirements (Kebutuhan Fungsional)](#6-functional-requirements-kebutuhan-fungsional)
7. [State Machine & Siklus Hidup Entitas](#7-state-machine--siklus-hidup-entitas)
8. [Desain Database (PostgreSQL 19 + Drizzle ORM)](#8-desain-database-postgresql-19--drizzle-orm)
9. [Desain API, Server Actions & Webhook Contract](#9-desain-api-server-actions--webhook-contract)
10. [Arsitektur Halaman (Sitemap) & Pedoman UI/UX](#10-arsitektur-halaman-sitemap--pedoman-uiux)
11. [Alur Kritis & Edge Cases](#11-alur-kritis--edge-cases)
12. [Non-Functional Requirements, Keamanan & Kepatuhan (UU PDP)](#12-non-functional-requirements-keamanan--kepatuhan-uu-pdp)
13. [Strategi Testing & Quality Gates](#13-strategi-testing--quality-gates)
14. [Konfigurasi Environment & Deployment](#14-konfigurasi-environment--deployment)
15. [Rencana Rilis (Phased Rollout) & Mitigasi Risiko](#15-rencana-rilis-phased-rollout--mitigasi-risiko)
16. [Acceptance Criteria / Definition of Done (DoD)](#16-acceptance-criteria--definition-of-done-dod)

---

## 1. Ringkasan Eksekutif & Latar Belakang

### 1.1 Masalah yang Diselesaikan
Banyak bimbel anak-anak lokal (calistung, baca-tulis-hitung, bahasa Inggris anak, SD/SMP reguler) masih mengandalkan pencatatan terpisah—WhatsApp manual, *spreadsheet*, buku kas kertas, dan foto tugas di grup chat—yang memicu:
- Salah hitung kuota pertemuan dan sengketa tagihan dengan orang tua.
- Kurangnya visibilitas keamanan anak (tidak ada bukti *check-in*/*check-out* real-time saat anak tiba dan dijemput).
- Beban administrasi tinggi saat rekap nilai, jadwal *reschedule*, penggantian tentor, dan penagihan ulang.
- *Churn* siswa tinggi karena laporan perkembangan anak tidak terstruktur dan terlambat sampai ke orang tua.
- Risiko kebocoran data pribadi anak (foto, nomor telepon, alamat) karena tersebar di perangkat pribadi admin/tentor.

### 1.2 Tujuan Produk
Menyediakan platform manajemen bimbel *end-to-end* yang menyatukan seluruh operasional bimbel dalam satu sumber kebenaran (*single source of truth*), mencakup:
1. **Lead & Trial** (akuisisi calon siswa hingga observasi kelas uji coba)
2. **Onboarding & Placement** (registrasi keluarga, pemilihan paket, penempatan level & kelas)
3. **Penjadwalan & Absensi** (jadwal rutin, *reschedule*, *makeup class*, QR/PIN *kiosk*, notifikasi WA)
4. **KBM & Evaluasi** (materi/LKPD, kuis/tugas, unggah foto/PDF, rubrik nilai, *behavior tag*)
5. **Billing & Kuota** (ledger kuota immutable, invoice otomatis, payment gateway QRIS/VA/e-wallet, webhook idempoten, *credit note*/*refund*)
6. **Laporan & Retensi** (rapor mini PDF bulanan, pengingat H-7/H-3/H-1, deteksi risiko *churn*)

### 1.3 Metrik Keberhasilan (Success Metrics / KPI)

| Kategori | Metrik | Target | Cara Ukur |
| :--- | :--- | :--- | :--- |
| **Adopsi Operasional** | Sesi kelas dengan absensi & evaluasi terisi < 24 jam | ≥ 90% | Rasio `class_sessions` berstatus `completed` dengan `evaluations` |
| **Keandalan Notifikasi** | Notifikasi *check-in*/*check-out* terkirim ke WA/in-app < 60 detik | ≥ 98% | `notification_logs.sent_at - attendances.event_at` |
| **Akurasi Billing** | Kasus *double credit* kuota akibat webhook duplikat | 0 kasus | Rekonsiliasi `payments` vs `quota_ledgers` + uji idempotensi |
| **Kecepatan Admin** | Waktu rata-rata rekap & penerbitan rapor bulanan per siswa | < 2 menit | Telemetri alur publish rapor |
| **Retensi Siswa** | Peningkatan *renewal rate* paket dibanding pencatatan manual | ≥ +15% | Perbandingan cohort 3–6 bulan |
| **Stabilitas Sistem** | Uptime pada jam operasional bimbel (07.00–21.00 WIB) | ≥ 99,5% | Synthetic monitoring `/api/health` |

---

## 2. Glosarium Domain

| Istilah | Definisi |
| :--- | :--- |
| **Branch (Cabang)** | Unit operasional fisik bimbel. Pada Better Auth dipetakan sebagai `organization`. |
| **Parent-Managed Profile** | Profil siswa anak usia dini (PAUD/TK/SD awal) yang dikelola penuh oleh akun orang tua tanpa kewajiban email/password mandiri. |
| **Session Quota** | Paket berbasis jumlah pertemuan (mis. 8 sesi atau 12 sesi) dengan masa berlaku tertentu. |
| **Recurring Term** | Paket kelas rutin per periode kalender (bulanan/triwulanan/semester). |
| **Carry-Over** | Sisa kuota pertemuan yang boleh dipindahkan ke periode berikutnya sesuai aturan paket. |
| **Makeup Class** | Sesi pengganti akibat izin resmi atau kelas yang dibatalkan oleh pihak bimbel. |
| **Quota Ledger** | Buku besar *append-only* pencatat setiap penambahan (`+`) dan pengurangan (`-`) kuota sesi siswa. Saldo dihitung dari jumlah entri ledger, bukan menimpa angka langsung. |
| **LKPD** | Lembar Kerja Peserta Didik (PDF/gambar) yang dibagikan tentor per sesi atau level. |
| **Credit Note** | Dokumen kredit/penyesuaian finansial terpisah dari invoice awal untuk *refund*, *prorata* pindah paket, atau kompensasi. |
| **Kiosk Mode** | Mode tablet/layar depan cabang untuk *check-in*/*check-out* cepat anak dengan scan QR atau PIN 4–6 digit. |
| **DLQ (Dead-Letter Queue)** | Antrean penampung job gagal (WA/webhook/PDF) setelah batas *retry* habis agar dapat diperiksa & diproses ulang oleh admin/ops. |
| **UU PDP** | Undang-Undang No. 27 Tahun 2022 tentang Pelindungan Data Pribadi di Indonesia. |

---

## 3. Scope (In-Scope & Out-of-Scope)

### 3.1 In-Scope (MVP + V1 + Foundation Scale)
- **Multi-Branch & RBAC:** Isolasi data antar cabang berbasis Better Auth `organization` + peran `owner`, `admin_branch`, `tutor`, `parent`, `student`.
- **Master Data:** Cabang, ruangan, program/mapel, level, paket belajar, jam operasional, hari libur nasional/cabang.
- **Lead, Trial & Onboarding:** *Lead capture*, penjadwalan *trial*, form observasi tentor, *placement*, konversi menjadi `parent` + `student` + `enrollment`.
- **Paket, Kuota & Ledger:** `session_quota`, `recurring_term`, `annual_subscription`, aturan masa aktif, batas *carry-over*, ledger kuota *immutable*.
- **Penjadwalan, Reschedule & Absensi:** Generator jadwal rutin, deteksi bentrok ruang/tentor, *check-in*/*check-out* (QR/PIN kiosk & input tentor), *substitute tutor*, *reschedule*/*makeup class*, notifikasi WA & in-app.
- **Pembelajaran & Evaluasi:** Repositori LKPD/materi, tugas (PG, esai singkat, unggah foto/PDF dengan preview), penilaian rubrik, *behavior tag*, *badge* sederhana anak.
- **Billing, Payment Gateway & Rekonsiliasi:** Invoice otomatis/manual, integrasi payment aggregator (QRIS, VA, e-wallet), *webhook* idempoten + verifikasi HMAC signature, `credit_note`/*refund* parsial & penuh, kwitansi PDF.
- **Laporan, Notifikasi & Retensi:** Rapor mini bulanan PDF, pengingat H-7/H-3/H-1 kuota ≤ 2 sesi atau `valid_until` hampir habis, daftar siswa berisiko *churn*, audit log *append-only*.
- **Privasi Anak & Persetujuan:** Consent orang tua untuk pemrosesan data anak & publikasi dokumentasi kegiatan (UU PDP).

### 3.2 Out-of-Scope (Fase Lanjutan / Tidak Termasuk Versi Ini)
- Aplikasi *mobile native* (iOS/Android) dengan *gamification* 3D berat (untuk fase ini gunakan **Responsive Web App / PWA-ready**).
- *Live streaming* video kelas bawaan (bisa menyimpan tautan Zoom/Google Meet eksternal jika kelas *hybrid*).
- Sistem akuntansi penuh (*double-entry general ledger*, neraca pajak multi-entitas, e-Faktur otomatis).
- Payroll gaji tentor kompleks dengan PPh 21 otomatis (hanya menyediakan ekspor rekap jam mengajar tentor).
- Integrasi resmi Dapodik/EMIS pemerintah.
- *Marketplace* kursus lintas merek bimbel.

---

## 4. Personas, User Journey & Matriks RBAC

### 4.1 Personas Utama

| Persona | Konteks Penggunaan | Kebutuhan Utama | Pain Point yang Dihindari |
| :--- | :--- | :--- | :--- |
| **Owner Bimbel** | Desktop/tablet, mengelola 1–5 cabang | Ringkasan pendapatan, okupansi kelas, retensi/churn, kontrol penuh refund & audit | Laporan terlambat, kebocoran kuota, data tersebar |
| **Admin Cabang** | Desktop front-desk sepanjang hari operasional | Konversi lead, penjadwalan tanpa bentrok, approval *reschedule*, pantau tunggakan & WA | Input berulang, salah potong sesi, lupa follow-up H-7 |
| **Tentor / Pengajar** | Smartphone/tablet di ruang kelas | Lihat jadwal hari ini, absen 1-tap, bagi LKPD, nilai cepat & catatan anak | UI rumit saat sedang mengajar banyak anak |
| **Orang Tua / Wali** | Smartphone (mobile-first) | Bukti anak tiba/pulang real-time, bayar QRIS/VA mudah, pantau rapor & sisa sesi | Cemas keamanan anak, bingung sisa kuota, lupa jatuh tempo |
| **Siswa (Anak)** | Tablet kiosk / HP orang tua | Scan QR/PIN, lihat jadwal & tugas sederhana, unggah foto jawaban, lihat *badge* | Form login rumit, tampilan penuh teks teknis |

### 4.2 Matriks RBAC Granular

Keterangan: `C` = Create, `R` = Read, `U` = Update, `D` = Delete/Void, `A` = Approve, `E` = Export. Scope: `(All)` = semua cabang, `(Branch)` = cabang aktif saja, `(Assigned)` = kelas/siswa yang diajar, `(Family)` = anak sendiri, `(Self)` = diri sendiri.

| Resource / Modul | `owner` | `admin_branch` | `tutor` | `parent` | `student` |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Branch & Pengaturan Cabang** | CRUD (All) | R (Branch) | R (Branch) | — | — |
| **Staf, Role & Undangan** | CRUD (All) | R (Branch) | — | — | — |
| **Master Program, Level, Paket, Ruang** | CRUD (All) | CRU (Branch) | R (Branch) | R (Publik/Aktif) | — |
| **Lead & Trial Class** | CRUD (All) | CRUD (Branch) | R/U observasi (Assigned) | — | — |
| **Profil Orang Tua & Siswa** | CRUD (All) | CRUD (Branch) | R minimal* (Assigned) | R/U terbatas (Family) | R (Self) |
| **Consent Publikasi Foto Anak** | R (All) | R (Branch) | R status saja (Assigned) | CRU (Family) | — |
| **Enrollment & Quota Ledger** | CRU (All) | CRU (Branch) | R sisa kuota (Assigned) | R (Family) | R jumlah saja (Self) |
| **Class Group & Jadwal Sesi** | CRUD (All) | CRUD (Branch) | R (Assigned) | R (Family) | R (Self) |
| **Absensi & Check-in/Check-out** | CRUA (All) | CRU (Branch) | CRU sesi aktif (Assigned) | R (Family) | C via Kiosk QR/PIN |
| **Reschedule / Makeup Request** | RA (All) | RA (Branch) | C izin/R (Assigned) | C/R/D pending (Family) | — |
| **Materi / LKPD & Tugas** | CRUD (All) | CRUD (Branch) | CRUD (Assigned) | R (Family) | R (Self) |
| **Submission Tugas** | R (All) | R (Branch) | R/U nilai (Assigned) | C/R (Family) | C/R (Self) |
| **Evaluasi & Behavior Tag** | R/U (All) | R (Branch) | CRU (Assigned) | R (Family) | R badge/skor ramah (Self) |
| **Invoice & Payments** | CRUDE (All) | CRU non-refund (Branch) | — (**403**) | R/bayar (Family) | — (**403**) |
| **Credit Note / Refund** | CRUA (All) | Ajukan saja (Branch) | — (**403**) | R milik sendiri (Family) | — (**403**) |
| **Rapor Mini Bulanan (PDF)** | CRUAE (All) | CRUE (Branch) | CRU draft (Assigned) | R/E published (Family) | — |
| **Notification Logs & DLQ** | R/Retry (All) | R/Retry (Branch) | — | — | — |
| **Audit Logs** | R/E (All, *immutable*) | R (Branch) | — | — | — |

*\*Catatan privasi: `tutor` hanya melihat nama panggilan/lengkap anak, jenjang, catatan alergi/belajar yang relevan, dan **tidak** melihat nomor telepon/email pribadi orang tua, alamat rumah lengkap, maupun data finansial.*

---

## 5. Tech Stack & Arsitektur Sistem

### 5.1 Versi Tech Stack Terbaru (Verified — Desember 2026)

| Lapisan | Teknologi | Versi Target | Catatan Teknis & Alasan Pemilihan |
| :--- | :--- | :--- | :--- |
| **Runtime** | Node.js | `22 LTS` / `24 LTS` | Stabil untuk produksi, dukungan native `crypto` & Fetch API |
| **Full-Stack Framework** | **Next.js** (App Router) | **`16.5.3`** (latest) | Turbopack default, React Server Components, Server Actions, Route Handlers, `proxy.ts` (pengganti `middleware.ts`), `cacheComponents: true` |
| **UI Library** | **React** / `react-dom` | **`19.3.1`** (latest) | Dukungan penuh `useActionState`, `useOptimistic`, `use()`, React Compiler compatibility |
| **Bahasa** | TypeScript | `5.x` (`strict: true`) | *End-to-end type safety* dari skema DB → validasi → API → UI |
| **Database** | **PostgreSQL** | **`19.0`** (latest) | Integritas transaksional ACID, `REPACK (CONCURRENTLY)`, `pg_plan_advice`, `WAIT` standby read-your-writes, parallel autovacuum index, partial/unique indexes |
| **ORM & Migrasi** | **Drizzle ORM** / **Drizzle Kit** | **`0.45.4`** / **`0.31.11`** (stable latest)* | Query SQL-like ringan tanpa overhead runtime besar, transaksi & `FOR UPDATE` row-locking, migrasi SQL deterministik *(drizzle-orm v1.0 masih pada lini RC)* |
| **Driver PostgreSQL** | `pg` (`node-postgres`) | latest | Mendukung connection pooling standar, `db.transaction`, `SET LOCAL`, dan kompatibel dengan PgBouncer/managed Postgres |
| **Validasi Skema** | **Zod** | **`4.6.7`** (latest) | Validasi tunggal untuk form client, Server Actions, API Route Handlers, webhook payload, dan env vars |
| **Autentikasi & RBAC** | **Better Auth** + `@better-auth/drizzle-adapter` | **`1.7.32`** (latest) | Self-hosted (data tetap di Postgres sendiri), plugin `organization` untuk multi-cabang, `createAccessControl` RBAC, `nextCookies`, `twoFactor` (opsional Owner) |
| **Styling** | **Tailwind CSS** + `@tailwindcss/postcss` | **`4.3.5`** (latest) | Engine v4 CSS-first (`@import "tailwindcss";` & `@theme`), tanpa `tailwind.config.ts`, build sangat cepat |
| **Komponen UI** | **shadcn/ui** (CLI **`shadcn`**) | **`4.24.1`** (latest) | Source-code komponen langsung di repo (`components/ui`), `style: "base-nova"`, `tailwind.config: ""`, aksesibel (Base UI/Radix primitives). *Paket lama `shadcn-ui` sudah deprecated* |
| **Form & Tabel** | React Hook Form / TanStack Table | latest | State form kompleks + data table dengan sorting/filter/pagination server-side |
| **Icons & Charts** | `lucide-react` & Recharts | latest | Standar ekosistem shadcn/ui (`chart` component) |
| **File Storage** | S3-compatible (Cloudflare R2 / MinIO / AWS S3) | SDK v3 | Private bucket, *presigned URL* upload/download untuk LKPD, foto tugas, avatar anak |
| **Queue / Async Worker** | BullMQ + Redis **atau** pg-boss (PostgreSQL-backed) | latest | Direkomendasikan **pg-boss** (MVP hemat infra di atas Postgres) atau **BullMQ + Redis** (skala tinggi) untuk dispatch WA, webhook async, PDF rapor, reminder H-7 |
| **PDF Generator** | `@react-pdf/renderer` (atau Playwright headless untuk layout kompleks) | latest | Render rapor mini bulanan & invoice/kwitansi PDF deterministik di server |
| **Payment Aggregator** | Adapter Pattern (Midtrans / Xendit) | API terbaru | Mendukung QRIS, Virtual Account, E-Wallet, HMAC/callback token verification |
| **WhatsApp Gateway** | Adapter Pattern (WhatsApp Cloud API Meta / provider lokal resmi) | API terbaru | Template pesan terverifikasi (utility/notification), retry + status callback |
| **Email (Transaksional)** | Resend / SMTP provider | latest | Reset password, undangan staf, kirim invoice/rapor cadangan |
| **Testing** | Vitest + Playwright | latest | Unit/integration test (DB riil via Testcontainers/Docker) + E2E browser |

### 5.2 Diagram Arsitektur Sistem

```mermaid
flowchart TD
    subgraph Client["Klien (Browser / PWA / Tablet Kiosk)"]
        WEB_ADMIN["Owner & Admin Dashboard"]
        WEB_TUTOR["Tentor Mobile Web"]
        WEB_PARENT["Portal Orang Tua (Mobile-First)"]
        WEB_KIOSK["Tablet Kiosk QR / PIN"]
    end

    subgraph Edge["Next.js 16.5.3 App Router"]
        PROXY["proxy.ts (Optimistic Cookie Redirect)"]
        RSC["Server Components & Server Actions"]
        API_AUTH["/api/auth/[...all] (Better Auth 1.7.32)"]
        API_WH["/api/webhooks/* (Payment & WA)"]
        API_OPS["/api/kiosk/*, /api/uploads/*, /api/reports/*"]
    end

    subgraph Domain["Service & Data Access Layer (DAL)"]
        AUTHZ["RBAC Guard (Better Auth Access Control)"]
        SVC["Domain Services (Billing, Quota, Attendance, Schedule)"]
        ORM["Drizzle ORM 0.45.4"]
    end

    subgraph Data["Infrastruktur Data & Async"]
        PG[("PostgreSQL 19.0 (Primary DB + Ledger + Audit)")]
        QUEUE["Job Queue Worker (pg-boss / BullMQ)"]
        DLQ["Dead-Letter Queue (Admin Retry)"]
        S3[("Object Storage (R2 / S3 Private Bucket)")]
    end

    subgraph Ext["Integrasi Eksternal"]
        PAY["Payment Aggregator (QRIS / VA / E-Wallet)"]
        WA["WhatsApp Business Gateway"]
        MAIL["Email Provider (Resend / SMTP)"]
    end

    Client --> PROXY
    PROXY --> RSC
    PROXY --> API_OPS
    Client --> API_AUTH
    PAY -- "Signed Webhook (HMAC)" --> API_WH
    WA -- "Delivery Status" --> API_WH

    RSC --> AUTHZ
    API_OPS --> AUTHZ
    API_AUTH --> ORM
    API_WH --> QUEUE
    API_WH --> SVC

    AUTHZ --> SVC
    SVC --> ORM
    ORM --> PG
    SVC --> S3
    SVC --> QUEUE

    QUEUE --> WA
    QUEUE --> MAIL
    QUEUE --> S3
    QUEUE -- "Max Retry Exceeded" --> DLQ
    SVC --> PAY
```

### 5.3 Struktur Direktori Proyek (Feature-Sliced App Router)

```text
bimbelkids/
├── proxy.ts                          # Next.js 16 request proxy (optimistic session cookie check)
├── next.config.ts                    # cacheComponents: true, images config, security headers
├── drizzle.config.ts                 # Konfigurasi Drizzle Kit (dialect: "postgresql")
├── components.json                   # Konfigurasi shadcn/ui CLI v4 (base-nova, Tailwind v4)
├── package.json
├── src/
│   ├── app/
│   │   ├── globals.css               # Tailwind CSS v4 (@import "tailwindcss", @theme tokens)
│   │   ├── layout.tsx
│   │   ├── (public)/                 # Landing page, form lead publik, daftar trial
│   │   ├── (auth)/                   # Sign-in, sign-up ortu, forgot-password, accept-invite
│   │   ├── (app)/                    # Layout terproteksi (redirect via proxy.ts + verify di RSC)
│   │   │   ├── dashboard/            # Owner & Admin cabang
│   │   │   ├── leads/                # Pipeline lead & observasi trial
│   │   │   ├── students/             # Profil siswa, ortu, enrollment, ledger kuota
│   │   │   ├── schedules/            # Kalender rutin, bentrok, reschedule, makeup
│   │   │   ├── attendance/           # Rekap & koreksi absensi + audit
│   │   │   ├── learning/             # Materi/LKPD, bank tugas, rubrik penilaian
│   │   │   ├── billing/              # Invoice, pembayaran, credit note/refund
│   │   │   ├── reports/              # Rapor mini bulanan & analytics retensi/churn
│   │   │   ├── settings/             # Cabang, ruangan, program, paket, staf, DLQ, audit log
│   │   │   ├── tutor/                # Tampilan ringkas mobile-first khusus Tentor
│   │   │   ├── parent/               # Portal Orang Tua (multi-anak, bayar, rapor, consent)
│   │   │   └── student/              # Portal belajar terbatas anak
│   │   ├── kiosk/[branchSlug]/       # Mode kiosk tablet QR/PIN check-in & check-out
│   │   └── api/
│   │       ├── auth/[...all]/route.ts
│   │       ├── webhooks/
│   │       │   ├── payment/route.ts
│   │       │   └── whatsapp/route.ts
│   │       ├── kiosk/check/route.ts
│   │       ├── uploads/presign/route.ts
│   │       ├── reports/[id]/pdf/route.ts
│   │       ├── invoices/[id]/pdf/route.ts
│   │       ├── cron/
│   │       │   ├── billing-reminders/route.ts
│   │       │   ├── expire-invoices/route.ts
│   │       │   └── churn-snapshot/route.ts
│   │       └── health/route.ts
│   ├── components/
│   │   ├── ui/                       # Komponen hasil `npx shadcn@latest add ...`
│   │   ├── layout/                   # Sidebar, mobile bottom-nav, branch switcher
│   │   └── shared/                   # DataTable, FileUploader, QrScanner, ConfirmDialog
│   ├── features/                     # Modul domain (actions.ts, queries.ts, schemas.ts, components/)
│   │   ├── leads/
│   │   ├── students/
│   │   ├── enrollment/
│   │   ├── scheduling/
│   │   ├── attendance/
│   │   ├── learning/
│   │   ├── billing/
│   │   ├── reports/
│   │   └── notifications/
│   ├── db/
│   │   ├── index.ts                  # Pool `pg` + instance `drizzle(pool, { schema })`
│   │   ├── schema/
│   │   │   ├── index.ts
│   │   │   ├── auth.ts               # Tabel Better Auth (user, session, account, organization, member, invitation)
│   │   │   ├── enums.ts              # pgEnum terpusat
│   │   │   ├── master.ts             # branches, rooms, programs, levels, packages, holidays
│   │   │   ├── crm.ts                # leads, trial_sessions, trial_observations
│   │   │   ├── family.ts             # parent_profiles, students, parent_student_links, consents
│   │   │   ├── enrollment.ts         # enrollments, quota_ledgers
│   │   │   ├── scheduling.ts         # class_groups, class_group_students, class_sessions, attendances, reschedule_requests
│   │   │   ├── learning.ts           # materials, assignments, submissions, evaluations, student_badges
│   │   │   ├── billing.ts            # invoices, invoice_items, payments, webhook_events, credit_notes
│   │   │   └── system.ts             # monthly_reports, notification_logs, job_dlq, audit_logs
│   │   ├── migrations/               # File migrasi SQL hasil `drizzle-kit generate`
│   │   └── seed.ts                   # Seeder idempoten untuk dev/staging
│   ├── lib/
│   │   ├── auth.ts                   # Server instance Better Auth + Drizzle adapter + Organization RBAC
│   │   ├── auth-client.ts            # Client SDK (`createAuthClient` + organizationClient)
│   │   ├── permissions.ts            # Definisi `createAccessControl` & role statements
│   │   ├── dal.ts                    # Helper wajib: `requireSession()`, `requirePermission()`, `getActiveBranch()`
│   │   ├── env.ts                    # Validasi environment variables dengan Zod 4
│   │   ├── storage.ts                # S3/R2 presigned URL helper
│   │   ├── crypto.ts                 # HMAC verify, hash PIN kiosk (argon2/scrypt), QR token signing
│   │   └── providers/
│   │       ├── payment/              # Interface PaymentProvider + adapter Midtrans/Xendit/Mock
│   │       └── whatsapp/             # Interface WhatsAppProvider + adapter Cloud API/Mock
│   └── workers/
│       └── index.ts                  # Worker async (WA dispatch, PDF gen, webhook processing, reminder)
└── tests/
    ├── unit/
    ├── integration/
    └── e2e/
```

### 5.4 Pola Integrasi Utama Stack Terbaru (Acuan Implementasi)

#### a. Better Auth `1.7.32` + Drizzle Adapter + Organization RBAC
- Menggunakan `@better-auth/drizzle-adapter` (`provider: "pg"`) dan `toNextJsHandler(auth)` pada `src/app/api/auth/[...all]/route.ts`.
- Plugin `organization` memetakan **Cabang (`branch`)** ke `organization` sehingga 1 Owner dapat berpindah cabang aktif (`activeOrganizationId`) dan Admin/Tentor terikat ke cabang yang ditugaskan.
- Custom RBAC didefinisikan via `createAccessControl(statements)` dan `ac.newRole(...)` (digabungkan dengan `defaultStatements` / `adminAc` dari `better-auth/plugins/organization/access`) untuk peran `owner`, `admin_branch`, `tutor`, `parent`, `student`.
- **Otentikasi Khusus Anak:** Siswa usia PAUD/TK/SD tidak wajib punya email/password. Akses *kiosk* menggunakan **signed QR token** (berotasi atau dapat di-revoke ortu/admin) atau **PIN 6 digit** per siswa yang disimpan ter-hash (`scrypt`/`argon2`) + rate limit percobaan per IP/device.
- **Keamanan Berlapis:** `proxy.ts` **hanya** melakukan *optimistic redirect* menggunakan `getSessionCookie(request)` dari `better-auth/cookies`. Validasi sesi dan izin sesungguhnya **wajib** dilakukan di dalam `src/lib/dal.ts` pada setiap Server Component, Server Action, dan Route Handler (mencegah CVE bypass middleware/proxy).

#### b. Next.js `16.5.3` Rendering & Caching Policy
- `next.config.ts` mengaktifkan `cacheComponents: true` (pengganti `experimental.dynamicIO` / `experimental.useCache`).
- **Data dinamis privat** (absensi hari ini, kuota ledger, invoice, data anak) **tidak boleh** di-cache lintas pengguna; hanya data publik/master katalog yang jarang berubah (landing page, daftar program publik) yang memakai `'use cache'` dengan `cacheTag`/`revalidateTag`.
- **Server Actions** digunakan untuk mutasi UI internal (CRUD form, approve reschedule, input nilai).
- **Route Handlers** digunakan untuk: Better Auth catch-all, *external webhook* (`POST /api/webhooks/*`), streaming/unduh PDF, *presigned URL*, endpoint kiosk (dengan auth token perangkat kiosk), cron internal, dan `/api/health`.

#### c. Tailwind CSS `4.3.5` + shadcn/ui `4.24.1`
- Inisialisasi via `npx shadcn@latest init` (bukan `shadcn-ui`), menghasilkan `components.json` dengan `tailwind.config: ""`, `css: "src/app/globals.css"`, `cssVariables: true`, `rsc: true`, `style: "base-nova"`.
- Semua token warna, radius, dan tipografi didefinisikan di `@theme` pada `globals.css`.

#### d. Drizzle ORM `0.45.4` + PostgreSQL `19.0`
- Semua operasi sensitif finansial & kuota dijalankan di dalam `db.transaction(async (tx) => { ... })` dengan row-level lock (`SELECT ... FOR UPDATE`) pada baris `enrollments` terkait sebelum menghitung & menyisipkan entri baru ke `quota_ledgers`.
- Nominal uang selalu disimpan dalam **`bigint` / `integer` Rupiah bulat** (tanpa desimal `float`/`double`), sehingga bebas error pembulatan floating-point.
- Manfaatkan fitur **PostgreSQL 19** untuk operasional jangka panjang: `REPACK (CONCURRENTLY)` untuk maintenance tabel log/event besar tanpa mengunci read/write, dan `WAIT` pada read-replica jika kelak memakai *standby server* untuk pelaporan.
- Semua waktu disimpan dalam `timestamptz` (UTC) dan diformat di UI/WA sesuai zona waktu cabang (`branches.timezone`, default `Asia/Jakarta`).

---

## 6. Functional Requirements (Kebutuhan Fungsional)

Prioritas: **`P0`** = MVP wajib · **`P1`** = V1 inti · **`P2`** = Scale & retensi lanjutan.

### 6.0 Modul 0: Autentikasi, Multi-Cabang & Master Data
- **FR-0.1 (`P0`):** Registrasi/login staf & orang tua via email + password (Better Auth). Mendukung verifikasi email, lupa/reset password, dan *force logout* sesi aktif.
- **FR-0.2 (`P0`):** Aktivasi MFA/2FA opsional (direkomendasikan wajib untuk role `owner`).
- **FR-0.3 (`P0`):** Manajemen Cabang (`branches` / Better Auth `organization`): nama, slug kiosk, alamat, zona waktu (`Asia/Jakarta`, `Asia/Makassar`, `Asia/Jayapura`), jam operasional, nomor WA CS cabang, logo.
- **FR-0.4 (`P0`):** Undangan staf (`owner` mengundang `admin_branch` dan `tutor` ke cabang spesifik via email link kadaluarsa 72 jam).
- **FR-0.5 (`P0`):** CRUD Master Data: `rooms` (kapasitas kursi), `programs` (mis. Calistung, Bahasa Inggris Kids, Matematika SD), `levels` (berjenjang dengan urutan & target kompetensi), `holidays` (tanggal libur nasional/cabang agar generator jadwal otomatis melewatinya).
- **FR-0.6 (`P1`):** Pendaftaran perangkat tablet kiosk (`kiosk_devices`) dengan token perangkat yang dapat di-revoke Owner/Admin.

### 6.1 Modul 1: Lead, Trial & Onboarding
- **FR-1.1 (`P0`):** Form publik & endpoint *lead capture* (`nama_ortu`, `no_wa`, `email` opsional, `branch_id`, `nama_anak`, `usia/jenjang`, `minat_program`, `sumber_lead`, `catatan`). Dilengkapi validasi nomor WA format E.164 (`+62...`) dan *honeypot*/rate limit anti-spam.
- **FR-1.2 (`P0`):** Pipeline status lead & penjadwalan sesi *trial*: memilih tanggal, jam, ruang, dan tentor. Notifikasi konfirmasi jadwal trial terkirim via WA ke orang tua.
- **FR-1.3 (`P0`):** Form observasi tentor pasca-trial dengan skor terstruktur (fokus 1–5, baca/tulis 1–5, hitung/logika 1–5, respons/kepercayaan diri 1–5), catatan kekuatan/kebutuhan, serta **rekomendasi program & level**.
- **FR-1.4 (`P0`):** Aksi **1-klik Konversi Lead → Siswa Aktif**: membuat/menautkan akun `parent` (kirim link aktivasi WA/email jika belum ada akun), membuat profil `student` (mendukung multi-anak dalam 1 orang tua), mencatat `consents` awal, membuat `enrollment` + *draft invoice* awal dalam satu transaksi atomik.
- **FR-1.5 (`P1`):** Pencatatan alasan `lost` (harga, jarak, jadwal tidak cocok, lainnya) untuk analisis konversi.

### 6.2 Modul 2: Paket, Kuota Ledger & Penempatan
- **FR-2.1 (`P0`):** Mendukung 3 tipe paket:
  - `session_quota`: jumlah sesi tetap (mis. 8 / 12 / 24 sesi) + masa berlaku (mis. 45 / 90 hari).
  - `recurring_term`: kelas rutin per periode kalender (mis. 2× seminggu selama 1 bulan/3 bulan).
  - `annual_subscription`: langganan tahunan dengan siklus tagihan bulanan atau bayar di muka (diskon tahunan).
- **FR-2.2 (`P0`):** Kebijakan kuota per paket (dikonfigurasi eksplisit):
  - `valid_days` / `valid_from`–`valid_until`
  - `max_carry_over_sessions` (0 = hangus saat expired)
  - `max_excused_reschedule` per periode (mis. 2× per bulan)
  - `deduct_on_absent_without_notice` (`true`/`false`)
  - `deduct_on_late` (`true`/`false`)
- **FR-2.3 (`P0`):** Semua perubahan kuota wajib melalui **`quota_ledgers` (*append-only*)** dengan tipe entri: `topup_payment`, `session_deduction`, `manual_adjustment`, `reschedule_refund`, `carry_over_in`, `carry_over_out`, `expired_forfeit`, `cancellation_credit`. Saldo kuota aktif tidak boleh negatif (kecuali *overdraft* dengan approval Owner yang tercatat di audit log).
- **FR-2.4 (`P0`):** Penempatan siswa ke `class_group` (rombel) dengan kapasitas maksimal ruang, `level`, serta `tutor` utama dan `tutor` cadangan opsional.
- **FR-2.5 (`P1`):** Dukungan kenaikan level (`level promotion`) siswa tanpa menghapus riwayat evaluasi level sebelumnya.
- **FR-2.6 (`P1`):** Dukungan perpindahan cabang atau *upgrade/downgrade* paket melalui penutupan `enrollment` lama + `credit_note` prorata (wajib approval `owner`).

### 6.3 Modul 3: Penjadwalan, Reschedule & Absensi
- **FR-3.1 (`P0`):** Generator jadwal rutin mingguan (mis. Selasa & Kamis 16.00–17.30 selama N minggu) yang **otomatis melewati `holidays`** cabang.
- **FR-3.2 (`P0`):** **Deteksi Bentrok Real-Time** saat membuat/mengubah jadwal: mencegah 1 ruangan atau 1 tentor utama berada pada 2 sesi yang tumpang tindih (`tstzrange` overlap check di DB/service). Admin dapat memilih *override* hanya untuk kapasitas gabungan ruangan jika diizinkan, dengan alasan audit.
- **FR-3.3 (`P0`):** Penggantian tentor sementara (*substitute tutor*) per sesi tunggal tanpa mengubah tentor utama rombel; tentor pengganti otomatis mendapat akses baca/input absen khusus sesi tersebut.
- **FR-3.4 (`P0`):** *Check-in* & *check-out* mendukung 3 metode:
  1. Scan **QR Code** siswa di tablet kiosk cabang.
  2. Input **PIN 6 digit** siswa di tablet kiosk (alternatif jika kartu QR tertinggal).
  3. Input manual **1-tap** oleh tentor/admin di halaman sesi.
  Status kehadiran: `present`, `late` (otomatis jika melewati toleransi menit `late_threshold_minutes`), `excused` (izin disetujui), `absent`.
- **FR-3.5 (`P0`):** Pengurangan kuota sesi otomatis dijalankan idempoten (1× unik per `(enrollment_id, session_id)`) sesuai kebijakan paket.
- **FR-3.6 (`P0`):** Pengiriman notifikasi WA & in-app otomatis saat `check-in` dan `check-out` (termasuk nama anak, cabang, jam, nama tentor, dan **penjemput** opsional saat check-out) melalui *job queue* + *retry*.
- **FR-3.7 (`P1`):** Workflow `reschedule` / `makeup class`:
  - Orang tua/tentor mengajukan izin minimal `H-X` jam sebelum sesi (dikonfigurasi per cabang, default 6 jam).
  - Sistem memvalidasi sisa kuota `max_excused_reschedule`.
  - Admin menyetujui/menolak; jika disetujui, sesi asal bertanda `excused` (tanpa potong kuota atau dikembalikan via ledger), lalu dijadwalkan ke sesi pengganti (`makeup`).
- **FR-3.8 (`P1`):** Peringatan visual untuk tentor/admin jika saat *check-in* siswa memiliki sisa kuota ≤ 1 atau invoice jatuh tempo (namun **tidak memblokir** pencatatan kehadiran demi keselamatan anak).

### 6.4 Modul 4: Pembelajaran, Tugas & Evaluasi
- **FR-4.1 (`P1`):** Repositori materi/LKPD terstruktur berdasarkan `program`, `level`, dan nomor pertemuan. Mendukung unggah PDF, gambar (JPG/PNG/WebP), dan tautan video/eksternal.
- **FR-4.2 (`P1`):** Pembuatan tugas/kuis per `class_group` atau siswa tertentu dengan tenggat waktu:
  - Pilihan ganda (koreksi skor otomatis).
  - Isian/esai singkat.
  - Unggah foto hasil tulisan tangan/LKPD cetak atau file PDF (dengan pratinjau langsung di browser, kompresi gambar sisi klien opsional).
- **FR-4.3 (`P1`):** Penilaian tentor berbasis rubrik sederhana (mis. Ketepatan, Kemandirian, Fokus/Antusiasme, skor 1–4 atau 0–100), catatan kekuatan anak, area yang perlu latihan di rumah, dan *behavior tag* terkurasi (mis. `Aktif Bertanya`, `Fokus Baik`, `Butuh Pendampingan Membaca`).
- **FR-4.4 (`P1`):** *Badge* apresiasi sederhana untuk anak (mis. `Bintang Kehadiran`, `Rajin Tugas`, `Cepat Tangkap`) yang ditampilkan ramah di portal siswa/orang tua.
- **FR-4.5 (`P0` ringkas / `P1` penuh):** Catatan ringkas sesi harian oleh tentor (topik hari ini + mood/fokus singkat) yang dapat dilihat orang tua pasca-kelas (untuk MVP cukup teks ringkas; V1 terhubung ke rubrik & tugas).

### 6.5 Modul 5: Billing, Payment Gateway & Rekonsiliasi
- **FR-5.1 (`P0`):** Pembuatan invoice otomatis (pendaftaran baru / *renewal* / *cicilan* opsional) dan manual oleh admin, dengan penomoran unik per cabang & tahun (`INV/{BRANCH}/{YYYYMM}/{SEQ}`).
- **FR-5.2 (`P0`):** Rincian `invoice_items` (biaya paket, biaya registrasi awal, modul/buku, diskon/beasiswa, penyesuaian) — semua integer Rupiah.
- **FR-5.3 (`P0`):** Integrasi payment aggregator via adapter pattern: mendukung **QRIS**, **Virtual Account** (BCA/BRI/BNI/Mandiri/dll.), dan **E-Wallet** (GoPay/OVO/Dana/ShopeePay sesuai ketersediaan aggregator). Juga mendukung pencatatan **Pembayaran Tunai / Transfer Manual** oleh Owner/Admin dengan unggah bukti transfer & status verifikasi.
- **FR-5.4 (`P0`):** *Webhook handler* pembayaran **wajib idempoten**:
  - Verifikasi signature/callback token HMAC dari aggregator (tolak `401` jika tidak valid).
  - Simpan payload mentah ke `webhook_events` dengan `UNIQUE(provider, provider_event_id)`.
  - Jalankan update `payments` → `invoices` → aktivasi/perpanjangan `enrollments` → insert `quota_ledgers` dalam **1 transaksi database atomik** dengan *row-level lock*.
  - Balas HTTP `200 OK` < 2 detik.
- **FR-5.5 (`P0`):** Pembatalan/refund tidak pernah menghapus baris `payments` atau `invoices` historis; gunakan entitas **`credit_notes`** terpisah (refund penuh, refund parsial, atau kredit prorata untuk digunakan di invoice berikutnya) dengan persetujuan `owner`.
- **FR-5.6 (`P1`):** Unduh PDF Invoice & Kwitansi Lunas resmi berlogo cabang.
- **FR-5.7 (`P2`):** Kode promo/diskon bersaudara (*sibling discount*), komisi/reward *referral*, dan *auto-reminder* link bayar ulang untuk invoice `pending`/`expired`.

### 6.6 Modul 6: Pelaporan, Notifikasi & Retensi
- **FR-6.1 (`P1`):** **Rapor Mini Bulanan**: agregasi otomatis kehadiran bulan tersebut, rasio ketuntasan tugas, rata-rata skor rubrik, grafik perkembangan sederhana, dan narasi catatan tentor. Alur: `draft` (tentor) → `reviewed` (admin) → `published` (terlihat ortu + ekspor PDF + notif WA).
- **FR-6.2 (`P0`):** *Scheduler* pengingat otomatis via cron + queue:
  - Kuota tersisa ≤ 2 sesi (kirim H-0 setelah sesi terakhir yang membuat kuota ≤ 2, lalu ingatkan sekali lagi jika belum *renew*).
  - Masa aktif `valid_until` berakhir pada **H-7, H-3, dan H-1**.
  - Invoice `pending` mendekati jatuh tempo (`H-3`, `H-1`).
- **FR-6.3 (`P1`):** **Dashboard Retensi & Risiko Churn** (rule-based transparan): menandai siswa berstatus `at_risk` jika memenuhi salah satu kriteria (konfigurabel):
  - Tidak hadir ≥ 2 sesi berturut-turut tanpa izin.
  - Kehadiran 30 hari terakhir < 65%.
  - Kuota ≤ 1 atau `valid_until` < 7 hari tanpa invoice `pending`/`paid` untuk perpanjangan.
  - Tunggakan invoice lewat jatuh tempo > 7 hari.
- **FR-6.4 (`P0`):** Panel `notification_logs` (status `queued`, `sent`, `delivered`, `read`, `failed`) dan antrean **DLQ** bagi Owner/Admin untuk tombol *Retry* manual jika WA gateway sempat gangguan.
- **FR-6.5 (`P2`):** Analitik perbandingan lintas cabang (pendapatan bersih, okupansi kursi, tingkat konversi lead → siswa, *renewal rate*, produktivitas tentor).

### 6.7 Modul 7: Administrasi, Audit & Privasi (UU PDP)
- **FR-7.1 (`P0`):** `audit_logs` *append-only* (tanpa endpoint edit/hapus) mencatat setiap perubahan sensitif: koreksi absensi, penyesuaian kuota manual, perubahan nilai setelah dipublikasi, void invoice, pembuatan/approval credit note, perubahan role staf, revoke QR anak, dan ekspor data massal.
- **FR-7.2 (`P0`):** Pencatatan `student_consents` oleh orang tua: (a) persetujuan pemrosesan data pendidikan anak (wajib), (b) persetujuan pengiriman notifikasi WA (wajib/opt-in), (c) persetujuan publikasi foto kegiatan di media sosial bimbel (opsional, *default false*).
- **FR-7.3 (`P1`):** Alur permintaan **Penghapusan / Anonimisasi Data** (Hak Subjek Data UU PDP): Owner memproses permintaan ortu; sistem meng-anonimisasi PII (`nama`, `email`, `wa`, `foto`) namun tetap menjaga integritas angka laporan finansial & audit historis sesuai kewajiban hukum/pajak.

---

## 7. State Machine & Siklus Hidup Entitas

### 7.1 Siklus Lead & Trial
```mermaid
stateDiagram-v2
    [*] --> new
    new --> contacted: Admin follow-up
    contacted --> trial_scheduled: Jadwalkan sesi trial
    trial_scheduled --> trial_completed: Sesi & observasi selesai
    trial_scheduled --> no_show: Tidak hadir trial
    no_show --> trial_scheduled: Jadwal ulang
    no_show --> lost: Tidak lanjut
    trial_completed --> converted: Konversi ke Parent + Student + Enrollment
    trial_completed --> lost: Tidak mendaftar (catat alasan)
    contacted --> lost: Tidak berminat
    converted --> [*]
    lost --> [*]
```

### 7.2 Siklus Invoice & Payment
```mermaid
stateDiagram-v2
    [*] --> draft
    draft --> pending: Terbitkan invoice & link bayar
    draft --> void: Dibatalkan sebelum terbit
    pending --> paid: Webhook sukses / verifikasi manual
    pending --> expired: Lewat batas waktu bayar
    pending --> void: Dibatalkan admin/owner
    expired --> pending: Regenerate link bayar
    paid --> partially_refunded: Credit note parsial disetujui
    paid --> refunded: Credit note penuh disetujui
    partially_refunded --> refunded: Sisa nilai direfund
    void --> [*]
    refunded --> [*]
```

### 7.3 Siklus Reschedule Request
```mermaid
stateDiagram-v2
    [*] --> pending_approval
    pending_approval --> approved: Admin setuju & jadwalkan makeup
    pending_approval --> rejected: Admin tolak (catat alasan)
    pending_approval --> cancelled: Ditarik pemohon sebelum sesi
    approved --> makeup_completed: Siswa hadir di sesi pengganti
    approved --> makeup_no_show: Tidak hadir di sesi pengganti (kuota terpotong sesuai policy)
    rejected --> [*]
    cancelled --> [*]
    makeup_completed --> [*]
    makeup_no_show --> [*]
```

---

## 8. Desain Database (PostgreSQL 19 + Drizzle ORM)

### 8.1 Entity-Relationship Diagram (Inti)

```mermaid
erDiagram
    branches ||--o{ rooms : has
    branches ||--o{ packages : offers
    branches ||--o{ class_groups : hosts
    branches ||--o{ leads : receives

    user ||--o{ member : joins
    branches ||--o| member : maps_org
    user ||--o| parent_profiles : owns
    parent_profiles ||--o{ parent_student_links : manages
    students ||--o{ parent_student_links : linked_to
    students ||--o{ student_consents : grants

    leads ||--o{ trial_sessions : schedules
    trial_sessions ||--o| trial_observations : produces

    programs ||--o{ levels : divides
    levels ||--o{ packages : targets
    students ||--o{ enrollments : subscribes
    packages ||--o{ enrollments : defines
    enrollments ||--o{ quota_ledgers : records

    class_groups ||--o{ class_group_students : contains
    students ||--o{ class_group_students : enrolled_in
    class_groups ||--o{ class_sessions : generates
    class_sessions ||--o{ attendances : tracks
    students ||--o{ attendances : marks
    class_sessions ||--o{ reschedule_requests : targets

    class_sessions ||--o{ assignments : assigns
    materials }o--|| levels : belongs_to
    assignments ||--o{ submissions : receives
    students ||--o{ submissions : submits
    students ||--o{ evaluations : receives
    class_sessions ||--o{ evaluations : evaluated_in

    enrollments ||--o{ invoices : billed_via
    parent_profiles ||--o{ invoices : pays
    invoices ||--o{ invoice_items : details
    invoices ||--o{ payments : collects
    payments ||--o{ credit_notes : adjusted_by
    webhook_events }o--|| payments : triggers

    students ||--o{ monthly_reports : summarizes
    branches ||--o{ notification_logs : emits
    branches ||--o{ audit_logs : logs
```

### 8.2 Definisi Enum Terpusat (`src/db/schema/enums.ts`)

| Enum Name | Nilai |
| :--- | :--- |
| `app_role` | `owner`, `admin_branch`, `tutor`, `parent`, `student` |
| `lead_status` | `new`, `contacted`, `trial_scheduled`, `trial_completed`, `no_show`, `converted`, `lost` |
| `package_type` | `session_quota`, `recurring_term`, `annual_subscription` |
| `enrollment_status` | `pending_payment`, `active`, `paused`, `completed`, `expired`, `cancelled` |
| `ledger_entry_type` | `topup_payment`, `session_deduction`, `manual_adjustment`, `reschedule_refund`, `carry_over_in`, `carry_over_out`, `expired_forfeit`, `cancellation_credit` |
| `session_status` | `scheduled`, `in_progress`, `completed`, `cancelled`, `makeup` |
| `attendance_status` | `present`, `late`, `excused`, `absent` |
| `attendance_method` | `qr_kiosk`, `pin_kiosk`, `tutor_manual`, `admin_manual` |
| `reschedule_status` | `pending_approval`, `approved`, `rejected`, `cancelled`, `makeup_completed`, `makeup_no_show` |
| `assignment_type` | `multiple_choice`, `short_essay`, `file_upload` |
| `submission_status` | `draft`, `submitted`, `graded`, `returned` |
| `invoice_status` | `draft`, `pending`, `paid`, `partially_refunded`, `refunded`, `expired`, `void` |
| `payment_method` | `qris`, `virtual_account`, `ewallet`, `bank_transfer_manual`, `cash` |
| `payment_status` | `pending`, `settled`, `failed`, `expired`, `reversed` |
| `credit_note_type` | `refund_full`, `refund_partial`, `prorata_credit`, `goodwill_credit` |
| `credit_note_status` | `pending_approval`, `approved`, `applied`, `rejected` |
| `report_status` | `draft`, `reviewed`, `published` |
| `notification_channel` | `whatsapp`, `email`, `in_app` |
| `notification_status` | `queued`, `sent`, `delivered`, `read`, `failed`, `dead_letter` |
| `consent_type` | `data_processing`, `whatsapp_notification`, `photo_publication` |

### 8.3 Spesifikasi Detail Tabel Inti

Semua tabel domain menggunakan `id` (`uuid` primary key default `gen_random_uuid()`), `created_at` (`timestamptz NOT NULL DEFAULT now()`), dan `updated_at` (`timestamptz NOT NULL DEFAULT now()`). Tabel Better Auth mengikuti skema resmi hasil `npx @better-auth/cli generate` (meliputi `user`, `session`, `account`, `verification`, `organization`, `member`, `invitation`, `two_factor`).

#### A. Organisasi & Master Data (`master.ts`)
- **`branches`**: `id`, `organization_id` (FK unique → `organization.id`), `code` (unique, mis. `JKT01`), `slug` (unique untuk URL kiosk), `name`, `address`, `phone_wa`, `timezone` (`text`, default `Asia/Jakarta`), `late_threshold_minutes` (`smallint`, default `15`), `reschedule_cutoff_hours` (`smallint`, default `6`), `is_active` (`boolean`).
- **`rooms`**: `id`, `branch_id` (FK), `name`, `capacity` (`smallint CHECK > 0`), `is_active`. Unique: `(branch_id, name)`.
- **`programs`**: `id`, `branch_id` (FK, nullable jika global tenant), `name`, `age_min`, `age_max`, `description`, `is_active`.
- **`levels`**: `id`, `program_id` (FK), `code`, `name`, `sort_order` (`smallint`), `competency_summary` (`text`). Unique: `(program_id, code)`.
- **`packages`**: `id`, `branch_id` (FK), `program_id` (FK), `level_id` (FK nullable), `name`, `type` (`package_type`), `price_idr` (`bigint CHECK >= 0`), `registration_fee_idr` (`bigint`, default `0`), `session_count` (`smallint nullable`), `valid_days` (`smallint`), `max_carry_over_sessions` (`smallint`, default `0`), `max_excused_reschedule` (`smallint`, default `2`), `deduct_on_absent_without_notice` (`boolean`, default `true`), `deduct_on_late` (`boolean`, default `true`), `is_active`.
- **`holidays`**: `id`, `branch_id` (FK nullable = libur nasional), `date` (`date`), `name`. Index: `(branch_id, date)`.
- **`kiosk_devices`**: `id`, `branch_id` (FK), `name`, `token_hash` (unique), `last_seen_at`, `revoked_at`.

#### B. CRM, Lead & Trial (`crm.ts`)
- **`leads`**: `id`, `branch_id` (FK), `parent_name`, `parent_wa` (E.164), `parent_email` (nullable), `child_name`, `child_age_years` (`smallint`), `school_grade` (nullable), `program_id` (FK nullable), `source`, `status` (`lead_status`), `lost_reason` (nullable), `assigned_admin_id` (FK → `user.id`), `converted_student_id` (FK nullable → `students.id`). Index: `(branch_id, status, created_at)`.
- **`trial_sessions`**: `id`, `lead_id` (FK), `branch_id` (FK), `room_id` (FK nullable), `tutor_id` (FK → `user.id`), `starts_at` (`timestamptz`), `ends_at` (`timestamptz`), `status` (`session_status`). Index: `(tutor_id, starts_at)`.
- **`trial_observations`**: `id`, `trial_session_id` (FK unique), `focus_score` (`smallint 1..5`), `literacy_score` (`smallint 1..5`), `numeracy_score` (`smallint 1..5`), `confidence_score` (`smallint 1..5`), `notes`, `recommended_program_id` (FK), `recommended_level_id` (FK).

#### C. Keluarga, Siswa & Privasi (`family.ts`)
- **`parent_profiles`**: `id`, `user_id` (FK unique → `user.id`), `full_name`, `phone_wa` (E.164, indexed), `address`, `emergency_contact_name`, `emergency_contact_wa`, `anonymized_at` (nullable untuk UU PDP).
- **`students`**: `id`, `branch_id` (FK), `student_code` (unique, mis. `STD-JKT01-0001`), `user_id` (FK nullable → `user.id`, hanya jika siswa punya login mandiri), `full_name`, `nickname`, `birth_date` (`date`), `gender` (nullable), `school_name`, `school_grade`, `current_level_id` (FK nullable), `allergy_or_special_notes` (`text`), `qr_token_hash` (unique, nullable), `qr_version` (`int`, default `1`), `kiosk_pin_hash` (`text`, nullable), `photo_storage_key` (nullable), `is_active`, `anonymized_at` (nullable).
- **`parent_student_links`**: `id`, `parent_id` (FK), `student_id` (FK), `relationship` (`mother`/`father`/`guardian`), `is_primary` (`boolean`). Unique: `(parent_id, student_id)`.
- **`student_consents`**: `id`, `student_id` (FK), `parent_id` (FK), `type` (`consent_type`), `granted` (`boolean`), `policy_version` (`text`), `granted_at` (`timestamptz`), `revoked_at` (nullable), `ip_address` (`inet` nullable). Index: `(student_id, type)`.

#### D. Enrollment & Quota Ledger (`enrollment.ts`)
- **`enrollments`**: `id`, `branch_id` (FK), `student_id` (FK), `package_id` (FK), `level_id` (FK), `status` (`enrollment_status`), `valid_from` (`date`), `valid_until` (`date`), `cached_remaining_sessions` (`int NOT NULL DEFAULT 0` — *diperbarui hanya dalam transaksi bersama insert `quota_ledgers`*), `previous_enrollment_id` (FK nullable), `notes`. Index: `(student_id, status)`, `(branch_id, valid_until)`.
- **`quota_ledgers`** (*append-only / immutable*): `id`, `enrollment_id` (FK), `branch_id` (FK), `entry_type` (`ledger_entry_type`), `delta_sessions` (`int NOT NULL` — `+` tambah / `-` potong), `balance_after` (`int NOT NULL`), `ref_session_id` (FK nullable → `class_sessions.id`), `ref_payment_id` (FK nullable → `payments.id`), `ref_credit_note_id` (FK nullable → `credit_notes.id`), `idempotency_key` (`text` UNIQUE nullable — mis. `deduct:{enrollmentId}:{sessionId}` atau `topup:{paymentId}`), `reason` (`text`), `actor_id` (FK nullable → `user.id`). **Tidak boleh ada `UPDATE`/`DELETE` dari aplikasi.**

#### E. Penjadwalan, Absensi & Reschedule (`scheduling.ts`)
- **`class_groups`**: `id`, `branch_id` (FK), `program_id` (FK), `level_id` (FK), `room_id` (FK), `primary_tutor_id` (FK → `user.id`), `backup_tutor_id` (FK nullable), `name`, `max_students` (`smallint`), `recurrence_rule` (`jsonb` — hari, jam mulai, durasi menit), `is_active`.
- **`class_group_students`**: `id`, `class_group_id` (FK), `student_id` (FK), `enrollment_id` (FK), `joined_at`, `left_at` (nullable). Unique partial index: `(class_group_id, student_id) WHERE left_at IS NULL`.
- **`class_sessions`**: `id`, `branch_id` (FK), `class_group_id` (FK), `room_id` (FK), `tutor_id` (FK → `user.id` — terisi tentor utama atau *substitute*), `original_tutor_id` (FK nullable), `starts_at` (`timestamptz`), `ends_at` (`timestamptz`), `topic_summary` (`text`), `status` (`session_status`), `is_makeup_for_session_id` (FK nullable). Index: `(branch_id, starts_at)`, `(tutor_id, starts_at)`, `(room_id, starts_at)`.
  - *Constraint anti-bentrok (opsional via `btree_gist` extension):* `EXCLUDE USING gist (room_id WITH =, tstzrange(starts_at, ends_at) WITH &&) WHERE (status <> 'cancelled')` dan serupa untuk `tutor_id`.
- **`attendances`**: `id`, `class_session_id` (FK), `student_id` (FK), `enrollment_id` (FK), `status` (`attendance_status`), `method` (`attendance_method`), `check_in_at` (`timestamptz nullable`), `check_out_at` (`timestamptz nullable`), `picked_up_by` (`text nullable`), `quota_deducted` (`boolean DEFAULT false`), `ledger_entry_id` (FK nullable → `quota_ledgers.id`), `recorded_by_id` (FK nullable → `user.id`), `notes`. Unique: `(class_session_id, student_id)`.
- **`reschedule_requests`**: `id`, `branch_id` (FK), `student_id` (FK), `enrollment_id` (FK), `source_session_id` (FK → `class_sessions.id`), `requested_by_id` (FK → `user.id`), `reason`, `status` (`reschedule_status`), `makeup_session_id` (FK nullable → `class_sessions.id`), `reviewed_by_id` (FK nullable), `reviewed_at` (nullable), `review_notes` (nullable).

#### F. Pembelajaran, Tugas & Evaluasi (`learning.ts`)
- **`materials`**: `id`, `branch_id` (FK), `program_id` (FK), `level_id` (FK), `title`, `description`, `file_storage_key` (nullable), `external_url` (nullable), `mime_type`, `session_order` (`smallint nullable`), `created_by_id` (FK).
- **`assignments`**: `id`, `branch_id` (FK), `class_group_id` (FK), `class_session_id` (FK nullable), `title`, `instructions`, `type` (`assignment_type`), `questions_json` (`jsonb nullable` untuk PG/esai + kunci jawaban terenkripsi/server-only), `max_score` (`smallint DEFAULT 100`), `due_at` (`timestamptz`), `created_by_id` (FK).
- **`submissions`**: `id`, `assignment_id` (FK), `student_id` (FK), `status` (`submission_status`), `answers_json` (`jsonb nullable`), `attachment_storage_keys` (`text[]`), `score` (`numeric(5,2) nullable`), `feedback` (`text`), `submitted_at`, `graded_at`, `graded_by_id` (FK nullable). Unique: `(assignment_id, student_id)`.
- **`evaluations`**: `id`, `class_session_id` (FK), `student_id` (FK), `tutor_id` (FK), `accuracy_score` (`smallint 1..4 nullable`), `independence_score` (`smallint 1..4 nullable`), `focus_score` (`smallint 1..4 nullable`), `behavior_tags` (`text[]`), `strength_note` (`text`), `improvement_note` (`text`). Unique: `(class_session_id, student_id)`.
- **`student_badges`**: `id`, `student_id` (FK), `badge_code`, `title`, `awarded_by_id` (FK nullable), `awarded_reason`, `awarded_at`.

#### G. Billing, Payments, Webhook & Refund (`billing.ts`)
- **`invoices`**: `id`, `branch_id` (FK), `parent_id` (FK), `enrollment_id` (FK nullable), `invoice_number` (unique), `status` (`invoice_status`), `subtotal_idr` (`bigint`), `discount_idr` (`bigint DEFAULT 0`), `total_idr` (`bigint CHECK >= 0`), `paid_idr` (`bigint DEFAULT 0`), `credit_applied_idr` (`bigint DEFAULT 0`), `due_at` (`timestamptz`), `issued_at`, `paid_at`, `payment_url` (nullable), `provider` (nullable), `provider_ref` (nullable). Index: `(branch_id, status, due_at)`, `(parent_id, status)`.
- **`invoice_items`**: `id`, `invoice_id` (FK), `description`, `quantity` (`smallint DEFAULT 1`), `unit_price_idr` (`bigint`), `amount_idr` (`bigint`).
- **`payments`**: `id`, `invoice_id` (FK), `branch_id` (FK), `method` (`payment_method`), `status` (`payment_status`), `amount_idr` (`bigint CHECK > 0`), `provider` (`text`, mis. `midtrans`/`xendit`/`manual`), `provider_ref` (`text` UNIQUE per provider), `proof_storage_key` (nullable untuk transfer manual), `paid_at`, `verified_by_id` (FK nullable).
- **`webhook_events`**: `id`, `provider` (`text`), `provider_event_id` (`text`), `event_type` (`text`), `signature_valid` (`boolean`), `payload_json` (`jsonb`), `status` (`received`/`processed`/`ignored`/`failed`), `error_message` (nullable), `processed_at` (nullable). **Unique: `(provider, provider_event_id)`.**
- **`credit_notes`**: `id`, `branch_id` (FK), `parent_id` (FK), `invoice_id` (FK), `payment_id` (FK nullable), `credit_note_number` (unique), `type` (`credit_note_type`), `amount_idr` (`bigint CHECK > 0`), `reason` (`text`), `status` (`credit_note_status`), `requested_by_id` (FK), `approved_by_id` (FK nullable), `approved_at`.

#### H. Pelaporan, Notifikasi & Audit (`system.ts`)
- **`monthly_reports`**: `id`, `branch_id` (FK), `student_id` (FK), `period_month` (`char(7)` format `YYYY-MM`), `status` (`report_status`), `attendance_summary_json` (`jsonb`), `assignment_summary_json` (`jsonb`), `competency_summary_json` (`jsonb`), `tutor_narrative` (`text`), `pdf_storage_key` (nullable), `published_at`, `published_by_id` (FK nullable). Unique: `(student_id, period_month)`.
- **`notification_logs`**: `id`, `branch_id` (FK), `recipient_user_id` (FK nullable), `recipient_target` (`text` — nomor WA/email), `channel` (`notification_channel`), `template_code` (`text`), `payload_json` (`jsonb`), `status` (`notification_status`), `provider_message_id` (nullable), `retry_count` (`smallint DEFAULT 0`), `last_error` (nullable), `event_ref` (`text` — mis. `checkin:{attendanceId}`), `sent_at`, `delivered_at`.
- **`job_dlq`**: `id`, `queue_name`, `job_key`, `payload_json` (`jsonb`), `error_message`, `attempts` (`int`), `failed_at`, `resolved_at` (nullable), `resolved_by_id` (FK nullable).
- **`audit_logs`** (*append-only*): `id`, `branch_id` (FK nullable), `actor_id` (FK nullable → `user.id`), `actor_role` (`text`), `action` (`text`, mis. `attendance.correct`, `quota.adjust`, `credit_note.approve`), `entity_type` (`text`), `entity_id` (`uuid nullable`), `before_json` (`jsonb nullable`), `after_json` (`jsonb nullable`), `reason` (`text nullable`), `ip_address` (`inet nullable`), `user_agent` (`text nullable`), `created_at` (`timestamptz NOT NULL DEFAULT now()`). Index: `(branch_id, created_at DESC)`, `(entity_type, entity_id)`.

---

## 9. Desain API, Server Actions & Webhook Contract

### 9.1 Konvensi Server Actions vs Route Handlers
- **Server Actions** (`src/features/*/actions.ts`): semua mutasi form internal dari React UI (CRUD master, konversi lead, approve reschedule, koreksi absensi, input rubrik, publish rapor). Wajib melalui: `requirePermission()` → validasi Zod → eksekusi domain service (transaksi DB + audit log) → `revalidatePath`/`revalidateTag`.
- **Route Handlers** (`src/app/api/**/route.ts`): autentikasi Better Auth, integrasi eksternal (webhook), endpoint perangkat kiosk, unggah/unduh file *presigned*, ekspor PDF, cron terjadwal, dan health check.

### 9.2 Daftar Endpoint Route Handlers

| Method & Path | Auth / Proteksi | Fungsi Utama | Target Respons |
| :--- | :--- | :--- | :--- |
| `GET/POST /api/auth/[...all]` | Better Auth | Sign-in/up, session, org switch, invite, 2FA | Standar Better Auth |
| `POST /api/webhooks/payment` | HMAC / Callback Token (`401` jika gagal) | Terima notifikasi bayar QRIS/VA/e-wallet, idempoten via `webhook_events`, update invoice & kuota | `200 OK` < 2 detik |
| `POST /api/webhooks/whatsapp` | Secret token / HMAC provider | Update status pengiriman (`delivered`/`read`/`failed`) di `notification_logs` | `200 OK` < 1 detik |
| `POST /api/kiosk/check` | Header `X-Kiosk-Token` (hashed) + rate limit | Check-in / check-out siswa via QR token atau PIN 6 digit | `< 400 ms` |
| `POST /api/uploads/presign` | Session + RBAC + validasi MIME & size (≤ 10 MB) | Terbitkan *presigned PUT URL* ke bucket private R2/S3 | `< 300 ms` |
| `GET /api/files/[...key]` | Session + verifikasi kepemilikan cabang/anak | Redirect singkat ke *presigned GET URL* (kadaluarsa 5 menit) | `< 200 ms` |
| `GET /api/invoices/[id]/pdf` | Session (`owner`/`admin_branch`/`parent` pemilik) | Unduh PDF Invoice / Kwitansi | `< 2 detik` |
| `GET /api/reports/[id]/pdf` | Session (`owner`/`admin_branch`/`tutor` kelas/`parent` pemilik) | Unduh PDF Rapor Mini Bulanan | `< 3 detik` |
| `POST /api/cron/billing-reminders` | `Authorization: Bearer <CRON_SECRET>` | Antrekan reminder H-7, H-3, H-1 kuota & jatuh tempo | `202 Accepted` |
| `POST /api/cron/expire-invoices` | `Authorization: Bearer <CRON_SECRET>` | Tandai invoice lewat jatuh tempo menjadi `expired` & proses masa berlaku enrollment | `202 Accepted` |
| `POST /api/cron/churn-snapshot` | `Authorization: Bearer <CRON_SECRET>` | Hitung ulang skor risiko *churn* harian | `202 Accepted` |
| `GET /api/health` | Publik (minimal info) | Readiness probe app + ping `SELECT 1` ke PostgreSQL 19 | `200` / `503` |

### 9.3 Format Standar Error API
```json
{
  "error": {
    "code": "FORBIDDEN_RESOURCE",
    "message": "Tentor tidak memiliki akses ke data penagihan atau refund.",
    "details": null,
    "requestId": "req_01j9xyz..."
  }
}
```
Kode status standar: `400` (validasi Zod gagal), `401` (belum login/signature webhook invalid), `403` (RBAC ditolak), `404` (tidak ditemukan / beda cabang), `409` (konflik jadwal / idempotensi state tidak valid), `422` (aturan bisnis ditolak, mis. kuota reschedule habis), `429` (rate limit kiosk/login tercapai), `500` (kesalahan internal, log detail hanya di server).

---

## 10. Arsitektur Halaman (Sitemap) & Pedoman UI/UX

### 10.1 Peta Rute

| Route Group | Path Utama | Pengguna | Fokus UI |
| :--- | :--- | :--- | :--- |
| `(public)` | `/`, `/program`, `/trial`, `/kebijakan-privasi` | Publik / Calon Ortu | Ramah keluarga, CTA daftar *trial* 1-menit |
| `(auth)` | `/sign-in`, `/sign-up`, `/forgot-password`, `/accept-invite` | Semua | Clean card shadcn/ui, validasi inline jelas |
| `(app)` Admin | `/dashboard`, `/leads`, `/students`, `/schedules`, `/attendance`, `/learning`, `/billing`, `/reports`, `/settings/*` | `owner`, `admin_branch` | Sidebar + branch switcher, tabel server-side, filter cepat, command palette (`Ctrl+K`) |
| `(app)` Tentor | `/tutor`, `/tutor/sessions/[id]`, `/tutor/grading`, `/tutor/materials` | `tutor` | *Mobile-first*, bottom nav, absen & catatan 1–2 tap |
| `(app)` Ortu | `/parent`, `/parent/children/[id]`, `/parent/invoices`, `/parent/reschedule`, `/parent/reports`, `/parent/consents` | `parent` | *Mobile-first*, child switcher mudah, status anak hari ini di atas fold |
| `(app)` Siswa | `/student`, `/student/tasks/[id]`, `/student/badges` | `student` | Ikon besar, minim teks, ramah tablet |
| `kiosk` | `/kiosk/[branchSlug]` | Perangkat Cabang | Layar penuh kontras tinggi, tombol angka PIN besar, kamera QR, feedback visual & suara singkat |

### 10.2 Pedoman Desain (Tailwind CSS v4 + shadcn/ui `base-nova`)
- **Identitas Visual:** Bersih, hangat, dan terpercaya—hindari tampilan ERP kaku. Gunakan warna dasar netral dengan aksen utama biru/teal lembut untuk kepercayaan orang tua dan aksen kuning/oranye hangat untuk status perhatian/badge anak.
- **Token Warna (`src/app/globals.css`):** Semua token didefinisikan melalui CSS variables + `@theme inline` (Tailwind CSS v4 tanpa `tailwind.config.ts`). Mendukung mode terang sebagai *default* (kiosk dan orang tua) serta opsi *dark mode* untuk admin.
- **Aksesibilitas (WCAG 2.1 AA):** Rasio kontras teks ≥ 4.5:1, area sentuh tombol mobile/kiosk ≥ `44px × 44px`, label ARIA eksplisit untuk semua ikon tombol, dukungan navigasi keyboard pada dialog/tabel shadcn/ui.
- **UX Ramah Operasional:** Empty state informatif dengan CTA, *skeleton loading* via React Suspense, *optimistic UI* pada absen 1-tap tentor (dengan rollback & toast error jika gagal).

---

## 11. Alur Kritis & Edge Cases

### 11.1 Sequence Diagram: Check-in / Check-out QR + Notifikasi WA Async
```mermaid
sequenceDiagram
    actor S as Siswa / Penjemput
    participant K as Tablet Kiosk
    participant API as POST /api/kiosk/check
    participant DB as PostgreSQL 19
    participant Q as Job Queue
    participant WA as WhatsApp Gateway
    actor P as Orang Tua

    S->>K: Scan QR atau input PIN 6 digit
    K->>API: Kirim token/PIN + X-Kiosk-Token
    API->>DB: Validasi device & lookup siswa (branch cocok)
    API->>DB: BEGIN TX -> Lock enrollment (FOR UPDATE)
    API->>DB: Insert/Update attendances (cek toleransi late)
    alt Kebijakan memotong kuota & belum terpotong
        API->>DB: Insert quota_ledgers (-1, idempotency_key unik)
        API->>DB: Update cached_remaining_sessions
    end
    API->>DB: Insert notification_logs (status: queued) + enqueue job
    API->>DB: COMMIT TX
    API-->>K: 200 OK (Nama panggilan, sapaan, status check-in/out)
    Q->>WA: Kirim template pesan WA (retry eksponensial)
    alt Berhasil
        WA-->>P: Pesan WA masuk (< 60 detik)
        Q->>DB: Update notification_logs (sent)
    else Gagal > 5x retry
        Q->>DB: Pindah ke job_dlq + status dead_letter
    end
```

### 11.2 Sequence Diagram: Pembayaran Invoice & Webhook Idempoten
```mermaid
sequenceDiagram
    actor P as Orang Tua
    participant APP as Next.js App
    participant PGW as Payment Aggregator
    participant WH as POST /api/webhooks/payment
    participant DB as PostgreSQL 19

    P->>APP: Klik Bayar (QRIS / VA / E-Wallet)
    APP->>PGW: Create charge / invoice link (amount_idr bulat)
    PGW-->>APP: payment_url / QR string
    P->>PGW: Selesaikan pembayaran
    PGW->>WH: POST webhook + HMAC Signature + provider_event_id
    WH->>WH: Verifikasi signature (401 jika gagal)
    WH->>DB: Insert webhook_events (UNIQUE provider + event_id)
    alt Event sudah pernah diproses
        WH-->>PGW: 200 OK (no-op idempoten)
    else Event baru
        WH->>DB: BEGIN TX -> SELECT enrollment FOR UPDATE
        WH->>DB: Update payments (settled) & invoices (paid)
        WH->>DB: Update enrollment (active, valid_until)
        WH->>DB: Insert quota_ledgers (+N, idempotency_key: topup:paymentId)
        WH->>DB: Mark webhook_events (processed) & COMMIT TX
        WH-->>PGW: 200 OK (< 2 detik)
        WH->>APP: Enqueue WA kwitansi ke orang tua
    end
```

### 11.3 Daftar Edge Cases & Strategi Mitigasi

| # | Skenario / Edge Case | Mekanisme Mitigasi |
| :--- | :--- | :--- |
| **1** | **Webhook duplikat / datang tidak berurutan (*out-of-order*)** | `UNIQUE(provider, provider_event_id)` pada `webhook_events`; *no-op* bila status sudah `processed`. State transition guard menolak mengubah `paid` kembali menjadi `pending`/`expired`. |
| **2** | **Koreksi absensi setelah kuota terpotong** | Dilarang mengedit angka lama tanpa jejak. Buat entri balik `+1` (`manual_adjustment`) di `quota_ledgers` dalam transaksi DB + wajib mengisi `reason` → tersimpan di `audit_logs`. |
| **3** | **Internet / WA Gateway putus saat jam pulang** | Transaksi absensi tetap sukses di server (decoupled dari WA); notifikasi tertahan di queue dengan *exponential backoff* (15s, 1m, 5m, 15m, 1j). Jika tetap gagal, masuk `job_dlq` untuk tombol *Retry* admin. |
| **4** | **Anak pindah cabang / upgrade / downgrade paket di tengah jalan** | Tutup `enrollment` lama (`cancelled`/`completed`), hitung nilai sisa sesi, terbitkan `credit_notes` (`prorata_credit`, butuh approval `owner`), lalu buat `enrollment` baru dan terapkan kredit ke invoice baru. |
| **5** | **Double-booking ruangan atau tentor saat input jadwal paralel** | Validasi di service **dan** proteksi level DB (`EXCLUDE USING gist` atau transaksi lock) sehingga request bersamaan mengembalikan `409 Conflict` yang jelas. |
| **6** | **Refund parsial vs refund penuh** | `payments` tetap utuh. Buat `credit_notes` sesuai tipe (`refund_partial`/`refund_full`); total kumulatif credit note untuk 1 invoice dijaga ≤ `paid_idr` melalui `CHECK` logic di transaksi. |
| **7** | **Kuota habis namun anak tetap datang ke kelas** | Sistem **tidak memblokir check-in** (faktor keselamatan anak). Check-in tetap tercatat + WA tetap terkirim, namun memicu banner merah untuk admin agar segera follow-up perpanjangan paket. |
| **8** | **Satu orang tua memiliki 2+ anak (kembar / beda cabang)** | Relasi M:N `parent_student_links`. Portal ortu menyediakan *child switcher*; invoice dapat menggabungkan item lintas anak (opsional) dengan pemetaan jelas per enrollment. |
| **9** | **Tentor berhalangan mendadak < 1 jam sebelum kelas** | Admin menunjuk *substitute tutor* pada satu `class_sessions`; akses tentor pengganti otomatis terbuka untuk sesi tersebut tanpa membuka kelas lain, dan notifikasi internal terkirim. |
| **10** | **Siswa tidak sengaja scan QR 2× dalam < 2 menit di kiosk** | Debounce/cooldown idempoten 2–5 menit di endpoint `/api/kiosk/check`: scan kedua menampilkan pesan *"Halo, kamu sudah check-in pukul 15:58"* tanpa mengubah check-in menjadi check-out. |
| **11** | **Orang tua mencabut izin foto / meminta hapus data (UU PDP)** | Cabut `photo_publication` langsung menyembunyikan foto dari galeri/ekspor. Permintaan hapus menjalankan anonimisasi PII sambil mempertahankan angka agregat invoice & audit log wajib pajak. |
| **12** | **QR Code kartu siswa hilang atau difoto orang tak berhak** | Tombol **"Rotate QR"** pada profil anak (oleh ortu/admin) menaikkan `qr_version` & mengganti `qr_token_hash` sehingga kartu lama seketika tidak berlaku. |

---

## 12. Non-Functional Requirements, Keamanan & Kepatuhan (UU PDP)

### 12.1 Kepatuhan Privasi Anak (UU No. 27 Tahun 2022 — UU PDP)
- **Minimasi Data:** Anak PAUD/TK/SD tidak diwajibkan memiliki email, nomor HP, atau password sendiri.
- **Consent Eksplisit & Tercatat:** Persetujuan pemrosesan data, WA notification, dan publikasi foto disimpan lengkap dengan `policy_version`, waktu, dan `parent_id`.
- **Akses Berbasis Peran (Least Privilege):** Tentor hanya melihat data anak yang diperlukan untuk KBM; tidak ada akses ke nomor HP/alamat lengkap orang tua atau data pembayaran.
- **Retensi & Anonimisasi:** Data siswa tidak aktif > 24 bulan dapat diarsipkan atau di-anonimisasi sesuai kebijakan bimbel dan permintaan orang tua.

### 12.2 Keamanan Aplikasi & Infrastruktur
- **Enkripsi:** TLS 1.2/1.3 untuk seluruh traffic (HTTPS wajib), enkripsi *at-rest* pada PostgreSQL volume dan Object Storage (SSE-S3/R2).
- **Kredensial & Token:** Password di-hash oleh Better Auth (`scrypt`), PIN kiosk & kiosk token disimpan ter-hash (`scrypt`/`SHA-256` dengan pepper server). **Tidak pernah** menyimpan PIN/QR mentah di database.
- **File Upload Aman:** Validasi ekstensi, ukuran (maks. 10 MB untuk tugas/LKPD, 5 MB foto profil), dan *magic bytes*/MIME type di server. Bucket **100% private** — semua akses file lewat *presigned URL* berumur pendek (≤ 5 menit).
- **Proteksi Webhook & API:** Verifikasi signature HMAC dengan `crypto.timingSafeEqual`, rate limiting pada `/api/auth/*`, `/api/kiosk/check`, dan form `/trial` publik.
- **Security Headers (`next.config.ts`):** `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, dan `Content-Security-Policy` yang mengizinkan origin storage/payment secara spesifik.
- **Auditability:** `audit_logs` dan `quota_ledgers` bersifat *append-only* (disarankan PostgreSQL role aplikasi tanpa hak `UPDATE`/`DELETE` pada kedua tabel tersebut).

### 12.3 Target Performa, Ketersediaan & Backup/DR
- **Performa API & UI:**
  - Read API / RSC data fetch: P95 < **300 ms**.
  - Check-in kiosk: P95 < **400 ms**.
  - Webhook acknowledgement: P95 < **2 detik** (ideal < 500 ms).
  - Core Web Vitals portal orang tua/publik: LCP < 2.5s, INP < 200ms, CLS < 0.1 pada koneksi 4G.
- **Ketersediaan:** Uptime ≥ **99,5%** pada jam operasional (07.00–21.00 WIB).
- **Backup & Disaster Recovery:**
  - Automated daily full backup + continuous WAL archiving (Point-in-Time Recovery / PITR) PostgreSQL 19.
  - **RPO:** ≤ 15 menit · **RTO:** ≤ 2 jam.
  - Uji *restore* backup minimal 1× per kuartal.

### 12.4 Observability & Monitoring
- **Structured Logging (JSON):** Menggunakan `pino` dengan `requestId`, `branchId`, `userId`, *redaction* otomatis untuk password, token, cookie, dan nomor WA penuh.
- **Error Tracking:** Sentry (Next.js SDK) untuk frontend, RSC, API route, dan background worker.
- **Alerting:** Peringatan otomatis ke Slack/Telegram ops jika `job_dlq` bertambah, error webhook > 3× beruntun, latency `/api/health` > 1s, atau gagal backup DB.

---

## 13. Strategi Testing & Quality Gates

| Jenis Test | Tool | Cakupan Wajib | Target |
| :--- | :--- | :--- | :--- |
| **Unit Test** | Vitest | Perhitungan prorata `credit_note`, validasi Zod 4, deteksi `late`, state machine guards, generator jadwal + skip `holidays` | ≥ 85% coverage domain logic |
| **Integration Test (DB Riil)** | Vitest + PostgreSQL 19 (Docker/Testcontainers) | Idempotensi webhook 3× berturut-turut, transaksi `FOR UPDATE` kuota paralel (*race condition*), `EXCLUDE` bentrok jadwal, koreksi absen + `audit_logs` | 100% skenario finansial & kuota lulus |
| **Authorization / RBAC Test** | Vitest / Supertest | Uji matriks RBAC: `tutor` → `/billing` (`403`), `parent A` → data anak `parent B` (`403`/`404`), `admin branch 1` → data `branch 2` (`403`) | 0 kebocoran lintas role/cabang |
| **E2E Browser Test** | Playwright | Alur kritis: Lead → Trial → Konversi → Bayar (mock webhook) → Check-in QR kiosk → Koreksi absen → Publish Rapor PDF | Lulus di CI sebelum rilis |
| **Static Quality Gate** | TypeScript + ESLint | `tsc --noEmit`, `eslint`, `drizzle-kit check`, build `next build` | 0 error |

---

## 14. Konfigurasi Environment & Deployment

### 14.1 Daftar Environment Variables (`src/lib/env.ts` divalidasi Zod)

```env
# Aplikasi
NODE_ENV=production
NEXT_PUBLIC_APP_URL=https://app.bimbelkids.id
CRON_SECRET=<random-32-bytes>

# Database (PostgreSQL 19)
DATABASE_URL=postgresql://app_user:password@host:5432/bimbelkids?sslmode=require

# Better Auth
BETTER_AUTH_SECRET=<random-32-bytes>
BETTER_AUTH_URL=https://app.bimbelkids.id

# Enkripsi Internal (PIN/QR Pepper)
KIOSK_TOKEN_PEPPER=<random-32-bytes>

# Object Storage (S3 / Cloudflare R2)
S3_ENDPOINT=https://<account>.r2.cloudflarestorage.com
S3_REGION=auto
S3_BUCKET=bimbelkids-private
S3_ACCESS_KEY_ID=<key>
S3_SECRET_ACCESS_KEY=<secret>

# Payment Aggregator (Midtrans / Xendit)
PAYMENT_PROVIDER=midtrans
PAYMENT_SERVER_KEY=<key>
PAYMENT_WEBHOOK_SECRET=<secret>

# WhatsApp Gateway
WA_PROVIDER=meta_cloud
WA_API_URL=https://graph.facebook.com/...
WA_API_TOKEN=<token>
WA_WEBHOOK_SECRET=<secret>

# Email & Observability
RESEND_API_KEY=<key>
SENTRY_DSN=<dsn>
```

### 14.2 Topologi Deployment yang Direkomendasikan
- **App Next.js 16 + API:** Container Docker (Node 22/24 LTS) di VPS/Coolify/Cloud Run/Railway (atau Vercel jika *worker* dipisah ke service persisten).
- **Background Worker (`src/workers/index.ts`):** Service container terpisah dengan *graceful shutdown* agar job WA/PDF tidak terputus saat deploy.
- **Database:** Managed PostgreSQL **19.0** dengan backup harian & PITR (atau self-hosted dengan automated `pg_basebackup`/WAL-G ke object storage).
- **CI/CD Pipeline:** Lint + Typecheck + Unit/Integration Test (Postgres 19 service container) → `drizzle-kit migrate` (staging) → E2E smoke test → deploy produksi dengan *zero-downtime rollout*.

---

## 15. Rencana Rilis (Phased Rollout) & Mitigasi Risiko

| Fase | Estimasi | Deliverable Utama | Exit Criteria (Siap Lanjut) |
| :--- | :--- | :--- | :--- |
| **Fase 0: Fondasi & Setup** | 1 minggu | Repo Next.js 16.5 + React 19 + Tailwind v4 + shadcn/ui + Better Auth 1.7 + Drizzle 0.45 + Postgres 19, `proxy.ts`, RBAC `permissions.ts`, CI, design tokens, skema migrasi awal | Login/invite/org-switch jalan, matriks RBAC teruji, `/api/health` hijau |
| **Fase 1: MVP Operasional Inti** | 4–6 minggu | Master data, Lead & Trial + konversi, Multi-anak + Consent, Paket & `quota_ledgers`, Jadwal rutin + anti-bentrok, Absensi QR/PIN kiosk + WA notif queue, Invoice + Payment Gateway + Webhook idempoten, Audit log & DLQ | Pilot di 1 cabang nyata minimal 2 minggu tanpa selisih kuota & notifikasi WA ≥ 98% |
| **Fase 2: KBM, Evaluasi & Rapor** | 3–4 minggu | LKPD/materi, Tugas (PG/esai/upload foto & PDF + preview), Rubrik & behavior tag, Reschedule & makeup class penuh, Rapor mini PDF bulanan, Badge anak | ≥ 80% sesi memiliki evaluasi, rapor bulanan PDF terbit & terunduh ortu |
| **Fase 3: Scale & Retensi Multi-Cabang** | 3–4 minggu | Dashboard retensi & skor *churn*, analitik lintas cabang, *sibling discount* & *referral*, pengingat auto-renewal, anonimisasi UU PDP self-service, *2FA enforcement* owner | Siap onboarding ≥ 5 cabang / tenant SaaS |

### 15.1 Risiko Utama & Mitigasi
- **Ketergantungan Template WA Meta (Review Ditolak/Lama):** Daftarkan template kategori *Utility* sejak Fase 0; siapkan fallback notifikasi *in-app* + email.
- **Perbedaan Pola Operasional Tiap Bimbel:** Simpan parameter bisnis (`late_threshold_minutes`, `reschedule_cutoff_hours`, `deduct_on_absent`, `max_carry_over`) pada tabel `branches` / `packages`, jangan di-*hardcode*.
- **Resistensi Adaptasi Tentor/Admin Senior:** Sediakan UI tentor 1-tap, mode impor data siswa awal via CSV/Excel (validasi Zod + preview sebelum simpan), dan *seed* demo interaktif untuk pelatihan.
- **Kematangan Driver/RC Library:** Gunakan versi **stabil** `drizzle-orm@0.45.4` & `drizzle-kit@0.31.11` (hindari lini `1.0.0-rc` untuk produksi sampai rilis GA).

---

## 16. Acceptance Criteria / Definition of Done (DoD)

### 16.1 DoD Fungsional Kritis
- [ ] Orang tua menerima notifikasi WA *check-in* / *check-out* dalam **< 60 detik** setelah siswa scan QR/PIN di tablet kiosk.
- [ ] Scan QR/PIN yang sama 2× dalam rentang 2 menit **tidak** tercatat sebagai check-out instan dan **tidak** memotong kuota dua kali.
- [ ] Mengirim ulang payload webhook pembayaran sukses yang sama sebanyak **3×** (maupun paralel) tetap menghasilkan tepat **1** status `paid` dan tepat **1** entri `+N` di `quota_ledgers`.
- [ ] Webhook dengan HMAC signature tidak valid selalu ditolak dengan `401 Unauthorized` dan tercatat sebagai `signature_valid: false` di `webhook_events`.
- [ ] Koreksi absensi oleh admin/owner setelah kuota terpotong membuat entri penyesuaian baru di `quota_ledgers` + baris `audit_logs` berisi `actor_id`, `before_json`, `after_json`, dan `reason`.
- [ ] Tentor yang mengakses `/api/billing/*`, `/api/refunds/*`, atau halaman invoice selalu ditolak dengan **`403 Forbidden`**; orang tua tidak dapat membaca data anak keluarga lain.
- [ ] Pembuatan jadwal yang menabrak ruangan atau tentor yang sudah memiliki sesi aktif selalu mengembalikan `409 Conflict` beserta detail sesi bentrok.
- [ ] Orang tua dapat mengunduh PDF Rapor Mini Bulanan hanya untuk status `published` milik anaknya sendiri.
- [ ] Ketika WA gateway disimulasikan mati selama jam pulang, absensi tetap tersimpan sukses, notifikasi masuk antrean/DLQ, dan otomatis terkirim saat layanan pulih.
- [ ] Anak PAUD/TK dapat di-onboarding dan menggunakan kiosk QR/PIN tanpa wajib memiliki alamat email atau password.

### 16.2 DoD Teknis Global (Setiap Pull Request / Rilis)
- [ ] Seluruh validasi input melewati **Zod 4** di sisi server.
- [ ] Tidak ada operasi mutasi database finansial/kuota di luar `db.transaction(...)` dan `FOR UPDATE`.
- [ ] Semua route privat memvalidasi sesi & izin melalui `src/lib/dal.ts` (tidak hanya mengandalkan `proxy.ts`).
- [ ] `tsc --noEmit`, linter, migrasi Drizzle, unit/integration test RBAC & idempotensi lulus di CI.
- [ ] Tidak ada secret, token, atau PII anak tampil di log produksi atau commit repositori.
