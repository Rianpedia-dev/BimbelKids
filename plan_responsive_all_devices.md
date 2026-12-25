# Plan Implementasi Responsivitas Menyeluruh — Mobile, iPad & Desktop (33 Halaman)

- **Versi:** 1.0 (Audit Aktual Semua Halaman & Layout)
- **Referensi Desain:** Grafana Labs Design System (`#f4f4f6` canvas, `#1b55f5` primary, `#ff671d` accent, Poppins + Inter)
- **Referensi UI Kit:** [src/components/ui](file:///c:/Rianpedia_Project/BimbelKids/src/components/ui) (25 komponen shadcn/ui v4)
- **Target Device Matrix:**
  - **Mobile Kecil:** `360 × 800` (Android)
  - **Mobile Standar:** `390 × 844` / `430 × 932` (iPhone / Android modern)
  - **iPad Portrait:** `768 × 1024` (`md`)
  - **iPad Landscape / Laptop Kecil:** `1024 × 768` (`lg`)
  - **Laptop / Desktop:** `1280 × 720` (`xl`) & `1440 × 900` (`2xl`)

---

## 1. Ringkasan Temuan Kritis dari Audit Kode

Berikut masalah responsivitas nyata yang ditemukan pada kode saat ini dan menjadi prioritas utama refactor:

| # | Masalah Nyata | Lokasi | Dampak di Device |
| :--- | :--- | :--- | :--- |
| **1** | **Kanban `/leads` pakai `lg:grid-cols-5` saat sidebar `256px` terbuka** | `leads/page.tsx:129` | Di **iPad Landscape / Laptop `1024px`**, area konten tinggal `768px` → tiap kolom Kanban hanya **`~140px`** (terpotong/sempit parah!). |
| **2** | **Sidebar `w-64` (`256px`) di `lg` (`1024px`) mempersempit tabel 6–7 kolom** | `app-shell.tsx:321` + `attendance`, `students/[id]`, `billing`, `settings` | Di **`1024px`**, tabel `md:block` terjepit sehingga kolom terakhir terpotong atau butuh horizontal scroll. |
| **3** | **Portal Tentor & Orang Tua terkunci 1 kolom `max-w-3xl`** | `app-shell.tsx:94,109,162,180` | Di **iPad (`768px–1024px`) & Desktop (`1280px+`)**, layar terasa kosong di kiri/kanan dan kartu menumpuk terlalu tinggi ke bawah. |
| **4** | **Tablet Kiosk baru split 2 kolom di `lg:` (`1024px`)** | `kiosk/[branchSlug]/page.tsx` | Di **iPad Portrait (`768×1024`)**, layar kiosk menumpuk vertikal panjang; harusnya Keypad/QR berdampingan dengan panel Penjemput & Scan Cepat (`md:grid-cols-2 lg:grid-cols-5`). |
| **5** | **Tabel item invoice di `/billing/[id]` belum punya versi kartu mobile** | `billing/[id]/page.tsx:114` | Di **`360px`**, 4 kolom (`Deskripsi`, `Qty`, `Harga Satuan`, `Jumlah`) berdesakan. |
| **6** | **Placeholder search hero terlalu panjang di mobile** | `(public)/page.tsx` | Terpotong di `360px–390px` karena teks 60+ karakter. |
| **7** | **Grid KPI 5 kolom & Recharts ticks pada `360px`** | `dashboard/page.tsx` | Label tanggal XAxis di `LineChart` rapat pada layar `360px`; butuh `interval="preserveStartEnd"` & `minTickGap={20}`. |
| **8** | **Header dropdown (`RoleSwitcher` / `BranchSwitcher`) tanpa `max-w-[calc(100vw-2rem)]`** | `role-switcher.tsx`, `branch-switcher.tsx` | Berpotensi menyentuh tepi viewport pada layar sempit `320px–360px`. |
| **9** | **Footer & Announcement Strip `(public)` wrapping kurang rapi di `360px`** | `(public)/layout.tsx` | Strip atas memakan tinggi 2–3 baris pada layar HP kecil. |
| **10** | **`PageHeader` action buttons belum konsisten full-width di mobile** | `components/shared/page-header.tsx` | Tombol aksi kadang melayang canggung atau rapat di `360px`. |
| **11** | **Portal Siswa grid tugas & badge belum optimal di iPad/Desktop** | `student/page.tsx`, `student/badges/page.tsx` | Bisa diperluas ke `max-w-5xl` + grid `sm:grid-cols-2 lg:grid-cols-3`. |
| **12** | **Grading split-view mobile tidak auto-scroll ke panel nilai** | `tutor/grading/page.tsx` | Di HP, saat tentor tap siswa di atas, form nilai berada jauh di bawah fold tanpa feedback. |

---

## 2. Arsitektur Breakpoint & Shell per User Role

| User / Shell | Mobile (`< 768px`) | iPad Portrait (`768px–1023px`) | iPad Landscape / Laptop (`1024px–1279px`) | Desktop (`1280px+`) |
| :--- | :--- | :--- | :--- | :--- |
| **Publik** (`(public)`) | Header `h-14` + `Sheet` menu; hero 1 kol | Hero centered; role grid `2 kol`; fase `2 kol` | Role grid `4 kol`; fase `3 kol` | Container `max-w-[1280px]`, hero `60px` |
| **Auth** (`(auth)`) | Card `w-full` padding `p-4`; `InputOTP` `size-10` | Centered card `max-w-md` | Centered card `max-w-md` | Centered card `max-w-md` |
| **Owner / Admin** (`(app)`) | Drawer `Sheet` kiri + **Card List** (`lg:hidden` utk tabel lebar) | Drawer `Sheet` kiri + 2 kol kartu / tabel `overflow-x-auto` | Sidebar **ramping `w-56`** + konten lega `min-w-0` | Sidebar `w-64` + konten `max-w-[1440px]` |
| **Tentor** (`(app)/tutor`) | Topbar `h-14` + **Bottom Nav** 4 tab + 1 kol | Topbar + Bottom Nav + **2 kol grid** (`max-w-5xl`) | **Top Nav horizontal** (bottom nav opsional hidden `lg:hidden`) + 2–3 kol | Container `max-w-5xl` rapi & fokus |
| **Orang Tua** (`(app)/parent`) | Topbar + **Sub-bar Child Switcher** + Bottom Nav | Child Switcher inline di topbar + **2 kol grid** (`max-w-5xl`) | **Top Nav horizontal** (`lg:flex`) + 2 kol seimbang | Container `max-w-5xl` nyaman dibaca |
| **Siswa** (`(app)/student`) | Header ringkas + ikon Bintangku + 1 kol kartu besar | Header penuh + 2 kol tugas / 3 kol badge (`max-w-5xl`) | 2–3 kol tugas / 3–4 kol badge | Container `max-w-5xl` |
| **Tablet Kiosk** (`/kiosk/[slug]`) | 1 kol keypad / QR full-width (`px-3`) | **2 kol berdampingan** (`md:grid-cols-2`)! | 5 kol (`3:2`) lega + jam live | Centered `max-w-5xl` |

---

## 3. Rencana Perubahan Detail per File (Semua 33 Halaman + Komponen Layout)

### Fase 1: Komponen Shell, Shared & Primitif Global

- [ ] **[src/components/ui/table.tsx](file:///c:/Rianpedia_Project/BimbelKids/src/components/ui/table.tsx)**
  - Pastikan wrapper `data-slot="table-container"` memakai `relative w-full overflow-x-auto` + scroll halus sentuh di iPad.
- [ ] **[src/components/layout/branch-switcher.tsx](file:///c:/Rianpedia_Project/BimbelKids/src/components/layout/branch-switcher.tsx) & [role-switcher.tsx](file:///c:/Rianpedia_Project/BimbelKids/src/components/layout/role-switcher.tsx)**
  - Tambah `max-w-[calc(100vw-2rem)]` pada `DropdownMenuContent`.
  - Pada `RoleSwitcher`, di `<sm` cukup tampilkan ikon + nama role ringkas agar tidak mendorong logo keluar layar `360px`.
- [ ] **[src/components/layout/app-shell.tsx](file:///c:/Rianpedia_Project/BimbelKids/src/components/layout/app-shell.tsx)**
  - **Admin/Owner:** Sidebar `lg:w-56 xl:w-64`, `<main>` `max-w-[1440px] p-3 sm:p-5 lg:p-6`, `min-w-0 overflow-x-clip`.
  - **Tentor:** Perlebar container `max-w-5xl`; tampilkan **navigasi horizontal di header pada `md:`/`lg:`** dan **sembunyikan Bottom Nav di `lg:hidden`** agar iPad Landscape & Desktop terasa seperti web app native!
  - **Orang Tua:** Perlebar container `max-w-5xl`; tetap pakai Sub-bar `ChildSwitcher` di `<sm`, inline pills di `sm:+`, navigasi horizontal di `lg:flex` & Bottom Nav `lg:hidden`.
  - **Siswa:** Perlebar container `max-w-5xl`, pastikan teks judul tidak memotong tombol `Bintangku` di `360px`.
- [ ] **[src/components/shared/page-header.tsx](file:///c:/Rianpedia_Project/BimbelKids/src/components/shared/page-header.tsx)**
  - Tambah `text-balance` pada `h1`, ubah `actions` menjadi `flex flex-wrap items-center gap-2 [&>*]:w-full sm:[&>*]:w-auto` (opsional prop `fullWidthMobileActions`).
- [ ] **[src/components/shared/responsive-tabs-list.tsx](file:///c:/Rianpedia_Project/BimbelKids/src/components/shared/responsive-tabs-list.tsx)**
  - Tambah `no-scrollbar` / padding sentuh `min-h-[40px]` pada tab trigger di mobile/iPad.

---

### Fase 2: Halaman Publik (`(public)`) & Auth (`(auth)`) — 8 Halaman

| # | Halaman | Perubahan Responsif Spesifik |
| :--- | :--- | :--- |
| **1** | **`(public)/layout.tsx`** | Announcement strip lebih ringkas di mobile (`text-[11px] leading-snug py-1.5`), tombol `Daftar Trial` tidak melebihi lebar `360px`, footer stacking rapi `py-10 sm:py-16`. |
| **2** | **`(public)/page.tsx`** | Persingkat placeholder search hero di `<sm` atau responsif, `text-balance` pada `h1` (`text-[28px] sm:text-5xl lg:text-[60px]`), `grid-cols-1 sm:grid-cols-2 lg:grid-cols-4` role cards, `grid-cols-1 sm:grid-cols-2 lg:grid-cols-3` fase cards, padding section `py-10 sm:py-14 lg:py-16`. |
| **3** | **`(public)/program/page.tsx`** | Grid `grid-cols-1 md:grid-cols-2`, CTA header `w-full sm:w-auto`, spacing `py-8 sm:py-12`. |
| **4** | **`(public)/trial/page.tsx`** | Form `grid-cols-1 sm:grid-cols-2` & `grid-cols-1 sm:grid-cols-3`, seluruh input `h-10` nyaman untuk jempol mobile, ringkasan sukses `flex-col sm:flex-row`. |
| **5** | **`(public)/kebijakan-privasi/page.tsx`** | Header `flex-col sm:flex-row`, padding card `p-4 sm:p-6`, teks mudah dibaca (`max-w-[65ch]`). |
| **6** | **`(auth)/sign-in/page.tsx`** | `InputOTP` slots `size-10 sm:size-12` agar pas di `360px`, akses cepat demo `grid-cols-2` nyaman, padding `py-6 sm:py-10`. |
| **7** | **`(auth)/sign-up/page.tsx`** | `h-10` input, checkbox privacy area klik luas, `min-h-[44px]` tombol submit. |
| **8** | **`(auth)/forgot-password` & `accept-invite`** | Centered `max-w-md` dengan `px-4 py-8`, semua tombol `min-h-[44px] w-full`. |

---

### Fase 3: Tablet Kiosk (`/kiosk/[branchSlug]`) — 1 Halaman

| # | Halaman | Perubahan Responsif Spesifik |
| :--- | :--- | :--- |
| **9** | **`kiosk/[branchSlug]/page.tsx`** | **Perbaikan utama iPad Portrait (`768×1024`):** ubah grid utama dari `lg:grid-cols-5` → **`grid-cols-1 md:grid-cols-2 lg:grid-cols-5`** (keypad/QR di kiri, penjemput & quick-scan di kanan pada iPad Portrait!). Di mobile `360px`, kecilkan padding `p-4`, tombol keypad tetap `h-[60px] sm:h-[68px]`, mode toggle `min-h-[44px] sm:min-h-[48px]`, header wrap rapi tanpa overflow. |

---

### Fase 4: Modul Admin & Owner — 12 Halaman

| # | Halaman | Perubahan Responsif Spesifik |
| :--- | :--- | :--- |
| **10** | **`dashboard/page.tsx`** | KPI `grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5`. Charts: tinggi `h-56 sm:h-64`, `XAxis interval="preserveStartEnd" minTickGap={20}` agar tanggal tidak menumpuk di `360px`. Bottom split: `grid-cols-1 xl:grid-cols-5` (`2:3`) supaya **tidak sempit di iPad Landscape `1024px`**. |
| **11** | **`leads/page.tsx`** | **Fix Kritis `1024px`:** Ubah Kanban dari `lg:grid-cols-5` → **`flex snap-x snap-mandatory gap-3 overflow-x-auto pb-3 2xl:grid 2xl:grid-cols-5 2xl:overflow-visible`**, kolom `w-[260px] sm:w-[270px] shrink-0 snap-start 2xl:w-auto`. (Pada `360px`, `768px`, `1024px`, dan `1280px` admin bisa geser horizontal mulus tanpa kolom terjepit!) Tabel list view: mobile cards `<lg`, `Table` di `lg:block`. |
| **12** | **`students/page.tsx`** | Switch **mobile cards `<lg` / desktop table `lg:block`** (sebelumnya `md:block` sehingga di iPad `768px` masih agak padat). Filter chips `overflow-x-auto flex-nowrap pb-1 sm:flex-wrap`. |
| **13** | **`students/[id]/page.tsx`** | Tab `ResponsiveTabsList`; tab `summary` & `qr` `grid-cols-1 lg:grid-cols-2`; **ledger 6 kolom**: mobile/iPad cards `<xl`, `Table` penuh di `xl:block` (atau `min-w-[680px]` dalam `overflow-x-auto`); tombol aksi `w-full sm:w-auto`. |
| **14** | **`schedules/page.tsx`** | `ResponsiveTabsList`; sesi & reschedule card `flex-col md:flex-row md:items-center md:justify-between`; rombel `grid-cols-1 sm:grid-cols-2 xl:grid-cols-3`. |
| **15** | **`attendance/page.tsx`** | **7 kolom tabel**: mobile/iPad portrait cards `<xl`, `Table` penuh di `xl:block` agar **tidak sesak di `768px` & `1024px`**. |
| **16** | **`learning/page.tsx`** | `ResponsiveTabsList`; materi `grid-cols-1 sm:grid-cols-2 xl:grid-cols-3`; tugas card tombol `w-full sm:w-auto`. |
| **17** | **`billing/page.tsx`** | Summary KPI `grid-cols-1 sm:grid-cols-3`; **tabel `invoices` & `payments` (6 kolom)**: kartu `<lg`, `Table` `lg:block`; credit note card `flex-col md:flex-row`. |
| **18** | **`billing/[id]/page.tsx`** | Tambah **mobile row list (`sm:hidden`)** untuk `invoice_items` di samping `Table` (`hidden sm:block`); ringkasan total `w-full sm:ml-auto sm:max-w-xs`; header action buttons `flex-wrap`. |
| **19** | **`reports/page.tsx`** | Grid kartu rapor `grid-cols-1 lg:grid-cols-2`; statistik 3 kolom tetap rapi di `360px` (`gap-1.5 sm:gap-2 p-2 sm:p-2.5`). |
| **20** | **`reports/retention/page.tsx`** | KPI `grid-cols-1 sm:grid-cols-3`; baris siswa `flex-col md:flex-row md:items-center md:justify-between`; tombol WA `w-full md:w-auto`. |
| **21** | **`settings/page.tsx`** | `ResponsiveTabsList`; `master` `grid-cols-1 xl:grid-cols-2`; `staff` & `notif` tabel kartu `<lg`, `Table` `lg:block`; `kiosk` & `promos` `grid-cols-1 md:grid-cols-2`; form tambah libur `flex-col sm:flex-row` (`w-full sm:w-44` / `flex-1`); DLQ alert & audit JSON `<pre>` `overflow-x-auto`. |

---

### Fase 5: Portal Tentor (`4`), Orang Tua (`5`), Siswa (`3`) — 12 Halaman

| # | Halaman | Perubahan Responsif Spesifik |
| :--- | :--- | :--- |
| **22** | **`tutor/page.tsx`** | Daftar sesi `grid-cols-1 md:grid-cols-2 gap-3`; pintasan `grid-cols-2` rapi di `360px`–`1440px`. |
| **23** | **`tutor/sessions/[id]/page.tsx`** | Daftar siswa **`grid-cols-1 md:grid-cols-2 gap-3`** (di iPad & Desktop, 2 kartu siswa sejajar!); tombol absen `grid-cols-2 sm:grid-cols-4` min `44px`. |
| **24** | **`tutor/grading/page.tsx`** | Di iPad/Desktop: `md:grid-cols-5` (`2:3`); **di Mobile (`<md`)**: saat tentor klik kartu submission, lakukan `scrollIntoView({ behavior: "smooth" })` ke panel penilaian (`ref`) agar form langsung tampak! |
| **25** | **`tutor/materials/page.tsx`** | List materi `grid-cols-1 md:grid-cols-2 gap-3`, tombol upload `w-full sm:w-auto`. |
| **26** | **`parent/page.tsx`** | Pada iPad/Desktop (`md:`): Status banner full-width di atas → **grid `md:grid-cols-2`** untuk `(Kuota | Tagihan Pending)`, `(Aksi Cepat)`, dan `(Catatan Tentor | Bintang Apresiasi)`. |
| **27** | **`parent/invoices/page.tsx`** | Grid invoice `grid-cols-1 md:grid-cols-2 gap-4`; modal metode bayar `min-h-[48px]`. |
| **28** | **`parent/reschedule/page.tsx`** | Pada iPad/Desktop: **`grid-cols-1 lg:grid-cols-5` (`2:3`)** — form izin di kiri, riwayat pengajuan di kanan! |
| **29** | **`parent/reports/page.tsx`** | Grid rapor `grid-cols-1 md:grid-cols-2 gap-4`; statistik 3 kolom tetap lega di `360px`. |
| **30** | **`parent/consents/page.tsx`** | Pada iPad/Desktop: **`grid-cols-1 md:grid-cols-2 gap-5`** (Kartu QR di kiri, Consent UU PDP di kanan), Alert Hapus Data full-width di bawah. |
| **31** | **`student/page.tsx`** | Hero banner responsif `flex-col sm:flex-row`; tugas `grid-cols-1 sm:grid-cols-2 lg:grid-cols-3`. |
| **32** | **`student/tasks/[id]/page.tsx`** | Pilihan kuis PG `grid-cols-1 sm:grid-cols-3` (`min-h-[52px]`); dropzone kamera `p-6 sm:p-10`. |
| **33** | **`student/badges/page.tsx`** | Shelf badge **`grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4`** (anak di HP langsung melihat 2 badge sejajar seperti lemari koleksi!). |

---

## 4. Urutan Eksekusi Implementasi

1. **Batch 1 — Fondasi Layout & Shared:** `table.tsx`, `branch-switcher.tsx`, `role-switcher.tsx`, `app-shell.tsx` (nav horizontal `lg:` Tentor & Ortu, `max-w-5xl`, sidebar `lg:w-56 xl:w-64`), `page-header.tsx`.
2. **Batch 2 — Publik, Auth & Kiosk:** `(public)/layout.tsx`, `(public)/page.tsx`, `kiosk/[branchSlug]/page.tsx` (`md:grid-cols-2` iPad Portrait!).
3. **Batch 3 — Admin Core (Fix `1024px` & Tabel Lebar):** `dashboard`, `leads` (Kanban `2xl:grid-cols-5`), `students`, `students/[id]` (ledger `<xl` cards), `attendance` (`<xl` cards), `billing`, `billing/[id]` (mobile item rows), `settings`, `schedules`, `reports`.
4. **Batch 4 — Portal User (`Tentor`, `Orang Tua`, `Siswa`):** upgrade semua 12 halaman ke 2–3 kolom simetris di iPad & Desktop, auto-scroll grading mobile, shelf badge `grid-cols-2`.
5. **Batch 5 — Verifikasi:**
   - `npm run typecheck` (0 error)
   - `npm run build` (0 error)
   - Uji visual di browser/DevTools pada 5 viewport: `360×800`, `390×844`, `768×1024` (iPad Portrait), `1024×768` (iPad Landscape), `1440×900` (Desktop).

---

## 5. Checklist Definition of Done (DoD)

- [ ] **0 horizontal scrollbar** (`document.documentElement.scrollWidth <= window.innerWidth`) di seluruh 33 halaman pada `360px`, `768px`, `1024px`, dan `1440px`.
- [ ] **iPad Landscape (`1024px`):** Kanban `/leads` tidak terjepit (bisa snap-scroll mulus), tabel 6–7 kolom tidak terpotong (memakai card list di `<xl` atau scroll rapi).
- [ ] **iPad Portrait (`768px`):** Tablet Kiosk menampilkan 2 kolom sejajar; Portal Tentor, Orang Tua, dan Siswa menggunakan grid 2 kolom yang seimbang (tidak 1 kolom kurus).
- [ ] **Mobile (`360px–390px`):** Tidak ada topbar bertabrakan, `RoleSwitcher`/`BranchSwitcher` tidak meluap, seluruh `TabsList` dapat digeser horizontal, placeholder hero tidak terpotong, semua tombol utama ≥ `44px`.
- [ ] **Desktop (`1280px–1440px`):** Maksimal lebar container terukur rapi (`max-w-[1280px]` publik, `max-w-[1440px]` admin, `max-w-5xl` portal), tetap 100% memakai token tema **Grafana Labs** & komponen `@/components/ui/*`.
- [ ] `npm run typecheck` dan `npm run build` lulus tanpa error.
