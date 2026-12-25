# Plan Perbaikan Layout Desktop & Responsivitas Semua Halaman (BimbelKids OS)

> **Sumber Audit:** Temuan langsung dari screenshot `http://localhost:3000/parent/children/std-raka` pada layar desktop lebar (`~1920px`) serta audit seluruh `max-w-*`, grid, komponen `Progress`, dan enum mentah di `src/`.
>
> **Tujuan:** Membuat **setiap halaman** di semua role (**Admin**, **Tentor**, **Orang Tua**, **Siswa**, **Publik**, **Kiosk**) tampil **proporsional, penuh secara terukur, rapi, dan seimbang** dari layar laptop (`1024px–1280px`), desktop standar (`1440px`), hingga layar lebar (`1920px+`), tanpa ruang kosong berlebihan di kiri/kanan.

---

## 1. Masalah Sistemik Utama (Akar Masalah)

### A. Lebar Kontainer Terlalu Sempit di Desktop ([app-shell.tsx](file:///c:/Rianpedia_Project/BimbelKids/src/components/layout/app-shell.tsx))
| Portal | Saat Ini | Masalah di Layar 1440px–1920px | Target Baru |
| :--- | :--- | :--- | :--- |
| **Admin** | `max-w-[1440px]` | Sudah baik, perlu `lg:px-8` & rata kiri konsisten | `w-full max-w-[1440px]` |
| **Tentor** | `max-w-5xl` (`1024px`) | Terlalu sempit, menyisakan margin kosong besar | `w-full max-w-[1440px]` |
| **Orang Tua** | `max-w-4xl` (`896px`) | **Sangat sempit** (~400px ruang kosong kiri & kanan pada 1920px!) | `w-full max-w-[1440px]` |
| **Siswa** | `max-w-4xl` (`896px`) | **Sangat sempit** saat dibuka di laptop/desktop | `w-full max-w-[1280px]` |

