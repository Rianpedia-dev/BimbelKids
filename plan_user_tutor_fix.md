# Plan Perbaikan & Pelengkapan Semua Halaman User & Tentor (BimbelKids OS)

> **Status:** Hasil audit kode aktual per **25 Desember 2026** terhadap seluruh route `tutor`, `parent`, `student`, `public`, dan `kiosk`, dibandingkan dengan [prd.md](file:///c:/Rianpedia_Project/BimbelKids/prd.md) dan [plan_frontend.md](file:///c:/Rianpedia_Project/BimbelKids/plan_frontend.md).
>
> **Target Stack:** Next.js `16.5.3` (App Router), React `19.3.1`, Tailwind CSS `4.3.5`, `shadcn/ui` v4 (`base-nova` / `@base-ui/react`), Tema **Grafana Labs Design System** (`#f4f4f6`, `#1b55f5`, `#ff671d`, `#fbe136`, `#3fc6eb`, Poppins + Inter), dan responsif penuh di semua perangkat (`360px` s.d. `1440px+`).

---

## 1. Ringkasan Eksekutif & Inventaris Halaman

### A. Status Route Saat Ini vs Kebutuhan PRD / Plan Frontend

| Area | Route | Status Saat Ini | Masalah Utama |
| :--- | :--- | :--- | :--- |
| **Tentor** | `/tutor` | Ada (perlu perbaikan) | Sapaan & nama hardcoded `"Kak Rina"`, belum ada filter hari ini/mendatang/selesai, double padding `Card`, warna `teal-*` lama |
| **Tentor** | `/tutor/schedules` | **BELUM ADA** | Tab `"Jadwal"` di [app-shell.tsx](file:///c:/Rianpedia_Project/BimbelKids/src/components/layout/app-shell.tsx#L92) mengarah ke `/schedules` (Admin shell!) |
| **Tentor** | `/tutor/sessions/[id]` | Ada (perlu perbaikan) | Tidak ada tombol `Check-out` + penjemput, state evaluasi tidak reset antar siswa, belum pakai `Sheet`/segmented score 1–4, breadcrumb `"Jadwal"` mengarah ke `/tutor` |
| **Tentor** | `/tutor/grading` | Ada (perlu perbaikan) | Initial state `score`/`feedback` tidak sync ke `activeSub`, belum ada filter/search/tombol `Kembalikan`, mobile belum pakai `Sheet` |
| **Tentor** | `/tutor/materials` | Ada (perlu perbaikan) | Belum ada filter/search, form upload minim (tanpa deskripsi/file/URL/sessionOrder), preview cuma `toast.info`, belum ada hapus/edit |
| **Tentor** | `/tutor/reports` | **BELUM ADA** | Editor rapor bulanan tentor (agregasi otomatis + narasi tentor + grafik kompetensi) belum dibuat |
| **Orang Tua** | `/parent` | Ada (perlu perbaikan) | Sapaan hardcoded `"Ibu Maya"`, 2 kartu pintasan sama-sama ke `/parent/consents`, `.find()` tidak sort terbaru, tag mentah bukan `<Badge>`, belum ada jadwal berikutnya & tugas aktif anak |
| **Orang Tua** | `/parent/children/[id]` | **BELUM ADA** | Profil lengkap anak, riwayat absensi, kartu QR + Rotate QR, dan **atur/ganti PIN 6 Digit** hilang dari portal orang tua |
| **Orang Tua** | `/parent/reschedule` | Ada (bug state!) | `sessionId` tidak reset saat ganti anak di `ChildSwitcher`, belum validasi cutoff `H-6 jam` & kuota izin `0`, belum ada `EmptyState` |
| **Orang Tua** | `/parent/invoices` | Ada (perlu perbaikan) | Belum ada rincian item/diskon/PPN, filter status, unduh PDF kwitansi, tombol `Cek Status Bayar`, dan tampilan instruksi QRIS/VA |
| **Orang Tua** | `/parent/reports` | Ada (perlu perbaikan) | Belum ada chart kompetensi Recharts, tombol PDF masih `toast`, double padding `Card` pada empty state |
| **Orang Tua** | `/parent/consents` | Ada (perlu perbaikan) | Permintaan hapus data tidak tersimpan ke state/status, belum ada link ke `/kebijakan-privasi` & breadcrumb, tidak ada akses dari bottom/top nav |
| **Siswa** | `/student` | Ada (bug filter!) | Filter tugas **hardcoded** `classGroupId === "grp-cal-b"`, header hardcoded `"Ruang Belajar Aisyah"`, belum ada bottom nav ramah anak |
| **Siswa** | `/student/tasks` | **BELUM ADA** | Halaman daftar semua tugas aktif & selesai (filter: `Belum Dikerjakan`, `Menunggu Nilai`, `Sudah Dinilai`) belum ada |
| **Siswa** | `/student/tasks/[id]` | Ada (perlu perbaikan) | Tipe `short_essay` belum didukung, kuis PG bisa kirim kosong tanpa peringatan, foto belum ada preview & validasi ukuran, belum menampilkan nilai/feedback tugas yang sudah dinilai |
| **Siswa** | `/student/badges` | Ada (perlu perbaikan) | Belum ada `EmptyState`, grid 2 kolom terlalu sempit/tinggi di `360px` (`p-6` + `py-5`), kontras dark mode warna pastel perlu diperkuat |
| **Publik** | `/` | Ada (bug search!) | Form search `<form action="/program">` mengirim `?q=...` yang **diabaikan** oleh `/program` |
| **Publik** | `/program` | Ada (perlu perbaikan) | Belum membaca `?q=`, belum ada filter cabang/usia/jenjang interaktif, double padding minor |
| **Publik** | `/trial` | Ada (perlu perbaikan) | Double padding `pt-6` + `py-5`, belum ada `aria-invalid`, belum ada link balik ke `/` atau `/program` di layar sukses, promo `EARLY2027` belum terhubung |
| **Publik** | `/kebijakan-privasi` | Ada (perlu perbaikan) | Double padding `CardContent`, belum ada tombol kembali & kontak DPO/admin privasi |
| **Kiosk** | `/kiosk/[branchSlug]` | Ada (perlu perbaikan) | Indikator `Online` hardcoded, belum ada `QrScanner` kamera nyata, belum ada keyboard fisik untuk PIN, tombol mode sesak di `<400px`, double padding `Card` |
| **Kiosk** | `/kiosk/pair` | **BELUM ADA** | Halaman pairing perangkat tablet cabang (`X-Kiosk-Token` cookie `HttpOnly`) belum dibuat |
| **Lintas Shell** | `/learning` → `/tutor/*` | **Bug UX Role** | Tombol admin `"Kelola / Upload Materi"` & `"Buka Panel Koreksi"` di [learning/page.tsx](file:///c:/Rianpedia_Project/BimbelKids/src/app/(app)/learning/page.tsx#L25) mengarah ke route `/tutor/*` sehingga admin keluar dari sidebar admin |

---

## 2. Prioritas Perbaikan (Roadmap Bertahap)

### Fase 1 — Perbaikan Bug Kritis & Shell Navigasi (P0)
1. **Perbaiki [app-shell.tsx](file:///c:/Rianpedia_Project/BimbelKids/src/components/layout/app-shell.tsx) untuk 3 Portal (`tutor`, `parent`, `student`):**
   - **Tentor Shell:**
     - Ubah tab `"Jadwal"` dari `/schedules` → `/tutor/schedules`.
     - Tambahkan akses ke `"Rapor"` (`/tutor/reports`) pada desktop topbar & menu mobile/drawer `"Lainnya"` (atau 5 tab rapi jika muat, tetap ≥44px touch target).
     - Tampilkan badge counter `ungradedCount` pada tab `"Tugas"`.
     - Ambil nama tentor & cabang secara dinamis dari `activeTutorId` (hapus hardcode `"Kak Rina"`).
     - Tambahkan toggle **Dark/Light Mode** & tautan **Keluar / Sign In** (konsisten dengan Admin shell).
   - **Orang Tua Shell:**
     - Tambahkan akses navigasi ke **Profil/QR & Privasi** (`/parent/children/${activeChildId}` dan `/parent/consents`) lewat menu avatar/dropdown atau sub-link header (tetap menjaga Bottom Nav 4–5 tab bersih di mobile).
     - Tambahkan badge counter `pendingInvoicesCount` pada tab `"Tagihan"`.
     - Pada mobile `<640px`, jika `parentChildren.length <= 1`, tampilkan info singkat anak (bukan bar switcher kosong).
     - Tambahkan toggle **Dark/Light Mode**.
   - **Siswa Shell:**
     - Ganti judul hardcoded `"Ruang Belajar Aisyah"` menjadi dinamis `` `Ruang Belajar ${activeStudent.nickname}` ``.
     - Tambahkan **Bottom Navigation ramah anak (3 tab besar)** di `<lg` dan pill nav di `>=lg`: `Belajar` (`/student`), `Tugas` (`/student/tasks`), `Bintangku` (`/student/badges`). Pastikan teks `"Bintangku"` tetap terlihat di mobile (`360px`+).
     - Tambahkan toggle **Dark/Light Mode**.
   - **Pemisahan Route Admin vs Tentor:**
     - Di [learning/page.tsx](file:///c:/Rianpedia_Project/BimbelKids/src/app/(app)/learning/page.tsx), sediakan route/panel khusus admin (`/learning/assignments` atau dialog di `/learning`) agar admin tidak terlempar ke `/tutor/materials` / `/tutor/grading`.
2. **Perbaiki Bug Data & State Kritis:**
   - [parent/reschedule/page.tsx](file:///c:/Rianpedia_Project/BimbelKids/src/app/(app)/parent/reschedule/page.tsx): reset `sessionId` otomatis saat `activeChildId` berubah + tampilkan status validasi `cutoff H-6 jam` & disable submit bila jatah izin habis (`0`) atau tanpa sesi.
   - [student/page.tsx](file:///c:/Rianpedia_Project/BimbelKids/src/app/(app)/student/page.tsx): ganti filter hardcoded `classGroupId === "grp-cal-b"` menjadi filter dinamis berdasarkan rombel tempat `student.id` terdaftar.
   - [tutor/sessions/[id]/page.tsx](file:///c:/Rianpedia_Project/BimbelKids/src/app/(app)/tutor/sessions/%5Bid%5D/page.tsx): reset / prefill state evaluasi sesuai `studentId` & evaluasi terakhir siswa yang dibuka; perbaiki breadcrumb `"Jadwal"` → `/tutor/schedules`.
   - [tutor/grading/page.tsx](file:///c:/Rianpedia_Project/BimbelKids/src/app/(app)/tutor/grading/page.tsx): sinkronkan `score` & `feedback` awal dengan `activeSub` saat mount/berubah.
   - [parent/page.tsx](file:///c:/Rianpedia_Project/BimbelKids/src/app/(app)/parent/page.tsx): urutkan `attendances` & `evaluations` berdasarkan timestamp terbaru sebelum `.find()`, perbaiki link kartu `"Kartu QR & PIN Anak"` → `/parent/children/${child.id}`.
   - [program/page.tsx](file:///c:/Rianpedia_Project/BimbelKids/src/app/(public)/program/page.tsx): hubungkan parameter `?q=` dari hero search bar di `/`.

---

### Fase 2 — Halaman yang Kurang (Gap Features dari PRD & Plan Frontend) (P1)

1. **`/tutor/schedules` — Kalender & Agenda Mengajar Tentor**
   - File baru: `src/app/(app)/tutor/schedules/page.tsx`
   - Fitur:
     - Tabs/Filter: `Hari Ini`, `Minggu Ini`, `Semua Mendatang`, `Selesai`.
     - Hanya menampilkan sesi milik `activeTutorId` (dan sesi *substitute* yang ditugaskan kepadanya) dengan badge `Pengganti`.
     - Menampilkan tanggal, jam, ruang, jumlah siswa, ringkasan topik, dan tombol cepat **Buka Sesi & Absen** → `/tutor/sessions/[id]`.
     - Tidak menampilkan data finansial, nomor WA ortu, atau tombol hapus/ganti tentor milik admin.
   - Responsif: stack vertikal di `<md`, grid 2 kolom di `md–lg`, 3 kolom / agenda grouped-by-date di `xl`.

2. **`/tutor/reports` — Editor Rapor Mini Bulanan Tentor**
   - File baru: `src/app/(app)/tutor/reports/page.tsx`
   - Fitur:
     - Filter per Rombel & Periode Bulan.
     - Menampilkan status pipeline (`Draft`, `Reviewed`, `Published`).
     - Split-view di desktop / `Sheet` di mobile:
       - Agregasi otomatis: Kehadiran (`x/y`), Tugas Tuntas (`x/y`), rata-rata skor rubrik (`Ketepatan`, `Kemandirian`, `Fokus`) dengan chart **Recharts** ringkas.
       - Editor `textarea` **Narasi Tentor** + tombol **Simpan Draft** / **Ajukan Review ke Admin**.
     - `Read-only` otomatis jika rapor sudah `Published` oleh admin.

3. **`/parent/children/[id]` — Profil Anak, Riwayat Kehadiran, Kartu QR & PIN 6 Digit**
   - File baru: `src/app/(app)/parent/children/[id]/page.tsx`
   - Fitur:
     - Guard: pastikan anak termasuk milik `activeParentId` (tampilkan `EmptyState` akses ditolak bila tidak cocok).
     - `Breadcrumb` (`Beranda` → `Profil ${child.nickname}`).
     - Ringkasan biodata, sekolah/kelas, level, sisa kuota (`Progress`), catatan alergi (`Alert`), dan tab/section:
       - **Kartu QR & Rotate QR** (`QrBadgeCard` + `ConfirmReasonDialog`).
       - **PIN Kiosk 6 Digit** (`InputOTP` 6 slot + dialog **Atur / Ganti PIN** dengan alasan audit & validasi 6 digit angka).
       - **Riwayat Kehadiran Terbaru** (responsif: card list di mobile, `Table` di `md+`).
       - **Pintasan** ke Consent Privasi (`/parent/consents`), Izin (`/parent/reschedule`), dan Rapor (`/parent/reports`).

4. **`/student/tasks` — Daftar Semua Tugas Siswa**
   - File baru: `src/app/(app)/student/tasks/page.tsx`
   - Fitur:
     - Tabs ramah anak: `Perlu Dikerjakan`, `Menunggu Nilai`, `Sudah Dinilai`.
     - Kartu besar penuh warna lembut dengan ikon tipe tugas (`Kuis Pilihan`, `Cerita Singkat`, `Foto Tugas`), tenggat, dan status badge + skor.
     - `EmptyState` ceria jika semua tugas sudah selesai (*"Yeay! Semua tugas beres! 🎉"*).

5. **`/kiosk/pair` — Aktivasi & Pairing Tablet Kiosk**
   - File baru: `src/app/kiosk/pair/page.tsx`
   - Fitur:
     - Form input/scan `Pairing Token` satu kali pakai (`X-Kiosk-Token` via `POST /api/kiosk/pair`).
     - Pilih cabang tujuan & tampilkan instruksi keamanan untuk admin cabang.
     - Tampilan gelap konsisten dengan `/kiosk/[branchSlug]` (`#2b2d32` → `#111317`, aksen `#1b55f5` & `#ff671d`).

6. **Komponen Shared Pendukung (yang masih kurang):**
   - `src/components/shared/file-uploader.tsx`: Drag-and-drop desktop + capture kamera mobile (`capture="environment"`), validasi ekstensi & ukuran (`<=10 MB`), preview thumbnail gambar/PDF, progress bar, dan opsi hapus/ganti file.
   - `src/components/shared/qr-scanner.tsx`: Dynamic import (`ssr: false`), pilihan kamera belakang/depan, fallback ramah bila izin kamera ditolak atau browser tidak mendukung.

---

### Fase 3 — Penyempurnaan UX & Komponen `shadcn/ui` di Setiap Halaman (P1)

#### A. Portal Tentor
- **`/tutor`:**
  - Sapaan dinamis nama tentor + ringkasan cepat **3 kartu KPI** (`Sesi Hari Ini`, `Tugas Perlu Dinilai`, `Draft Rapor`) dengan link ke `/tutor/schedules`, `/tutor/grading`, dan `/tutor/reports`.
  - Tabs ringkas: `Hari Ini`, `Mendatang`, `Selesai`.
  - Tambah `EmptyState` & hilangkan `CardContent p-4` double padding (`Card py-0`).
- **`/tutor/sessions/[id]`:**
  - Tambahkan tombol **Check-out** + dialog pilihan penjemput (`Mama / Ibu`, `Papa / Ayah`, `Kakek / Nenek`, `Wali / Lainnya`) pada siswa yang sudah `Hadir`/`Telat`.
  - Ubah dialog **Evaluasi Rubrik** menjadi **`Sheet`** (right side di desktop, bottom/full nyaman di mobile) dengan:
    - Tombol skor **1–4** ramah sentuh (pengganti `<Input type="number">`).
    - Multi-select behavior tag memakai shadcn `Badge`/`Button`.
    - Reset & prefill otomatis jika siswa sudah pernah dievaluasi pada sesi ini.
  - Tampilkan indikator kecil jika siswa sudah diberi evaluasi / badge hari ini.
  - Privasi UU PDP: pastikan 0 data finansial & 0 nomor WA orang tua bocor.
- **`/tutor/grading`:**
  - Tambahkan **Filter Tabs** (`Semua`, `Perlu Dinilai`, `Sudah Dinilai`, `Perlu Revisi`) + kolom `Input` pencarian nama siswa/judul tugas.
  - Sinkronkan `score` dan `feedback` dengan `activeSub` via `useEffect`.
  - Tambahkan tombol **"Kembalikan untuk Revisi"** (disamping `"Simpan Nilai"`).
  - Pada `<768px` (mobile), tampilkan panel koreksi di dalam **`Sheet`** agar pengguna tidak perlu scroll jauh bolak-balik!
  - Tambahkan `EmptyState` saat filter kosong.
- **`/tutor/materials`:**
  - Tambahkan filter **Program/Level**, **Format (`Semua`/`PDF`/`Video`)**, dan **Pencarian**.
  - Perluas dialog **Tambah Materi** dengan `FileUploader` (untuk PDF/gambar), input `URL HTTPS` (untuk Video Link), `Textarea` deskripsi, dan `sessionOrder`.
  - Buat **Dialog Preview** sungguhan (menampilkan detail, deskripsi, preview PDF/embed link aman, tombol buka tab baru).
  - Tambahkan aksi **Hapus** dengan `AlertDialog` konfirmasi.

#### B. Portal Orang Tua
- **`/parent`:**
  - Sapaan dinamis dari `activeParentId`.
  - Urutkan `attendances` & `evaluations` berdasarkan timestamp terbaru.
  - Tambahkan kartu **Jadwal Berikutnya** + tombol cepat **Ajukan Izin** (`/parent/reschedule`) dan **Tugas Aktif Anak**.
  - Perbaiki 2 kartu pintasan: `"Kartu QR & PIN Anak"` → `/parent/children/${child.id}` dan `"Consent Privasi"` → `/parent/consents`.
  - Ganti tag perilaku `<span>` mentah dengan `<Badge variant="secondary">`.
  - Gunakan `Card py-0` pada kartu ringkas agar padding simetris.
- **`/parent/reschedule`:**
  - Sync `sessionId` dengan `useEffect` saat `activeChildId` berubah.
  - Hitung & tampilkan indikator waktu tersisa menuju sesi (`cutoff H-6 jam`): tampilkan `Alert` peringatan dan nonaktifkan submit bila terlambat atau jatah izin habis (`0`).
  - Tambahkan `EmptyState` jika belum ada sesi aktif atau riwayat izin.
- **`/parent/invoices`:**
  - Tambahkan `Tabs` filter (`Semua`, `Menunggu / Jatuh Tempo`, `Lunas`).
  - Tambahkan tombol **Detail Invoice** (`Dialog` rincian item, subtotal, diskon promo, total).
  - Pada dialog pembayaran: tampilkan simulasi **QR code QRIS** (`qrcode.react`) atau **Virtual Account** + tombol salin nomor VA + tombol **Cek Status Bayar** dan **Unduh PDF Kwitansi** (`/api/invoices/${id}/pdf`).
- **`/parent/reports`:**
  - Tambahkan chart **Recharts** ringkas (`Ketepatan`, `Kemandirian`, `Fokus`) di dalam kartu rapor.
  - Hubungkan tombol **Unduh PDF Rapor** ke preview dialog / endpoint `/api/reports/${id}/pdf`.
  - Perbaiki padding `EmptyState` & warna `bg-teal-50/70` → aksen Grafana `#edf2ff`/`bg-muted/60`.
- **`/parent/consents`:**
  - Tambahkan `Breadcrumb`, tautan langsung ke `/kebijakan-privasi` dan `/parent/children/${child.id}`.
  - Simpan status pengajuan **Hapus / Anonimisasi Data** ke state (tampilkan `Alert` status `"Menunggu verifikasi Owner"` setelah diajukan).
  - Pastikan toggle `Switch` menggunakan label `htmlFor`/`id` yang aksesibel.

#### C. Portal Siswa
- **`/student`:**
  - Filter tugas berdasarkan rombel nyata milik `activeStudentId` (hapus hardcode `"grp-cal-b"`).
  - Tampilkan maksimal 3 tugas terbaru dengan tombol `"Lihat Semua Tugas"` → `/student/tasks`.
  - Ganti warna `teal-*` ke palet Grafana lembut (`#edf2ff`, `#d1e3f7`, `#fbe136`, `#d0e5c2`) agar ceria namun tetap selaras dengan brand.
- **`/student/tasks/[id]`:**
  - Tambahkan dukungan tipe tugas **`short_essay`** (`Textarea` besar + hitungan karakter ramah anak).
  - Pada kuis PG (`multiple_choice`): tampilkan progres `"2 / 3 soal terjawab"` dan cegah kirim kosong (atau tampilkan `AlertDialog` konfirmasi jika belum semua dijawab).
  - Pada `file_upload`: gunakan `FileUploader` dengan preview foto, validasi ukuran/tipe, dan tombol ganti foto.
  - Jika tugas sudah `graded` atau `submitted`, tampilkan kartu status nilai & feedback positif dari tentor (alih-alih membiarkan siswa mengisi ulang dari nol tanpa konteks).
- **`/student/badges`:**
  - Tambahkan `EmptyState` jika belum ada bintang.
  - Perbaiki spacing grid di `360px` (`Card py-0`, `CardContent p-3.5 sm:p-5`, ikon `h-12 w-12 sm:h-16 sm:w-16`).
  - Pastikan teks memiliki kontras tinggi di **light mode** maupun **dark mode**.

#### D. Halaman Publik & Kiosk
- **`/`:**
  - Pastikan link `ROLE_CARDS` menampilkan **Portal Siswa** juga (sekarang hanya 4 kartu: Admin, Tentor, Orang Tua, Kiosk — belum ada pintu masuk demo ke `/student`!). Bisa tambahkan kartu ke-5 atau pill shortcut di bawah role cards.
  - Cek ukuran font hero & spacing input search di `360px`–`430px`.
- **`/program`:**
  - Ubah menjadi halaman interaktif dengan filter **Pencarian (`?q=`)**, **Jenjang/Usia**, dan **Cabang**, plus `EmptyState` bila pencarian tidak menemukan program.
  - Tambahkan CTA `"Daftar Trial"` per program yang meneruskan `?programId=...` ke `/trial` agar langsung ter-prefill!
- **`/trial`:**
  - Baca `?programId=` untuk prefill otomatis pilihan program.
  - Hapus double padding (`Card py-0` atau hapus `pt-6`), tambahkan `aria-invalid` pada field error, dan tambahkan tombol `"Kembali ke Beranda"` / `"Lihat Program"` di kartu sukses.
  - Tampilkan chip info kode promo `EARLY2027` agar konsisten dengan banner pengumuman di header publik.
- **`/kebijakan-privasi`:**
  - Perbaiki double padding `CardContent` (`Card py-0`), tambahkan `Breadcrumb`/tombol kembali, dan kartu kontak admin privasi / DPO.
- **`/kiosk/[branchSlug]`:**
  - Gunakan status jaringan real-time (`navigator.onLine` + event listener `online`/`offline`).
  - Integrasikan `QrScanner` (dynamic import `ssr: false`) dengan toggle kamera + fallback input manual kode siswa.
  - Tambahkan listener keyboard fisik (`0-9`, `Backspace`, `Escape`) saat tab `PIN` aktif.
  - Perbaiki label tombol mode di `<400px` (`"Scan QR"` / `"PIN 6 Digit"`) & hapus double padding `Card`.
  - Tambahkan link halus ke `/kiosk/pair` bagi admin yang menyiapkan perangkat baru.

---

### Fase 4 — Audit Tema Grafana, `Card` Padding & Responsivitas Lintas Perangkat (P2)

#### A. Audit Double Vertical Padding `Card` + `CardContent` (Semua Halaman User/Tutor/Publik/Kiosk)
Hapus padding ganda (`Card` v4 `py-5` + `CardContent p-4/p-5/p-6/pt-6`) dengan menambahkan `py-0` pada `<Card>` atau menghapus override `p-*` pada `<CardContent>` di file-file berikut:
- [tutor/page.tsx](file:///c:/Rianpedia_Project/BimbelKids/src/app/(app)/tutor/page.tsx)
- [tutor/sessions/[id]/page.tsx](file:///c:/Rianpedia_Project/BimbelKids/src/app/(app)/tutor/sessions/%5Bid%5D/page.tsx)
- [tutor/materials/page.tsx](file:///c:/Rianpedia_Project/BimbelKids/src/app/(app)/tutor/materials/page.tsx)
- [parent/page.tsx](file:///c:/Rianpedia_Project/BimbelKids/src/app/(app)/parent/page.tsx)
- [parent/invoices/page.tsx](file:///c:/Rianpedia_Project/BimbelKids/src/app/(app)/parent/invoices/page.tsx)
- [parent/reschedule/page.tsx](file:///c:/Rianpedia_Project/BimbelKids/src/app/(app)/parent/reschedule/page.tsx)
- [parent/reports/page.tsx](file:///c:/Rianpedia_Project/BimbelKids/src/app/(app)/parent/reports/page.tsx)
- [student/page.tsx](file:///c:/Rianpedia_Project/BimbelKids/src/app/(app)/student/page.tsx)
- [student/badges/page.tsx](file:///c:/Rianpedia_Project/BimbelKids/src/app/(app)/student/badges/page.tsx)
- [student/tasks/[id]/page.tsx](file:///c:/Rianpedia_Project/BimbelKids/src/app/(app)/student/tasks/%5Bid%5D/page.tsx)
- [program/page.tsx](file:///c:/Rianpedia_Project/BimbelKids/src/app/(public)/program/page.tsx)
- [trial/page.tsx](file:///c:/Rianpedia_Project/BimbelKids/src/app/(public)/trial/page.tsx)
- [kebijakan-privasi/page.tsx](file:///c:/Rianpedia_Project/BimbelKids/src/app/(public)/kebijakan-privasi/page.tsx)
- [kiosk/[branchSlug]/page.tsx](file:///c:/Rianpedia_Project/BimbelKids/src/app/kiosk/%5BbranchSlug%5D/page.tsx)

#### B. Penyelarasan Warna Grafana Labs (Hapus Sisa `teal-*`)
- Ganti `bg-teal-50`, `text-teal-800`, `border-teal-200`, `text-teal-200` di halaman `tutor`, `parent`, `student`, dan `kiosk` dengan token tema Grafana (`bg-accent`, `bg-[#edf2ff]`, `text-primary`, `bg-card`, `border-border`, `text-[#d1e3f7]`, `bg-[#fbe136]`).

#### C. Matriks Responsivitas Wajib untuk Semua Device

| Breakpoint | Contoh Perangkat | Standar Layout & Uji |
| :--- | :--- | :--- |
| **`360px – 430px`** | Mobile kecil & standar (Android / iPhone) | 1 kolom penuh, touch target `≥44px`, Bottom Nav + `safe-area-inset-bottom`, dialog/sheet max `90dvh`, `overflow-x-clip`, tanpa teks terpotong |
| **`640px – 767px`** | Mobile landscape / phablet | KPI & kartu aksi 2 kolom, form 2 kolom, tombol mode kiosk tidak wrapping aneh |
| **`768px – 1023px`** | iPad Portrait / Tablet | Split-view (`tutor/grading`, `parent/reschedule`) proporsional, `student/badges` 3 kolom, tabel riwayat tampil rapi |
| **`1024px – 1279px`** | iPad Landscape / Laptop kecil | Top nav portal aktif menggantikan bottom nav, grid 2–3 kolom lega, `kiosk` 2 panel sejajar (`3:2`) |
| **`1280px – 1440px+`** | Desktop standar & lebar | `max-w-5xl` untuk portal (nyaman dibaca), `max-w-[1280px]` publik, whitespace seimbang ala Grafana Labs |

---

## 3. Perubahan State / Store yang Diperlukan (`src/context/demo-store.tsx` & `src/types/domain.ts`)

1. Tambah helper & state untuk:
   - `submitDataDeletionRequest(studentId, reason)` + status pada objek siswa/consent.
   - `returnSubmission(submissionId, feedback)` (status `"returned"` untuk revisi tugas di `/tutor/grading`).
   - `deleteMaterial(materialId)` di `/tutor/materials`.
   - `submitReportDraft(reportId, narrative)` & `submitReportForReview(reportId)` di `/tutor/reports`.
   - `recordCheckOut(sessionId, studentId, pickedUpBy)` di `/tutor/sessions/[id]`.
   - Pastikan `short_essay` submission ter-handle di `submitAssignment`.
   - Pastikan `student.classGroupIds` atau lookup lewat `sessions` dipakai dinamis di `/student` dan `/student/tasks`.

---

## 4. Checklist Verifikasi Setelah Implementasi

- [ ] **Navigasi & Shell:** Tidak ada link di `/tutor` yang masuk ke shell Admin, tidak ada link di `/learning` yang melempar Admin ke shell Tentor, semua portal menampilkan nama pengguna dinamis & toggle tema.
- [ ] **Route Lengkap:** `/tutor/schedules`, `/tutor/reports`, `/parent/children/[id]`, `/student/tasks`, dan `/kiosk/pair` tersedia & bisa diakses tanpa 404.
- [ ] **Privasi UU PDP:** Nol nomor WA orang tua / alamat rumah / nominal invoice tampil di seluruh halaman `/tutor/**`.
- [ ] **Shadcn/ui & Tema:** 0 double vertical padding `Card`+`CardContent`, 0 `teal-*` sisa konflik, semua aksi destruktif memakai `AlertDialog`/`ConfirmReasonDialog`, semua modal/sheet mobile nyaman.
- [ ] **Build & Test:** `npm run typecheck`, `$env:CI=''; npm test`, dan `npm run build` lulus tanpa error.
- [ ] **Visual QA:** Uji semua halaman di viewport `360px`, `768px`, `1024px`, dan `1440px` (baik *light mode* maupun *dark mode*).
