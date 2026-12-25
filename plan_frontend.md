# Plan Implementasi Frontend — BimbelKids OS

- **Versi:** 1.0 (Implementation Blueprint)
- **Referensi Utama:** [prd.md](file:///c:/Rianpedia_Project/BimbelKids/prd.md) · Pasangan Backend: [Plan_backend.md](file:///c:/Rianpedia_Project/BimbelKids/Plan_backend.md)
- **Target Stack Frontend:** Next.js `16.5.3` (App Router) · React `19.3.1` · TypeScript `5.x` (`strict: true`) · Tailwind CSS `4.3.5` · shadcn/ui (`shadcn` `4.24.1`, `style: "base-nova"`) · Better Auth Client `1.7.32` · Zod `4.6.7` · React Hook Form · TanStack Table · Recharts · `lucide-react`

---

## Daftar Isi

1. [Prinsip Arsitektur & Batas Kerja Frontend](#1-prinsip-arsitektur--batas-kerja-frontend)
2. [Setup Fondasi, Package & Konfigurasi](#2-setup-fondasi-package--konfigurasi)
3. [Design System, Token Warna & Aksesibilitas](#3-design-system-token-warna--aksesibilitas)
4. [Struktur Direktori & Pola Komponen](#4-struktur-direktori--pola-komponen)
5. [Layout, Navigasi & Sitemap per Role](#5-layout-navigasi--sitemap-per-role)
6. [Rencana Implementasi Bertahap (Fase FE-0 s.d. FE-3)](#6-rencana-implementasi-bertahap-fase-fe-0-sd-fe-3)
7. [Katalog Komponen Reusable & Utilitas Klien](#7-katalog-komponen-reusable--utilitas-klien)
8. [Matriks Kontrak Data Frontend ↔ Backend](#8-matriks-kontrak-data-frontend--backend)
9. [Keamanan Sisi Klien & Target Performa](#9-keamanan-sisi-klien--target-performa)
10. [Strategi Testing Frontend](#10-strategi-testing-frontend)
11. [Checklist Definition of Done (DoD) Frontend](#11-checklist-definition-of-done-dod-frontend)

---

## 1. Prinsip Arsitektur & Batas Kerja Frontend

### 1.1 Tanggung Jawab Frontend
- Menyajikan antarmuka **responsif & PWA-ready** untuk 5 persona: `owner`, `admin_branch`, `tutor`, `parent`, dan `student`, ditambah layar penuh **Tablet Kiosk** cabang.
- Menggunakan **React Server Components (RSC)** secara default untuk pengambilan data awal yang cepat dan aman; gunakan `'use client'` hanya untuk interaktivitas (form, scanner QR, kalender interaktif, grafik, dialog, tabel sort/filter lokal).
- Melakukan validasi UX instan dengan **skema Zod 4 yang sama** (`src/features/*/schemas.ts`) dengan backend.
- Menangani 4 state UI wajib di setiap halaman/widget: **Loading (Skeleton/Suspense)**, **Empty State (dengan CTA)**, **Error State (ramah & aksi retry)**, dan **Success State**.
- Memastikan seluruh format angka/uang (Rupiah bulat), tanggal/jam (sesuai `branches.timezone`, default `Asia/Jakarta`), serta status badge konsisten di seluruh aplikasi.

### 1.2 Batas Tegas (Yang Tidak Boleh Dilakukan di Frontend)
- **Dilarang** mengandalkan penyembunyian tombol/menu atau `proxy.ts` sebagai pengaman otorisasi (penegakan RBAC wajib di server/DAL — lihat [Plan_backend.md](file:///c:/Rianpedia_Project/BimbelKids/Plan_backend.md)).
- **Dilarang** menghitung saldo kuota final, nominal tagihan akhir, diskon prorata, atau status `paid` secara otoritatif di client (hanya tampilkan *estimasi preview*; nilai final selalu berasal dari response server).
- **Dilarang** menyimpan secret, token kiosk permanen tanpa perlindungan perangkat, atau PII anak sensitif di `localStorage` / `sessionStorage`.
- **Dilarang** mengirim payload base64 file besar melalui Server Actions; unggahan file wajib lewat *presigned PUT URL* (`/api/uploads/presign`) ke bucket private S3/R2.

---

## 2. Setup Fondasi, Package & Konfigurasi

### 2.1 Inisialisasi & Paket Frontend
```bash
# Project & UI stack utama
npx create-next-app@latest bimbelkids --typescript --tailwind --eslint --app --src-dir --turbopack
cd bimbelkids

# Inisialisasi shadcn/ui v4 (jangan pakai package lama shadcn-ui)
npx shadcn@latest init --defaults --base base

# Paket UI, Form, Tabel, Chart, QR & Utilitas
npm install zod@latest react-hook-form @hookform/resolvers @tanstack/react-table recharts lucide-react date-fns sonner
npm install html5-qrcode # atau @zxing/browser untuk scan QR di tablet kiosk
npm install browser-image-compression # kompresi foto tugas dari HP sebelum presigned upload
npm install cmdk # command palette Ctrl+K admin
npm install qrcode.react # render kartu QR siswa untuk print
```

### 2.2 Daftar Komponen shadcn/ui yang Dipasang per Kelompok
Jalankan `npx shadcn@latest add ...` bertahap sesuai kebutuhan:
- **Layout & Navigasi:** `sidebar`, `sheet`, `breadcrumb`, `tabs`, `separator`, `dropdown-menu`, `command`, `collapsible`, `avatar`, `scroll-area`
- **Form & Input:** `button`, `input`, `textarea`, `label`, `select`, `combobox` (command+popover), `checkbox`, `radio-group`, `switch`, `calendar`, `popover`, `form`, `input-otp` (untuk PIN kiosk 6 digit & 2FA)
- **Data Display:** `table`, `card`, `badge`, `skeleton`, `progress`, `chart`, `tooltip`, `accordion`
- **Feedback & Overlay:** `dialog`, `alert-dialog`, `drawer`, `sonner` (toast), `alert`, `empty`

### 2.3 Konfigurasi `components.json` (Acuan Tailwind CSS v4)
```json
{
  "$schema": "https://ui.shadcn.com/schema.json",
  "style": "base-nova",
  "rsc": true,
  "tsx": true,
  "tailwind": {
    "config": "",
    "css": "src/app/globals.css",
    "baseColor": "neutral",
    "cssVariables": true
  },
  "aliases": {
    "components": "@/components",
    "utils": "@/lib/utils",
    "ui": "@/components/ui",
    "lib": "@/lib",
    "hooks": "@/hooks"
  },
  "iconLibrary": "lucide"
}
```
> **Catatan:** Pada Tailwind CSS `4.3.5`, `tailwind.config` dikosongkan (`""`) karena seluruh tema diatur langsung di `src/app/globals.css` melalui `@theme inline`.

### 2.4 Client Auth SDK (`src/lib/auth-client.ts`)
```ts
import { createAuthClient } from "better-auth/react";
import { organizationClient, twoFactorClient } from "better-auth/client/plugins";

export const authClient = createAuthClient({
  baseURL: process.env.NEXT_PUBLIC_APP_URL,
  plugins: [
    organizationClient(),
    twoFactorClient(),
  ],
});

export const {
  signIn,
  signUp,
  signOut,
  useSession,
  organization,
} = authClient;
```

### 2.5 Konfigurasi `next.config.ts` (Aspek Frontend)
- Aktifkan `cacheComponents: true` (pengganti `experimental.dynamicIO` / `useCache` pada Next.js 16).
- Konfigurasi `images.remotePatterns` terbatas untuk domain CDN/bucket presigned jika dibutuhkan; utamakan `unoptimized` atau proxy route `/api/files/[...key]` untuk file privat berumur pendek agar tidak tersimpan di image cache publik.
- Atur PWA manifest (`src/app/manifest.ts`) agar *portal orang tua*, *tentor*, dan *kiosk* mudah dipasang ke layar utama tablet/HP.

---

## 3. Design System, Token Warna & Aksesibilitas

### 3.1 Karakter Visual per Segmen Pengguna
- **Admin / Owner (`desktop-first`):** Bersih, padat informasi namun lega dibaca, mendukung *light* (default) dan *dark mode*.
- **Tentor (`mobile-first`):** Kontras jelas di ruang kelas terang, tombol besar mudah ditekan 1 tangan (*thumb zone*).
- **Orang Tua (`mobile-first`):** Hangat, ramah, menenangkan—status keamanan anak (sudah tiba/dijemput) langsung terlihat *above the fold*.
- **Siswa & Kiosk (`tablet-first`):** Ikon besar, kalimat pendek positif, warna ceria terkendali, *light mode* kontras tinggi.

### 3.2 Design Tokens (`src/app/globals.css` — Tailwind v4)
- Gunakan font ramah baca melalui `next/font/google`: **`Plus Jakarta Sans`** (display/heading) dan **`Inter`** (body/UI/angka tabular `tabular-nums` untuk nominal & kuota).
- Token semantik via CSS variables di `:root` dan `@theme inline`:
  - `--primary`: Biru-teal lembut (kepercayaan pendidikan & profesional)
  - `--secondary`: Netral hangat untuk kartu sekunder
  - `--accent`: Kuning/amber lembut untuk *badge* anak & sorotan pengingat
  - `--success`: Hijau emerald (`present`, `paid`, `published`, `active`)
  - `--warning`: Amber (`late`, `pending`, `low_quota`, `at_risk`)
  - `--destructive`: Merah lembut (`absent`, `expired`, `overdue`, `failed`, `dead_letter`)
  - `--muted-foreground`: Kontras rasio minimal **4.5:1** terhadap latar
  - `--radius`: `0.75rem` (sedikit membulat agar terasa ramah anak namun tetap rapi di tabel admin)

### 3.3 Standar Status Badge Terpusat (`src/components/shared/status-badge.tsx`)
Buat 1 komponen mapping deterministik untuk seluruh enum PRD agar tidak ada perbedaan warna/label antar halaman:
- `lead_status`: `new` (Baru), `contacted` (Dihubungi), `trial_scheduled` (Trial Terjadwal), `trial_completed` (Trial Selesai), `no_show` (Tidak Hadir), `converted` (Terdaftar), `lost` (Batal)
- `attendance_status`: `present` (Hadir), `late` (Terlambat), `excused` (Izin), `absent` (Alpha)
- `invoice_status`: `draft`, `pending`, `paid`, `partially_refunded`, `refunded`, `expired`, `void`
- `reschedule_status`: `pending_approval`, `approved`, `rejected`, `cancelled`, `makeup_completed`, `makeup_no_show`
- `enrollment_status`, `report_status`, `notification_status`, `credit_note_status`

### 3.4 Pedoman Aksesibilitas (WCAG 2.1 AA)
- Area sentuh tombol pada portal Tentor, Ortu, Siswa, dan Kiosk minimal **`44px × 44px`** (keypad PIN kiosk minimal **`68px × 68px`**).
- Semua tombol ikon-only wajib memiliki `aria-label`.
- Fokus keyboard terlihat jelas (`focus-visible:ring-2`).
- Animasi kiosk/badge menghormati `prefers-reduced-motion`.
- Error validasi form tampil tepat di bawah field terkait dan terhubung via `aria-describedby`.

---

## 4. Struktur Direktori & Pola Komponen

```text
src/
├── app/
│   ├── globals.css
│   ├── layout.tsx                    # Font, ThemeProvider, Toaster, TooltipProvider
│   ├── manifest.ts                   # Konfigurasi PWA ringan
│   ├── not-found.tsx                 # 404 ramah pengguna
│   ├── error.tsx                     # Root error boundary
│   ├── (public)/                     # SSR/Cached publik ('use cache' untuk katalog)
│   ├── (auth)/                       # Sign-in, Sign-up, Forgot/Reset, Invite, 2FA
│   ├── (app)/                        # Guarded shell (redirect di proxy.ts + verify di layout RSC)
│   │   ├── layout.tsx                # Session check + role routing guard
│   │   ├── dashboard/
│   │   ├── leads/
│   │   ├── students/
│   │   ├── schedules/
│   │   ├── attendance/
│   │   ├── learning/
│   │   ├── billing/
│   │   ├── reports/
│   │   ├── settings/
│   │   ├── tutor/
│   │   ├── parent/
│   │   └── student/
│   └── kiosk/[branchSlug]/
│       ├── layout.tsx                # Fullscreen kiosk tanpa sidebar
│       └── page.tsx
├── components/
│   ├── ui/                           # Hasil CLI shadcn
│   ├── layout/                       # AppSidebar, BranchSwitcher, MobileBottomNav, CommandPalette
│   └── shared/                       # Komponen lintas fitur (lihat Bagian 7)
├── features/                         # Colocation komponen UI + hooks + schemas per modul
│   ├── auth/components/
│   ├── leads/components/
│   ├── students/components/
│   ├── enrollment/components/
│   ├── scheduling/components/
│   ├── attendance/components/
│   ├── learning/components/
│   ├── billing/components/
│   ├── reports/components/
│   └── settings/components/
├── hooks/
│   ├── use-branch-timezone.ts
│   ├── use-debounce.ts
│   ├── use-media-query.ts
│   └── use-kiosk-sound.ts
└── lib/
    ├── auth-client.ts
    ├── formatters.ts                 # formatIDR, formatDateBranch, formatRelativeTime
    └── status-maps.ts                # Label & varian warna semua enum PRD
```

### 4.1 Pola State & Data Fetching
- **Initial load & filter list halaman:** Gunakan URL search params (`?page=1&status=pending&q=...`) yang dibaca langsung di RSC page agar link mudah dibagikan, tombol *back/forward* browser bekerja, dan pagination tetap server-side.
- **Mutasi form sederhana/menengah:** `React Hook Form` + `zodResolver(schema)` → panggil Server Action → tampilkan `toast.success`/`toast.error` → tangani `fieldErrors` dari response Server Action kembali ke `form.setError`.
- **Absen 1-tap tentor:** Gunakan `useOptimistic` agar status langsung berpindah instan di layar tablet/HP tentor, lalu sinkronkan atau rollback otomatis jika Server Action mengembalikan error.
- **Streaming:** Bungkus widget dashboard yang agak berat (chart pendapatan, churn list, ringkasan cabang) dengan `<Suspense fallback={<WidgetSkeleton />}>`.

---

## 5. Layout, Navigasi & Sitemap per Role

### 5.1 Shell Navigasi

| Route Group | Peran | Struktur Navigasi | Fitur Shell Utama |
| :--- | :--- | :--- | :--- |
| `(public)` | Tamu / Calon Ortu | Top navbar sederhana + sticky CTA mobile | Switcher cabang di form trial, footer kebijakan privasi |
| `(auth)` | Belum login | Centered card tunggal | Brand logo, tautan bantuan WA |
| `(app)` Admin | `owner`, `admin_branch` | Collapsible Sidebar + Topbar | **Branch Switcher** (Better Auth org), `Ctrl+K` Command Palette, badge counter DLQ & pending reschedule, avatar menu + dark mode |
| `(app)/tutor` | `tutor` | Topbar ringkas + **Bottom Navigation (4 tab)** | `Hari Ini`, `Jadwal`, `Tugas`, `Materi` |
| `(app)/parent` | `parent` | Topbar dengan **Child Switcher** + **Bottom Navigation (4 tab)** | `Beranda`, `Jadwal`, `Tagihan`, `Rapor` |
| `(app)/student` | `student` | Header ramah anak + 3 kartu navigasi besar | `Belajar`, `Tugas`, `Bintangku` |
| `/kiosk/[branchSlug]` | Perangkat Cabang | Layar penuh tanpa navigasi keluar | Jam real-time, indikator status online/offline, tombol toggle Scan QR / Input PIN |

### 5.2 Aturan Redirect Pasca-Login
Setelah login sukses, arahkan pengguna berdasarkan role aktif:
- `owner` / `admin_branch` → `/dashboard`
- `tutor` → `/tutor`
- `parent` → `/parent`
- `student` → `/student`

---

## 6. Rencana Implementasi Bertahap (Fase FE-0 s.d. FE-3)

### Fase FE-0: Fondasi UI, Design System & Auth (Minggu 1)
**Target:** Seluruh shell layout, komponen dasar, dan halaman autentikasi siap pakai.

- [ ] Setup project Next.js `16.5.3`, Tailwind CSS `4.3.5`, `shadcn@4.24.1`, `components.json`, font `Plus Jakarta Sans` + `Inter`.
- [ ] Definisikan `@theme inline` tokens, `src/lib/formatters.ts` (IDR, tanggal zona waktu cabang, inisial nama), dan `src/lib/status-maps.ts`.
- [ ] Bangun `ThemeProvider`, `Toaster`, `ErrorBoundary`, `not-found.tsx`, `error.tsx`, dan komponen shared inti (`StatusBadge`, `PageHeader`, `ConfirmReasonDialog`, `DataTable`, `EmptyState`, `CurrencyText`).
- [ ] **Halaman Auth (`(auth)`):**
  - `/sign-in`: Form email + password, toggle lihat password, pesan error ramah, dukungan redirect `?callbackUrl=...`, serta alur verifikasi **2FA (Input OTP)** bila aktif.
  - `/sign-up`: Registrasi mandiri khusus orang tua + centang persetujuan kebijakan privasi.
  - `/forgot-password` & `/reset-password`: Reset password via token email.
  - `/accept-invite?id=...`: Terima undangan staf (`admin_branch` / `tutor`) ke cabang terkait dan buat password.
- [ ] **Layout Shells:**
  - Sidebar Admin/Owner + `BranchSwitcher` (panggil `organization.setActive`).
  - `CommandPalette` (`Ctrl+K`) untuk lompat cepat ke siswa, kelas, invoice, atau menu.
  - Mobile Bottom Nav untuk `/tutor` dan `/parent` (dengan `ChildSwitcher`).
  - Layout fullscreen `/kiosk/[branchSlug]` + halaman pairing token perangkat pertama kali (form aktivasi `X-Kiosk-Token` tersimpan aman di cookie `HttpOnly` via endpoint pairing backend).

**Kriteria Selesai FE-0:** Login/logout/switch cabang/2FA berjalan mulus, responsif di desktop `1440px` dan mobile `390px`, tidak ada error hydration atau TypeScript.

---

### Fase FE-1: MVP Operasional Inti (Minggu 2–6)

#### 1. Halaman Publik & Lead Capture (`(public)`)
- **`/` (Landing Page):** Hero hangat, keunggulan 6 fase (keamanan check-in WA, rapor bulanan, kuota transparan), testimoni, CTA daftar trial. Memanfaatkan `'use cache'`.
- **`/program`:** Daftar program & jenjang publik per cabang (filter usia/jenjang).
- **`/trial`:** Form daftar kelas uji coba cepat (validasi Zod: nama ortu, nomor WA Indonesia E.164, cabang, nama & usia anak, minat program, catatan). Tampilkan layar sukses dengan nomor referensi & estimasi follow-up admin.
- **`/kebijakan-privasi`:** Dokumen ringkas kepatuhan UU PDP & perlindungan data anak (mudah dibaca orang tua).

#### 2. Dashboard Owner / Admin (`/dashboard`)
- Baris KPI Cards (skeleton streaming terpisah): Siswa Aktif, Kehadiran Hari Ini (%), Pendapatan Bulan Ini (`paid_idr`), Invoice Pending/Overdue, Lead Baru.
- Panel **Perlu Tindakan Hari Ini**: Trial hari ini, siswa kuota ≤ 2, invoice jatuh tempo ≤ 3 hari, pengajuan reschedule pending, alert `job_dlq > 0`.
- Chart **Tren Kehadiran 14 Hari** & **Pendapatan 6 Bulan** (Recharts via shadcn `chart`).
- Daftar **Sesi Kelas Berlangsung / Berikutnya Hari Ini** dengan tautan cepat ke absensi.

#### 3. Modul Lead & Trial (`/leads`)
- Toggle tampilan **Kanban Pipeline** (`new`, `contacted`, `trial_scheduled`, `trial_completed`, `no_show`) dan **Data Table** (filter status, cabang, rentang tanggal, pencarian nama/WA).
- Drawer/Halaman Detail Lead (`/leads/[id]`):
  - Riwayat status & catatan follow-up.
  - Modal **Jadwalkan Sesi Trial** (pilih tanggal, jam, ruang, tentor — tampilkan pesan jelas jika backend mengembalikan `409 Conflict` jadwal bentrok).
  - Form **Observasi Tentor** (slider/rating 1–5: fokus, baca/tulis, hitung/logika, respons; rekomendasi program & level).
  - Modal **Konversi 1-Klik ke Siswa Aktif**: preview/input data ortu (opsi tautkan ke akun ortu yang sudah ada jika nomor WA cocok), profil anak, centang `student_consents` awal, pilih paket & kelas, lalu generate draft invoice.
  - Modal tandai `lost` (pilihan alasan wajib).

#### 4. Modul Siswa, Orang Tua & Kuota Ledger (`/students`)
- **`/students`:** DataTable server-side dengan filter level, status enrollment, status kuota (`Semua`, `Kuota ≤ 2`, `Expired < 7 hari`, `Menunggak`). Tombol **Tambah Siswa** & impor CSV (opsional Fase 1 akhir: upload → preview validasi Zod per baris → konfirmasi impor).
- **`/students/[id]`:** Halaman profil bertab:
  - **Ringkasan:** Biodata anak, catatan alergi/khusus (tampil dengan highlight kuning jelas), daftar wali (`parent_student_links`), status consent UU PDP.
  - **Kartu QR & PIN Kiosk:** Preview `QrBadgeCard` siap cetak (A6/ID card), tombol **Rotate QR** (`ConfirmReasonDialog`), tombol **Reset/Atur PIN 6 Digit** (hanya kirim ke server, tidak pernah ditampilkan ulang).
  - **Enrollment & Quota Ledger:** Daftar enrollment aktif/riwayat, progress bar sisa sesi & masa berlaku, tabel **Ledger Kuota Immutable** (`+`/`-`, saldo setelah transaksi, referensi sesi/pembayaran, aktor, alasan), serta tombol **Penyesuaian Kuota Manual** (wajib isi alasan → audit log).
  - **Riwayat Kehadiran** & **Tagihan**.
  - *(Tanpa tab sensitif untuk role `tutor` — tentor diarahkan ke tampilan ringkas di `/tutor`.)*

#### 5. Modul Jadwal & Sesi Kelas (`/schedules`)
- Tampilan **Kalender Mingguan & Harian** (filter per ruang, per tentor, atau per rombel). Tandai visual hari libur (`holidays`) dan warna status sesi (`scheduled`, `in_progress`, `completed`, `cancelled`, `makeup`).
- Tab **Rombel (`class_groups`)**: CRUD rombel, assign tentor utama/cadangan, tambah/keluarkan siswa dari rombel dengan indikator okupansi (`6/8 kursi`).
- Modal **Generator Jadwal Rutin**: pilih hari, jam mulai, durasi, tanggal mulai, jumlah minggu → preview daftar tanggal (otomatis menandai tanggal yang dilewati karena `holidays`) → submit.
- Drawer Detail Sesi:
  - Ubah ruang/jam (tangani error `409` bentrok ruang/tentor dengan menampilkan nama sesi yang bertabrakan).
  - Tombol **Ganti Tentor Sementara (*Substitute Tutor*)** khusus 1 sesi.
  - Tombol **Batalkan Sesi** (wajib alasan).

#### 6. Modul Absensi & Tablet Kiosk (`/attendance` & `/kiosk/[branchSlug]`)
- **`/attendance` (Admin/Owner):** Rekap harian lintas kelas, filter status (`present`, `late`, `excused`, `absent`) & metode (`qr_kiosk`, `pin_kiosk`, `tutor_manual`). Tombol **Koreksi Absensi** yang membuka `ConfirmReasonDialog` (menjelaskan dampak ke `quota_ledgers` bila sebelumnya sudah memotong sesi).
- **`/kiosk/[branchSlug]` (Tablet Cabang):**
  - Layar besar kontras tinggi dengan sapaan cabang & jam WIB/WITA/WIT live.
  - **Mode Default — Scan QR Kamera:** Live preview kamera (`html5-qrcode`/`@zxing`), bingkai panduan jelas, dukungan kamera depan/belakang.
  - **Mode Alternatif — Input PIN 6 Digit:** Numeric keypad besar (`68px × 68px`) dengan `InputOTP` tersamarkan (`••••••`) + opsi input kode siswa bila ada bentrok PIN (atau PIN unik per cabang).
  - **Feedback Overlay (Auto-dismiss 4 detik):**
    - Check-in sukses: *"Selamat datang, [Nama Panggilan]! Kamu tiba pukul 15:58."* + suara *chime* lembut.
    - Check-out sukses: *"Sampai jumpa, [Nama Panggilan]! Bukti pulang sudah dikirim ke orang tua."* (opsional pilih penjemput cepat: Mama/Papa/Wali/Lainnya).
    - Cooldown duplikat (< 2–5 menit): kartu biru informatif *"Kamu baru saja check-in pukul 15:58."*
    - Kuota ≤ 1 / tunggakan: **tetap sukses check-in**, tampilkan indikator titik kecil untuk admin tanpa mempermalukan anak di layar kiosk!
    - Offline / network error: tampilkan status jelas agar admin beralih ke input manual.

#### 7. Modul Billing, Invoice & Credit Note (`/billing`)
- **`/billing`:** Tab `Invoice`, `Pembayaran`, `Credit Note / Refund`. Summary cards: Total Terbayar Bulan Ini, Pending, Overdue.
- **`/billing/[id]`:** Detail invoice berdesain rapi mirip dokumen resmi:
  - Rincian item (`invoice_items`), subtotal, diskon, total, dibayar, kredit diterapkan, sisa tagihan.
  - Tombol **Terbitkan Invoice & Buat Link Bayar**, **Catat Pembayaran Manual** (metode Tunai/Transfer Bank + upload bukti via presigned URL), **Void Invoice** (wajib alasan), **Unduh PDF** (buka `/api/invoices/[id]/pdf`).
  - Panel **Credit Note / Refund**: Admin mengajukan (`pending_approval`), Owner memiliki tombol **Setujui / Tolak** (wajib alasan).
  - Riwayat event pembayaran terkait.

#### 8. Pengaturan Cabang, Master Data, DLQ & Audit Log (`/settings/*`)
- `/settings/branches`: CRUD cabang, slug kiosk, timezone, `late_threshold_minutes`, `reschedule_cutoff_hours`, WA CS, logo.
- `/settings/master`: Tab `Ruangan`, `Program & Level`, `Paket & Kebijakan Kuota`, `Hari Libur`.
- `/settings/staff`: Daftar staf per cabang, undang staf (`admin_branch`/`tutor`), ubah role/cabang, hapus akses.
- `/settings/kiosk`: Daftar tablet kiosk terdaftar, generate token pairing baru (tampil 1× saja), status `last_seen_at`, tombol **Revoke**.
- `/settings/notifications`: Tabel `notification_logs` (filter `failed`/`dead_letter`) + Tab **DLQ** dengan tombol **Retry Job** dan preview error payload.
- `/settings/audit-logs`: Viewer *read-only* tabel `audit_logs` (filter aksi, entitas, aktor, tanggal) + modal diff JSON *Before vs After*.

#### 9. Portal Tentor MVP (`/tutor`)
- `/tutor`: Kartu **Sesi Hari Ini** (waktu, ruang, jumlah siswa, badge bila sesi *substitute*), ringkasan tugas belum dinilai (placeholder rapi di MVP).
- `/tutor/sessions/[id]`: Daftar siswa sebagai kartu besar *mobile-friendly* — tombol 1-tap `Hadir` / `Telat` / `Izin` / `Alpha` (`useOptimistic`), tombol catat `Check-out`, peringatan halus jika kuota siswa ≤ 1, serta textarea **Catatan Ringkas Sesi** (topik & fokus hari ini). **Tidak ada** tampilan nominal tagihan atau nomor WA ortu.

#### 10. Portal Orang Tua MVP (`/parent`)
- `/parent`: `ChildSwitcher` di header; kartu status besar **Hari Ini** (*"Sudah Tiba 15:58"* / *"Belum Jadwal"* / *"Sudah Dijemput 17:32"*), sisa kuota sesi & tanggal berlaku (`progress bar` + banner pengingat ramah jika ≤ 2 sesi), dan daftar tagihan pending dengan tombol **Bayar Sekarang**.
- `/parent/children/[id]`: Profil anak, riwayat kehadiran terbaru, kartu **QR Code Anak** + tombol **Rotate QR** bila kartu hilang + atur/ganti **PIN 6 Digit**.
- `/parent/invoices`: Daftar invoice + detail + tombol bayar (buka modal/redirect ke payment URL aggregator untuk QRIS/VA/E-Wallet) + polling status otomatis atau tombol *Cek Status Bayar* saat kembali dari halaman pembayaran + unduh PDF kwitansi.
- `/parent/consents`: Toggle persetujuan `data_processing` (wajib), `whatsapp_notification`, dan `photo_publication` (opsional) dengan teks kebijakan jelas dan timestamp terakhir diperbarui.

---

### Fase FE-2: KBM, Tugas, Reschedule & Rapor PDF (Minggu 7–10)

- **Repositori Materi/LKPD (`/learning` & `/tutor/materials`):** Filter berdasarkan Program/Level/Pertemuan, form tambah materi (upload PDF/gambar via `FileUploader` presigned atau tautan eksternal), preview PDF/gambar dalam modal (`<iframe>`/viewer aman).
- **Tugas & Kuis (`/learning/assignments`, `/tutor/grading`):**
  - Builder tugas dinamis: `multiple_choice` (tambah opsi & tandai jawaban benar), `short_essay`, `file_upload`.
  - Halaman **Koreksi Submission Tentor:** split-view (desktop) atau sheet (mobile) menampilkan preview foto tulisan tangan/PDF siswa di kiri + input skor rubrik, feedback teks, dan tombol `Kembalikan` / `Simpan Nilai` di kanan.
- **Evaluasi Rubrik, Behavior Tag & Badge Anak:**
  - Di `/tutor/sessions/[id]`, tambahkan drawer evaluasi cepat per anak: skor 1–4 (`Ketepatan`, `Kemandirian`, `Fokus`), multi-select *behavior tag* chips, catatan kekuatan & latihan di rumah, serta tombol beri **Badge Apresiasi**.
- **Workflow Reschedule & Makeup Class:**
  - `/parent/reschedule`: Form ajukan izin (tampilkan sisa jatah izin bulan ini & batas jam `cutoff`), lihat status pengajuan.
  - Panel **Antrean Reschedule** di `/schedules` (Admin): approve dengan memilih sesi pengganti (`makeup_session`) atau buat sesi makeup baru, atau tolak dengan alasan.
- **Rapor Mini Bulanan:**
  - `/reports`: Generator batch draft rapor per rombel/bulan, status pipeline (`draft` → `reviewed` → `published`).
  - Editor Rapor Tentor (`/tutor/reports` atau modal di `/reports`): preview agregasi otomatis (kehadiran, tugas, chart kompetensi Recharts) + edit narasi tentor.
  - Publish Rapor (Admin/Owner) + preview & tombol unduh PDF (`/api/reports/[id]/pdf`).
  - `/parent/reports`: Galeri rapor bulanan `published` + tombol unduh PDF.
- **Portal Siswa (`/student`):**
  - `/student`: Sapaan nama panggilan, jadwal berikutnya, daftar tugas aktif dengan ikon besar.
  - `/student/tasks/[id]`: Kerjakan kuis PG ramah sentuh, tulis esai singkat, atau **ambil foto langsung dari kamera HP/tablet** untuk unggah jawaban LKPD (dengan kompresi klien & preview sebelum kirim).
  - `/student/badges`: Lemari bintang/badge berwarna dengan animasi lembut (menghormati `prefers-reduced-motion`).

---

### Fase FE-3: Scale, Retensi Multi-Cabang & Privasi Lanjutan (Minggu 11–14)

- **Dashboard Retensi & Risiko Churn (`/reports/retention`):** Daftar siswa `at_risk` dengan badge alasan transparan (`2× Alpha`, `Hadir < 65%`, `Kuota ≤ 1`, `Tunggakan > 7 hari`), filter per cabang/tentor, tombol aksi cepat *Follow-up WA* / *Buat Link Renewal*.
- **Analitik Lintas Cabang (`/reports/analytics` — khusus `owner`):** Perbandingan antar cabang (pendapatan bersih, okupansi kursi, konversi lead→siswa, *renewal rate*, jam mengajar tentor) + ekspor CSV.
- **Promo / Sibling Discount / Referral UI:** Input kode promo pada form invoice/konversi lead & halaman pengaturan kode promo di `/settings/promos`.
- **Self-Service Privasi & Keamanan Lanjutan:**
  - Halaman permintaan **Hapus/Anonimisasi Data Anak (UU PDP)** di `/parent/consents` + panel approval & eksekusi di `/settings/privacy` (Owner).
  - Banner & modal pengaktifan **2FA Wajib** bagi akun `owner` di `/settings/security`.

---

## 7. Katalog Komponen Reusable & Utilitas Klien

| Komponen / File | Lokasi | Fungsi & Detail Teknis |
| :--- | :--- | :--- |
| **`DataTable`** | `components/shared/data-table.tsx` | Wrapper TanStack Table + shadcn `table` dengan server-side pagination, sorting, search debounce, loading skeleton, dan slot filter toolbar. |
| **`FileUploader`** | `components/shared/file-uploader.tsx` | Drag-drop + tombol kamera mobile; validasi ekstensi & ukuran (≤10 MB / ≤5 MB foto); kompresi gambar otomatis (`browser-image-compression`); alur `POST /api/uploads/presign` → `PUT` langsung ke R2/S3 dengan progress bar & preview. |
| **`QrScanner`** | `components/shared/qr-scanner.tsx` | Dynamic import (`ssr: false`) agar tidak membebani bundle SSR; pilih kamera depan/belakang, deteksi izin kamera ditolak dengan pesan ramah. |
| **`QrBadgeCard`** | `components/shared/qr-badge-card.tsx` | Kartu siswa printable (`qrcode.react` + `window.print()` CSS `@media print`) berisi logo cabang, nama panggilan, kode siswa, dan QR. |
| **`ConfirmReasonDialog`** | `components/shared/confirm-reason-dialog.tsx` | Modal konfirmasi wajib isi alasan (min. 5 karakter) untuk seluruh aksi audit: koreksi absen, adjust kuota, void invoice, approve/reject refund, revoke QR. |
| **`StatusBadge`** | `components/shared/status-badge.tsx` | Mapping terpusat label bahasa Indonesia & warna untuk semua enum PRD. |
| **`CurrencyText`** | `components/shared/currency-text.tsx` | Format Rupiah (`Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 })`) dengan `tabular-nums`. |
| **`DateTimeBranch`** | `components/shared/date-time-branch.tsx` | Format tanggal/jam sesuai `branch.timezone` (`WIB`/`WITA`/`WIT`) agar tidak meleset saat browser di zona waktu berbeda. |
| **`ChildSwitcher`** | `components/layout/child-switcher.tsx` | Dropdown/pill switcher di Portal Ortu untuk berpindah antar anak (menyimpan pilihan aktif di URL/state). |
| **`BranchSwitcher`** | `components/layout/branch-switcher.tsx` | Dropdown ganti cabang aktif Better Auth (`organization.setActive`) + `router.refresh()`. |

---

## 8. Matriks Kontrak Data Frontend ↔ Backend

Tabel ringkas referensi integrasi (spesifikasi lengkap kontrak ada di [Plan_backend.md](file:///c:/Rianpedia_Project/BimbelKids/Plan_backend.md)):

| Modul Frontend | Mekanisme Konsumsi | Endpoint / Server Action Utama | Error Code Penting yang Ditangani UI |
| :--- | :--- | :--- | :--- |
| Auth & Cabang | Better Auth Client + `/api/auth/[...all]` | `signIn`, `signUp`, `signOut`, `organization.*`, `twoFactor.*` | `401`, `429` (cooldown login) |
| Lead & Trial | Server Actions (`features/leads/actions.ts`) | `createPublicLead`, `updateLeadStatus`, `scheduleTrial`, `submitTrialObservation`, `convertLeadToStudent` | `400` (fieldErrors), `409` (jadwal trial bentrok), `429` (anti-spam) |
| Siswa & Kuota | Server Actions (`features/students/`, `features/enrollment/`) | `upsertStudent`, `rotateStudentQr`, `setStudentKioskPin`, `adjustQuotaLedger`, `updateConsent` | `403`, `422` (saldo negatif ditolak) |
| Jadwal | Server Actions (`features/scheduling/actions.ts`) | `generateRecurringSessions`, `updateSession`, `assignSubstituteTutor`, `cancelSession`, `reviewReschedule` | `409` (ruang/tentor bentrok), `422` (kapasitas ruang penuh / kuota izin habis) |
| Absensi & Kiosk | `POST /api/kiosk/check` + Server Actions | `recordAttendance`, `correctAttendance`, `saveSessionNote` | `401` (token kiosk invalid), `429` (rate limit PIN), cooldown duplikat |
| Pembelajaran | `POST /api/uploads/presign` + `GET /api/files/[...key]` + Actions | `createMaterial`, `createAssignment`, `submitAssignment`, `gradeSubmission`, `saveEvaluation`, `awardBadge` | `400` (MIME/size invalid), `403` |
| Billing | Actions + `GET /api/invoices/[id]/pdf` | `createInvoice`, `issuePaymentLink`, `recordManualPayment`, `voidInvoice`, `requestCreditNote`, `reviewCreditNote` | `403` (tentor/admin non-owner), `409` (state transition invalid), `422` (refund > paid) |
| Rapor & Settings | Actions + `GET /api/reports/[id]/pdf` | `generateMonthlyReports`, `saveReportNarrative`, `publishReport`, `retryDlqJob`, `pairKioskDevice`, `revokeKioskDevice` | `403`, `404` |

---

## 9. Keamanan Sisi Klien & Target Performa

### 9.1 Checklist Keamanan Frontend
- Seluruh input HTML/catatan teks di-render sebagai teks React standar (tanpa `dangerouslySetInnerHTML`).
- Link eksternal (materi video/payment URL) divalidasi skema `https://` dan memakai `rel="noopener noreferrer"`.
- Data publik di halaman `(public)` tidak boleh menyertakan ID internal sensitif atau daftar cabang non-aktif.
- Tidak ada secret server yang diawali `NEXT_PUBLIC_`.

### 9.2 Target Performa & Optimasi Bundle
- **Core Web Vitals (Portal Ortu & Publik, jaringan 4G):**
  - LCP **< 2.5 detik** · INP **< 200 ms** · CLS **< 0.1**
- **Code Splitting:** Gunakan `next/dynamic` (`ssr: false`) untuk `QrScanner`, `Recharts`, dan PDF viewer agar bundle halaman login/parent tetap ringan.
- **Image Handling:** Gunakan `next/image` untuk aset publik/statis; gunakan kompresi klien pada upload foto tugas agar hemat kuota pengguna.

---

## 10. Strategi Testing Frontend

| Level Test | Tool | Fokus Uji |
| :--- | :--- | :--- |
| **Unit / Component Test** | Vitest + React Testing Library | `formatIDR`, `DateTimeBranch`, `StatusBadge`, validasi form Zod (lead, reschedule, credit note), keypad PIN kiosk & state cooldown. |
| **E2E Critical Flows** | Playwright | 1. Daftar trial publik → jadwal & konversi lead.<br>2. Login admin → buat jadwal → validasi error bentrok `409`.<br>3. Kiosk QR/PIN → check-in → scan ulang 2× (cooldown).<br>4. Tentor `/tutor` → absen 1-tap → pastikan menu `/billing` ditolak `403`.<br>5. Ortu `/parent` → lihat status anak, ubah consent foto, unduh rapor PDF published. |
| **Responsive & A11y** | Playwright Viewports (`1440×900`, `768×1024`, `390×844`) + `@axe-core/playwright` | Pastikan tidak ada overflow horizontal, tombol sentuh ≥ 44px, kontras teks lulus WCAG AA pada halaman utama & kiosk. |

---

## 11. Checklist Definition of Done (DoD) Frontend

- [ ] Seluruh route di peta halaman Fase terkait berfungsi lengkap dengan state **Loading**, **Empty**, **Error**, dan **Success**.
- [ ] Semua form menggunakan **Zod 4** yang sama dengan backend dan menampilkan error per-field secara jelas dalam Bahasa Indonesia.
- [ ] Seluruh tampilan tanggal/jam mengikuti `branches.timezone` dan nominal uang dalam format Rupiah bulat (`tabular-nums`).
- [ ] Tidak ada tombol destruktif/audit (`koreksi absen`, `adjust kuota`, `void`, `refund`, `rotate QR`) tanpa `ConfirmReasonDialog`.
- [ ] `tsc --noEmit`, `eslint`, dan `next build` lulus tanpa error.
- [ ] Skenario Playwright utama serta pengecekan mobile `390px` & tablet kiosk `768px/1024px` lulus tanpa overflow atau elemen terpotong.
- [ ] Tidak ada data sensitif orang tua/finansial yang tampil di halaman `tutor` atau `student`.