- **Perubahan tambahan di [app-shell.tsx](file:///c:/Rianpedia_Project/BimbelKids/src/components/layout/app-shell.tsx):**
  - Tambahkan `px-4 sm:px-6 lg:px-8 py-5 lg:py-6` yang seragam di semua portal agar jarak konten ke sidebar selalu rapi.
  - Perpendek label footer sidebar `"Keluar / Halaman Login"` → `"Keluar"` dengan `pb-4` rapi agar tidak menumpuk dengan sudut bawah layar / dev indicator.
  - Pertimbangkan `items-stretch` pada grid kartu agar kartu sejajar kiri-kanan selalu sama tinggi.

### B. Bug Visual `<Progress>` Track & Indicator ([progress.tsx](file:///c:/Rianpedia_Project/BimbelKids/src/components/ui/progress.tsx))
- **Penyebab:** Caller memakai `<Progress value={pct} className="h-2.5" />`, tetapi `className` masuk ke `ProgressPrimitive.Root` (pembungkus luar), sementara `ProgressTrack` di-hardcode `h-1` (`4px` sangat tipis!). Akibatnya bar kuota `Sisa 2 / 8` terlihat hampir kosong/tidak terbaca di *dark mode*.
- **Perbaikan:** Ubah default `ProgressTrack` menjadi `h-2 w-full bg-subtle` (8px jelas, kontras aman di *light* & *dark*) dan dukung prop `trackClassName` opsional agar tinggi/warna track bisa dikontrol langsung.

### C. Raw Database Enum Masih Tampil Mentah ke User ([status-maps.ts](file:///c:/Rianpedia_Project/BimbelKids/src/lib/status-maps.ts))
Tambahkan map terpusat agar tidak ada kode underscore mentah di UI:
- `ATTENDANCE_METHOD_LABEL`: `qr_kiosk` → `"QR Kiosk"`, `pin_kiosk` → `"PIN Kiosk"`, `tutor_manual` → `"Manual Tentor"`, `admin_manual` → `"Manual Admin"`.
- `ASSIGNMENT_TYPE_LABEL`: `multiple_choice` → `"Kuis Pilihan"`, `short_essay` → `"Cerita Singkat"`, `file_upload` → `"Foto Tugas"`.
- Dipasang di:
  - [parent/children/[id]/page.tsx](file:///c:/Rianpedia_Project/BimbelKids/src/app/(app)/parent/children/%5Bid%5D/page.tsx) (kolom `Metode`)
  - [parent/page.tsx](file:///c:/Rianpedia_Project/BimbelKids/src/app/(app)/parent/page.tsx) (banner status hari ini)
  - [students/[id]/page.tsx](file:///c:/Rianpedia_Project/BimbelKids/src/app/(app)/students/%5Bid%5D/page.tsx) (tab Riwayat)
  - [attendance/page.tsx](file:///c:/Rianpedia_Project/BimbelKids/src/app/(app)/attendance/page.tsx) (tabel & kartu mobile)
  - [learning/page.tsx](file:///c:/Rianpedia_Project/BimbelKids/src/app/(app)/learning/page.tsx) (badge tipe tugas)

---

## 2. Plan Perbaikan Desktop per Halaman (Lengkap)

### A. Portal Orang Tua (`/parent/**`)

| Halaman | Masalah Desktop Saat Ini | Rencana Perbaikan |
| :--- | :--- | :--- |
| **`/parent`** | Terjepit di `max-w-4xl`; kartu kuota & jadwal hanya `md:grid-cols-2`; banyak ruang kosong di kiri-kanan | • Ikut kontainer baru `max-w-[1440px]`.<br>• Baris utama (status hari ini + kuota): `lg:grid-cols-12` (status `lg:col-span-7`, kuota/tagihan `lg:col-span-5`).<br>• Baris bawah (jadwal berikutnya, catatan tentor, bintang): `md:grid-cols-2 xl:grid-cols-3` sejajar tinggi (`h-full`).<br>• Pakai `ATTENDANCE_METHOD_LABEL`. |
| **`/parent/children/[id]`** | Terjepit di `max-w-4xl` (lihat screenshot); `Progress` hampir tak terlihat; `qr_kiosk` mentah; tab `Kartu QR` & `PIN Kiosk` membentang 1 kolom penuh yang sangat lebar | • Ikut kontainer `max-w-[1440px]`.<br>• Tab `Profil & Kehadiran`: baris atas `md:grid-cols-2` (`items-stretch`), tabel riwayat full width dengan padding sel konsisten & `ATTENDANCE_METHOD_LABEL`.<br>• Tab `Kartu QR`: `lg:grid-cols-12` (Kartu QR `lg:col-span-5`, panduan penggunaan & tombol `Cetak`/`Rotate` `lg:col-span-7`) agar tidak tampak kosong di layar lebar.<br>• Tab `PIN Kiosk`: `lg:grid-cols-2` (status PIN kiri, panduan & aksi atur PIN kanan).<br>• Hapus `CardDescription` redundan agar tinggi kedua kartu rapi & setara. |
| **`/parent/reschedule`** | Form + riwayat di `max-w-4xl` terasa sesak di laptop 1280px | • Ikut kontainer `max-w-[1440px]`.<br>• Grid `lg:grid-cols-12` (form `lg:col-span-5`, riwayat `lg:col-span-7` dengan kartu riwayat `xl:grid-cols-2` jika item banyak). |
| **`/parent/invoices`** | Hanya `md:grid-cols-2` di dalam `max-w-4xl` | • Ikut kontainer `max-w-[1440px]`.<br>• Grid kartu tagihan `grid-cols-1 md:grid-cols-2 xl:grid-cols-3` dengan `items-stretch` agar tinggi footer/tombol sejajar lurus. |
| **`/parent/reports`** | Chart dan narasi rapor hanya di `max-w-4xl` | • Ikut kontainer `max-w-[1440px]`.<br>• Grid `grid-cols-1 lg:grid-cols-2 xl:grid-cols-3` (jika rapor ≥ 3) atau `lg:grid-cols-2` lega dengan chart tinggi `h-44`. |
| **`/parent/consents`** | Setelah `QrBadgeCard` dihapus, **1 kartu tunggal** akan membentang terlalu lebar (`1440px`!) di desktop | • Layout `lg:grid-cols-12` (kartu 3 toggle persetujuan `lg:col-span-7`, panel hak hapus data + ringkasan kebijakan singkat `lg:col-span-5`). Tidak ada kartu yang melar berlebihan! |

---

### B. Portal Tentor (`/tutor/**`)

| Halaman | Masalah Desktop Saat Ini | Rencana Perbaikan |
| :--- | :--- | :--- |
| **`/tutor`** | Terjepit di `max-w-5xl`; daftar sesi hanya `md:grid-cols-2` | • Ikut kontainer `max-w-[1440px]`.<br>• Grid sesi `grid-cols-1 md:grid-cols-2 xl:grid-cols-3` agar kartu proporsional dan mudah dipindai. |
| **`/tutor/sessions/[id]`** | Daftar siswa `md:grid-cols-2` terlalu sempit di `max-w-5xl`; textarea catatan sesi full-width tinggi | • Ikut kontainer `max-w-[1440px]`.<br>• Susunan atas: ringkasan sesi + form catatan sesi compact (`lg:flex-row`).<br>• Grid absensi siswa: `grid-cols-1 md:grid-cols-2 xl:grid-cols-3` dengan `items-stretch` & tombol aksi sejajar di bagian bawah kartu (`mt-auto`). |
| **`/tutor/grading`** | Split-view `md:grid-cols-5` terjepit di `max-w-5xl` | • Ikut kontainer `max-w-[1440px]`.<br>• Split-view proporsional `md:grid-cols-12` (daftar tugas `md:col-span-4 xl:col-span-4` sticky list scrollable, panel koreksi `md:col-span-8 xl:col-span-8` sticky!).<br>• Baris filter tab + search input `w-full sm:w-80`. |
| **`/tutor/materials`** | Sudah `xl:grid-cols-3`, tetapi terjepit di `max-w-5xl` | • Ikut kontainer `max-w-[1440px]`.<br>• Grid `grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4` dengan `items-stretch`. |

---

### C. Portal Siswa (`/student/**`)

| Halaman | Masalah Desktop Saat Ini | Rencana Perbaikan |
| :--- | :--- | :--- |
| **`/student`** | Terjepit di `max-w-4xl` | • Ikut kontainer `max-w-[1280px]` (ramah mata untuk anak namun tidak tampak kecil di tengah layar).<br>• Grid tugas `grid-cols-1 sm:grid-cols-2 lg:grid-cols-3` (`items-stretch`). |
| **`/student/badges`** | Terjepit di `max-w-4xl` | • Ikut kontainer `max-w-[1280px]`.<br>• Grid bintang `grid-cols-2 sm:grid-cols-3 lg:grid-cols-4` proporsional. |
| **`/student/tasks/[id]`** | `max-w-2xl` floating di tengah ruang kosong | • Naikkan menjadi `max-w-3xl` centered yang nyaman dibaca + jarak vertical lega (`p-6 sm:p-8`) di desktop. |

---

### D. Admin & Owner (`/(app)/**`)

| Halaman | Masalah Desktop Saat Ini | Rencana Perbaikan |
| :--- | :--- | :--- |
| **`/billing/[id]`** | Kartu invoice di-lock `max-w-3xl` rata kiri → **setengah layar kanan kosong!** | • Gunakan layout `grid-cols-1 xl:grid-cols-12 gap-5`:<br>  - Kiri (`xl:col-span-8`): kartu cetak invoice penuh proporsional.<br>  - Kanan (`xl:col-span-4 no-print`): panel ringkasan status bayar, aksi cepat (`Catat Pembayaran`, `Ajukan Refund`, `Void`), dan info wali. |
| **`/students/[id]`** | Tab `Ringkasan` (`md:grid-cols-2`) bagus, tetapi tab `QR & PIN` & `History` perlu lebar seragam dan `a.method` masih mentah | • Pakai `ATTENDANCE_METHOD_LABEL` di riwayat absensi.<br>• Tab `Summary`: pastikan kedua kartu `items-stretch`. |
| **`/attendance`** | `att.method` masih raw `qr_kiosk` | • Pakai `ATTENDANCE_METHOD_LABEL` di tabel desktop & kartu mobile. |
| **`/learning`** | `asg.type` masih raw `multiple_choice` / `file_upload` | • Pakai `ASSIGNMENT_TYPE_LABEL` pada `StatusBadge`.<br>• Grid tugas `grid-cols-1 lg:grid-cols-2` agar tidak memanjang tipis di desktop lebar. |
| **`/schedules`** | Kartu sesi 1 kolom memanjang penuh (`1440px`!) di tab `Sesi` & `Izin` | • Beri `grid-cols-1 xl:grid-cols-2 gap-3` pada daftar sesi & antrean izin di layar lebar, atau gunakan tampilan `Table` bersih pada `xl+`! |
| **`/reports`** | Daftar rapor `md:grid-cols-2` cukup baik; tambah `xl:grid-cols-3` bila kartu ≥ 3 | • Seimbangkan tinggi kartu (`h-full flex flex-col justify-between`). |
| **`/settings`** | Tab `Staf`, `Kiosk`, `Notifikasi`, `Promo`, `Audit` — kartu audit log 1 kolom sangat lebar | • Batasi panjang baris teks audit dengan layout `xl:grid-cols-2` (atau `Table` ringkas + modal detail JSON). |
| **`/dashboard`**, **`/leads`**, **`/students`**, **`/billing`**, **`/reports/retention`** | Sudah full `max-w-[1440px]` | • Audit akhir alignment padding `lg:px-8` dan tinggi kartu sejajar (`items-stretch`). |

---

### E. Publik & Kiosk (`/(public)/**` & `/kiosk/[branchSlug]`)

| Halaman | Masalah Desktop Saat Ini | Rencana Perbaikan |
| :--- | :--- | :--- |
| **`/program`** | Kontainer `max-w-6xl` (`1152px`) **tidak sejajar** dengan header & footer `max-w-[1280px]`! | • Samakan menjadi `max-w-[1280px]` agar tepi kiri-kanan lurus dengan navbar & footer! |
| **`/kebijakan-privasi`** | `max-w-3xl` baik untuk keterbacaan, rapikan spacing vertikal | • Pertahankan `max-w-3xl` (optimal 65–75 karakter/baris) dengan padding `py-12`. |
| **`/trial`** | `max-w-2xl` baik untuk form | • Pertahankan `max-w-2xl` centered yang tenang & simetris. |
| **`/kiosk/[branchSlug]`** | `max-w-4xl` terlalu kecil pada monitor/tablet landscape lebar | • Naikkan ke `max-w-5xl` dengan proporsi panel `lg:grid-cols-12` (`7:5`) dan tinggi seimbang. |

---

## 3. Urutan Implementasi Aman (3 Tahap)

1. **Tahap 1 — Fondasi Global (Dampak Terbesar ke Semua Halaman):**
   - [app-shell.tsx](file:///c:/Rianpedia_Project/BimbelKids/src/components/layout/app-shell.tsx) (lebar desktop `max-w-[1440px]` / `max-w-[1280px]`, padding `lg:px-8`, rapikan footer `"Keluar"`).
   - [progress.tsx](file:///c:/Rianpedia_Project/BimbelKids/src/components/ui/progress.tsx) (perbaiki tinggi `ProgressTrack` `h-2` + warna `bg-subtle` agar fill jelas di light & dark mode).
   - [status-maps.ts](file:///c:/Rianpedia_Project/BimbelKids/src/lib/status-maps.ts) (tambah `ATTENDANCE_METHOD_LABEL` & `ASSIGNMENT_TYPE_LABEL`).
2. **Tahap 2 — Portal Orang Tua, Tentor & Siswa (13 halaman):**
   - Ubah grid `lg:grid-cols-12` / `xl:grid-cols-3`, `items-stretch`, pasang label enum ramah pengguna, dan rapikan kartu tunggal di `/parent/consents` serta tab `Kartu QR` / `PIN` di `/parent/children/[id]`.
3. **Tahap 3 — Admin, Publik & Kiosk:**
   - Ubah `/billing/[id]` menjadi layout 2 kolom (`8:4`), rapikan grid `/schedules`, `/learning`, `/settings`, samakan lebar `/program` ke `max-w-[1280px]`, dan naikkan `/kiosk/[branchSlug]` ke `max-w-5xl`.

### Kriteria Selesai
- Tidak ada portal yang terlihat seperti strip kecil di tengah layar `1440px–1920px`.
- Tidak ada kartu tunggal melar `1440px` tanpa pasangan kolom.
- Bar `<Progress>` tampil tegas & proporsional di *light mode* maupun *dark mode*.
- Tidak ada raw enum (`qr_kiosk`, `pin_kiosk`, `multiple_choice`, dll.) yang tampil ke pengguna.
- Header, main content, dan footer lurus sejajar di `/program`, `/`, dan seluruh portal.
- `npm run typecheck`, `$env:CI=''; npm test`, dan `npm run build` lulus tanpa error.
