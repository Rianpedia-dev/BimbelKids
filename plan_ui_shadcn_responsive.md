# Plan Implementasi Refactor UI — 100% shadcn/ui & Responsif Multi-Device

- **Versi:** 1.0 (Audit Aktual & Blueprint Refactor)
- **Referensi UI Kit:** [src/components/ui](file:///c:/Rianpedia_Project/BimbelKids/src/components/ui) (`shadcn` `4.24.1`, `style: "base-nova"`, `@base-ui/react`)
- **Referensi Produk:** [prd.md](file:///c:/Rianpedia_Project/BimbelKids/prd.md) · [plan_frontend.md](file:///c:/Rianpedia_Project/BimbelKids/plan_frontend.md)
- **Target Breakpoints:** Mobile Kecil (`360px`) · Mobile Standar (`390px`) · Tablet Portrait (`768px`) · Tablet Landscape / Laptop (`1024px`) · Desktop (`1280px–1440px+`)

---

## 1. Ringkasan Hasil Audit UI Saat Ini

### 1.1 Komponen `src/components/ui` yang Sudah Terpasang (21 File)
- **Sudah dipakai:** `button`, `card`, `badge` *(belum dipakai oleh `StatusBadge`)*, `input`, `label`, `textarea`, `dialog`, `tabs`, `switch`, `checkbox`, `progress`, `dropdown-menu`, `sheet`
- **Belum dipakai sama sekali (8 file):**
  - `alert-dialog` (untuk konfirmasi destruktif ringan)
  - `avatar` (untuk foto/inisial siswa, orang tua, tentor, staf)
  - `popover` (untuk date/filter/detail ringan)
  - `select` (saat ini masih ada **12 elemen `<select>` mentah**!)
  - `separator` (saat ini banyak memakai `border-t`/`border-b` manual)
  - `skeleton` (belum ada `loading.tsx` / skeleton state standar)
  - `table` (saat ini masih ada **9 elemen `<table>` mentah**!)
  - `tooltip` (`TooltipProvider` belum membungkus app di `src/app/layout.tsx`)

### 1.2 Komponen shadcn/ui Tambahan yang Direkomendasikan
Jalankan sebelum refactor:
```bash
npx shadcn@latest add alert input-otp scroll-area breadcrumb --yes
```
*(Semua impor `from "cn"` pada file hasil CLI wajib diubah ke `from "@/lib/utils"` seperti batch sebelumnya.)*

### 1.3 Temuan Elemen HTML Mentah (Hasil Audit Kode)

| Jenis Temuan | Total | Lokasi File & Baris | Target Pengganti shadcn/ui |
| :--- | :--- | :--- | :--- |
| **`<select>` mentah** | **12** | `attendance/page.tsx:111`<br>`billing/[id]/page.tsx:155, 197`<br>`leads/page.tsx:275, 287, 387`<br>`parent/reschedule/page.tsx:57`<br>`schedules/page.tsx:214`<br>`tutor/materials/page.tsx:75`<br>`(public)/trial/page.tsx:144, 183, 199` | `Select`, `SelectTrigger`, `SelectValue`, `SelectContent`, `SelectItem` |
| **`<table>` mentah** | **9** | `attendance/page.tsx:42`<br>`billing/[id]/page.tsx:102`<br>`billing/page.tsx:103, 154`<br>`leads/page.tsx:214`<br>`settings/page.tsx:142, 235`<br>`students/[id]/page.tsx:210`<br>`students/page.tsx:74` | `Table`, `TableHeader`, `TableBody`, `TableRow`, `TableHead`, `TableCell` + **Mobile Card View (`md:hidden`)** untuk tabel operasional utama |
| **`<button>` mentah** | **20** | `leads/page.tsx:90, 100`<br>`parent/invoices/page.tsx:85`<br>`student/tasks/[id]/page.tsx:79`<br>`students/page.tsx:56`<br>`tutor/grading/page.tsx:38`<br>`tutor/sessions/[id]/page.tsx:133, 209`<br>`(auth)/sign-in/page.tsx:130`<br>`app/error.tsx:21`<br>`kiosk/[branchSlug]/page.tsx:163, 174, 236, 245, 252, 259, 279, 300`<br>`components/layout/app-shell.tsx:142`<br>`components/layout/command-palette.tsx:44` | `Button` (dengan `variant`/`size` sesuai fungsi) & `Tabs` untuk mode toggle |
| **Nested `<Link><Button>`** | Tersebar | `leads`, `learning`, `parent`, `student`, `trial`, `forgot-password`, `reports` | `Link` dengan `className={buttonVariants({ ... })}` (valid HTML & a11y tanpa nested interactive element) |
| **Overlay modal manual** | **1** | `components/layout/command-palette.tsx` | `Dialog` + `DialogContent` dari `ui/dialog` |
| **Badge manual `<span>`** | **1+ shared** | `components/shared/status-badge.tsx` + tag chips di `tutor/sessions/[id]`, `parent/page`, `reports/retention` | `Badge` dari `ui/badge` dengan variant tone terpusat |
| **Banner alert manual** | **4** | `students/[id]/page.tsx` (alergi), `billing/page.tsx` (`403`), `settings/page.tsx` (DLQ), `parent/page.tsx` (status & kuota rendah) | `Alert`, `AlertTitle`, `AlertDescription` dari `ui/alert` |
| **Input OTP / PIN manual** | **2** | `(auth)/sign-in/page.tsx` (2FA 6 digit) & `kiosk/[branchSlug]/page.tsx` (indikator PIN 6 digit) | `InputOTP`, `InputOTPGroup`, `InputOTPSlot` dari `ui/input-otp` |

### 1.4 Temuan Masalah Responsivitas Lintas Device

| Masalah | Lokasi | Dampak di Layar Kecil / Tablet | Solusi |
| :--- | :--- | :--- | :--- |
| **`TabsList` tanpa scroll horizontal** | `billing/page.tsx:94`, `learning/page.tsx:31`, `schedules/page.tsx:67`, `students/[id]/page.tsx:99` | Tab terpotong / *horizontal overflow* pada layar `360px–390px` | Bungkus dengan `<ScrollArea>` / `overflow-x-auto` + `w-full justify-start flex-nowrap sm:w-fit` |
| **Topbar Portal Orang Tua terlalu padat** | `components/layout/app-shell.tsx` | Logo + `ChildSwitcher` + `RoleSwitcher` berdesakan di `h-14` pada lebar `360px` | Pindahkan `ChildSwitcher` menjadi baris pill ringkas di bawah header pada `<sm` (`sm:hidden`) dan tampil inline di `>=sm` |
| **Navbar publik tidak punya menu mobile** | `app/(public)/layout.tsx` | Link `Program`, `Privasi Anak`, `Demo Kiosk` hilang di mobile (`hidden md:flex`) | Tambah tombol menu hamburger + `Sheet` dari `ui/sheet` |
| **Grid KPI 5 kolom terlalu sempit di `1024px`** | `dashboard/page.tsx:150` | Dengan sidebar `256px`, tiap KPI card di `lg:grid-cols-5` hanya ~140px | Ubah ke `grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5` |
| **Kanban `/leads` bertumpuk panjang di mobile** | `leads/page.tsx:122` | Sulit geser antar tahap pipeline di HP/tablet | Gunakan `flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2 lg:grid lg:grid-cols-5 lg:overflow-visible` dengan lebar kolom `min-w-[270px] snap-start lg:min-w-0` |
| **Tabel lebar tanpa alternatif mobile** | `students`, `attendance`, `billing`, `leads`, `settings` | User HP harus geser tabel ke kanan-kiri terus | Gunakan `Table` shadcn di `hidden md:block` + daftar `Card` ringkas di `md:hidden` untuk halaman utama (`students`, `attendance`, `billing`, `leads`) |
| **Tombol absen 1-tap `grid-cols-4` sempit** | `tutor/sessions/[id]/page.tsx:129` | Di `360px` teks + touch target `44px` berdesakan | Ubah ke `grid-cols-2 sm:grid-cols-4` dengan `min-h-[44px]` |
| **Grid 3 kolom statistik rapor mepet di `360px`** | `reports/page.tsx:52`, `parent/reports/page.tsx:45` | Angka `8/8` & label saling mendekat | Gunakan `grid-cols-3 gap-1.5 sm:gap-2`, padding `p-2 sm:p-3`, font `text-base sm:text-lg` |
| **Kiosk pada layar portrait / HP** | `kiosk/[branchSlug]/page.tsx:187` | Keypad dan sidebar simulasi terasa padat di `<768px` | Atur `grid-cols-1 md:grid-cols-5`, padding responsif `px-4 sm:px-6`, mode header wrap rapi |
| **Tidak ada `Breadcrumb` di halaman detail** | `students/[id]`, `billing/[id]`, `tutor/sessions/[id]`, `student/tasks/[id]` | Navigasi kembali kurang konsisten | Ganti tautan `ArrowLeft` manual dengan `Breadcrumb` shadcn (`ui/breadcrumb`) |
| **Tidak ada Skeleton / `loading.tsx`** | Semua route `(app)` | Blank flash saat transisi data riil nanti | Buat `src/components/shared/page-skeleton.tsx` berbasis `ui/skeleton` + `loading.tsx` |
| **`overflow-x-hidden` guard & `min-w-0`** | `app-shell.tsx` | Potensi scrollbar horizontal tak sengaja pada wrapper flex | Pastikan `min-w-0` di `<main>` & container flex, serta `overflow-x-clip` di root wrapper |

---

## 2. Prinsip Desain & Aturan Wajib Refactor

1. **Zero Raw Form/Data Controls:** Seluruh kontrol form (`input`, `textarea`, `select`, `checkbox`, `switch`, `otp`), tombol (`button`), tabel (`table`), tab (`tabs`), badge (`badge`), alert (`alert`), dialog/drawer (`dialog`/`sheet`/`alert-dialog`), avatar (`avatar`), dan pemisah (`separator`) wajib mengimpor dari `@/components/ui/*`.
   - *Pengecualian sah:* `<input type="file" className="hidden">` yang dipicu oleh `<label>` bergaya shadcn, dan container layout `<div>`/`<section>`/`<main>`.
2. **Valid HTML Interactive Elements:** Jangan bungkus `<Button>` di dalam `<Link>`. Gunakan `<Link href="..." className={buttonVariants({ variant, size })}>...</Link>`.
3. **Standar Touch Target & Aksesibilitas:**
   - Mobile (`<768px`): seluruh tombol aksi utama, tab bottom nav, dan tombol absen tentor **`min-h-[44px]`**.
   - Tablet Kiosk: keypad PIN **`min-h-[68px]`**, tombol mode **`min-h-[48px]`**.
   - Semua tombol ikon wajib memiliki `aria-label` (dan `Tooltip` di desktop).
4. **Konsistensi Visual Base-Nova:** Gunakan token CSS variable dari `globals.css` (`bg-card`, `text-foreground`, `text-muted-foreground`, `border-border`, `bg-primary`, dll.) tanpa hardcoded warna yang merusak *dark mode*.

---

## 3. Plan Implementasi Bertahap (6 Fase)

### Fase 1: Persiapan UI Kit & Core Shared Components
**Estimasi fokus:** Fondasi dipakai seluruh halaman.
- [ ] Install komponen tambahan: `npx shadcn@latest add alert input-otp scroll-area breadcrumb --yes`.
- [ ] Pastikan seluruh file di `src/components/ui/*.tsx` memakai `@/lib/utils` (bukan `"cn"`).
- [ ] Bungkus aplikasi dengan `<TooltipProvider>` di [src/app/layout.tsx](file:///c:/Rianpedia_Project/BimbelKids/src/app/layout.tsx).
- [ ] Refactor [src/components/shared/status-badge.tsx](file:///c:/Rianpedia_Project/BimbelKids/src/components/shared/status-badge.tsx) agar menggunakan `<Badge variant="outline">` dari `ui/badge`.
- [ ] Buat helper komponen baru:
  - `src/components/shared/app-select.tsx`: Wrapper tipis di atas `Select` shadcn (`ui/select`) agar migrasi 12 `<select>` konsisten, typed, mudah dibaca, mendukung label & placeholder Bahasa Indonesia.
  - `src/components/shared/responsive-tabs-list.tsx`: Wrapper `TabsList` + scroll horizontal rapi (`overflow-x-auto flex-nowrap max-w-full justify-start`) untuk layar `360px+`.
  - `src/components/shared/user-avatar.tsx`: Wrapper `Avatar` + `AvatarFallback` (`getInitials(name)`) dari `ui/avatar`.
  - `src/components/shared/page-skeleton.tsx`: Preset skeleton (`DashboardSkeleton`, `TableSkeleton`, `CardGridSkeleton`) memakai `ui/skeleton`.
- [ ] Refactor [src/components/shared/confirm-reason-dialog.tsx](file:///c:/Rianpedia_Project/BimbelKids/src/components/shared/confirm-reason-dialog.tsx) agar memakai `Separator`/layout rapi & `Alert` untuk peringatan tindakan destruktif.
- [ ] Refactor [src/app/error.tsx](file:///c:/Rianpedia_Project/BimbelKids/src/app/error.tsx) & [src/app/not-found.tsx](file:///c:/Rianpedia_Project/BimbelKids/src/app/not-found.tsx) agar memakai `Button`/`buttonVariants` & `Card`.

### Fase 2: Layout Shells, Navigasi & Command Palette
- [ ] **[src/components/layout/command-palette.tsx](file:///c:/Rianpedia_Project/BimbelKids/src/components/layout/command-palette.tsx):**
  - Ganti `<button>` trigger menjadi `<Button variant="outline">`.
  - Ganti backdrop modal manual menjadi `<Dialog>` + `<DialogContent>` dari `ui/dialog`.
  - Tambah tombol ikon search khusus mobile (`md:hidden`) agar `Ctrl+K` / pencarian cepat juga bisa dibuka di HP & tablet!
- [ ] **[src/components/layout/app-shell.tsx](file:///c:/Rianpedia_Project/BimbelKids/src/components/layout/app-shell.tsx):**
  - Tambah `Tooltip` pada tombol toggle tema & ikon ringkas.
  - Tambah `Separator` di sidebar dan `UserAvatar` pada profil/header.
  - **Portal Orang Tua:** Pisahkan `ChildSwitcher` ke sub-bar `sm:hidden` agar topbar `360px` lega dan tidak bertabrakan dengan `RoleSwitcher`.
  - **Portal Tentor & Siswa:** Ganti `<button>` pill manual dengan `Button` & pastikan bottom nav mendukung `pb-[env(safe-area-inset-bottom)]` untuk iPhone/Android notch.
  - Pastikan container `<main>` memiliki `min-w-0` & `overflow-x-clip`.
- [ ] **[src/app/(public)/layout.tsx](file:///c:/Rianpedia_Project/BimbelKids/src/app/(public)/layout.tsx):**
  - Ganti tautan button manual dengan `buttonVariants`.
  - Tambah menu hamburger (`Button variant="ghost" size="icon"`) + `Sheet` dari `ui/sheet` untuk navigasi mobile (`Program`, `Privasi Anak`, `Demo Kiosk`, `Masuk`, `Daftar Trial`).

### Fase 3: Halaman Publik, Auth & Tablet Kiosk
- [ ] **`(public)/page.tsx`, `program/page.tsx`, `kebijakan-privasi/page.tsx`:**
  - Bungkus kartu program/fase dengan `Card`, `CardHeader`, `CardContent`, `Badge`, `Separator`, dan `buttonVariants`.
  - Pastikan spacing hero responsif `py-10 sm:py-16 lg:py-24` & typography skala rapi (`text-3xl sm:text-4xl lg:text-5xl`).
- [ ] **`(public)/trial/page.tsx`:**
  - Ganti **3 `<select>` mentah** (`branchId`, `schoolGrade`, `programId`) menjadi `AppSelect` (`ui/select`).
  - Gunakan `Alert` untuk catatan/error ringkasan, `buttonVariants` pada halaman sukses.
- [ ] **`(auth)/sign-in/page.tsx`:**
  - Ganti `<button>` toggle password dengan `<Button type="button" variant="ghost" size="icon-sm">`.
  - Ganti input OTP 2FA manual dengan **`InputOTP`** (`ui/input-otp`, 6 slot) yang nyaman di HP.
  - Ganti `<Link>` + separator manual dengan `Separator` dari `ui/separator`.
- [ ] **`(auth)/sign-up`, `forgot-password`, `accept-invite`:**
  - Pastikan semua link aksi memakai `buttonVariants` (hapus nested `<Link><Button>`).
- [ ] **`app/kiosk/[branchSlug]/page.tsx`:**
  - Ganti **8 `<button>` mentah** (mode QR/PIN, tombol angka `0–9`, `Ulang`, `Hapus`, opsi penjemput, quick scan siswa) menjadi `<Button>` dengan styling touch target `min-h-[68px]` (keypad) & `min-h-[48px]` (mode).
  - Ganti indikator titik PIN 6 digit dengan tampilan berbasis `InputOTP` *read-only* atau slot terstruktur dengan aksesibilitas `aria-live`.
  - Responsif: `grid-cols-1 lg:grid-cols-5`, compact header `flex-wrap`, agar tetap usable di tablet portrait (`768px`), landscape (`1024px`), maupun HP admin darurat (`390px`).

### Fase 4: Modul Admin & Owner (Tabel, Tabs, Select, Dialog)
- [ ] **`dashboard/page.tsx`:**
  - Perbaiki grid KPI menjadi `grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5`.
  - Bungkus chart Recharts dengan `min-w-0` agar resize halus saat sidebar/window berubah.
  - Tambah `UserAvatar` / `Badge` pada daftar sesi hari ini.
- [ ] **`leads/page.tsx`:**
  - Ganti **3 `<select>` mentah** (modal trial tutor/room & modal convert package) menjadi `AppSelect`.
  - Ganti **2 `<button>` toggle Kanban/Tabel** menjadi `Tabs` atau `<Button>`.
  - Ganti **`<table>` mentah** menjadi `Table` shadcn (`hidden md:block`) + daftar `Card` mobile (`md:hidden`).
  - Ubah Kanban menjadi horizontal snap-scroll di `<lg` (`flex snap-x snap-mandatory overflow-x-auto lg:grid lg:grid-cols-5`).
- [ ] **`students/page.tsx`:**
  - Ganti **filter chips `<button>` mentah** menjadi `<Button variant={active ? "default" : "outline"} size="sm">`.
  - Ganti **`<table>` mentah** menjadi `Table` shadcn (`hidden md:block`) + `Card` list (`md:hidden`) dengan `UserAvatar`.
- [ ] **`students/[id]/page.tsx`:**
  - Ganti tautan `ArrowLeft` dengan `Breadcrumb` (`ui/breadcrumb`).
  - Ganti `<TabsList>` dengan `ResponsiveTabsList`.
  - Ganti banner alergi manual dengan `<Alert>` (`ui/alert`).
  - Ganti **`<table>` mentah ledger** menjadi `Table` shadcn (`hidden md:block`) + `Card` timeline ledger (`md:hidden`).
- [ ] **`schedules/page.tsx`:**
  - Ganti `<TabsList>` dengan `ResponsiveTabsList`.
  - Ganti **`<select>` substitute tutor** menjadi `AppSelect`.
  - Ganti info hari libur & anti-bentrok dengan `Alert`.
- [ ] **`attendance/page.tsx`:**
  - Ganti **`<table>` mentah** menjadi `Table` shadcn (`hidden md:block`) + `Card` list (`md:hidden`).
  - Ganti **`<select>` status baru** menjadi `AppSelect`.
- [ ] **`billing/page.tsx` & `billing/[id]/page.tsx`:**
  - Ganti `<TabsList>` dengan `ResponsiveTabsList`.
  - Ganti banner `403 Forbidden` dengan `Alert variant="destructive"`.
  - Ganti **3 `<table>` mentah** (`invoices`, `payments`, `invoice_items`) menjadi `Table` shadcn + `Card` mobile list pada `/billing`.
  - Ganti **2 `<select>` mentah** (metode bayar manual & tipe credit note) menjadi `AppSelect`.
  - Tambah `Breadcrumb` di `/billing/[id]`.
- [ ] **`learning/page.tsx`:**
  - Ganti `<TabsList>` dengan `ResponsiveTabsList`.
  - Ganti nested `<Link><Button>` dengan `buttonVariants`.
- [ ] **`reports/page.tsx` & `reports/retention/page.tsx`:**
  - Ganti grid statistik 3 kolom agar nyaman di `360px` (`gap-1.5 sm:gap-2 p-2 sm:p-3`).
  - Gunakan `UserAvatar` & `Separator` pada kartu rapor & daftar siswa `at_risk`.
- [ ] **`settings/page.tsx`:**
  - Ganti **2 `<table>` mentah** (`staff` & `notifications`) menjadi `Table` shadcn (`hidden md:block`) + `Card` list (`md:hidden`).
  - Ganti panel DLQ gagal kirim menjadi `Alert variant="destructive"`.
  - Rapikan `TabsList` dengan `ResponsiveTabsList`.

### Fase 5: Portal Tentor, Orang Tua & Siswa (Mobile-First Polish)
- [ ] **`tutor/page.tsx`:** Gunakan `buttonVariants` & `UserAvatar`, pastikan kartu tetap rapi di `360px`.
- [ ] **`tutor/sessions/[id]/page.tsx`:**
  - Tambah `Breadcrumb`.
  - Ganti **4 tombol absensi `<button>`** (`Hadir/Telat/Izin/Alpha`) menjadi `<Button>` dalam grid responsif **`grid-cols-2 sm:grid-cols-4`** (`min-h-[44px]`).
  - Ganti **chips behavior tag `<button>`** menjadi `<Button size="xs" variant={selected ? "default" : "outline"}>` atau `Badge` interaktif.
- [ ] **`tutor/grading/page.tsx`:**
  - Ganti daftar submission `<button>` menjadi `<Button>` card-style atau `Card` interaktif dengan `role="button"`.
  - Di mobile (`<md`), tampilkan form penilaian tepat di bawah item terpilih (scroll smooth atau `Sheet`!).
- [ ] **`tutor/materials/page.tsx`:**
  - Ganti **`<select>` format** menjadi `AppSelect`.
- [ ] **`parent/page.tsx`:**
  - Ganti banner status hari ini & kuota rendah menjadi `Alert` yang ramah & mudah dipindai.
  - Pastikan semua tautan kartu tidak menggunakan nested `<Link><Button>`.
- [ ] **`parent/invoices/page.tsx`:**
  - Ganti **pilihan metode bayar `<button>`** dengan `<Button variant="outline">` bergaya kartu pilihan + ikon.
- [ ] **`parent/reschedule/page.tsx`:**
  - Ganti **`<select>` sesi** menjadi `AppSelect`.
- [ ] **`parent/reports/page.tsx` & `parent/consents/page.tsx`:**
  - Rapikan grid 3 kolom di `360px`, gunakan `Alert` untuk permintaan hapus data UU PDP dan `Separator`.
- [ ] **`student/page.tsx`, `student/tasks/[id]/page.tsx`, `student/badges/page.tsx`:**
  - Ganti tombol pilihan kuis PG `<button>` dengan `<Button size="lg" className="min-h-[52px]">`.
  - Ganti `<Link>` + `Breadcrumb` di halaman detail tugas & lemari bintang.
  - Pastikan kartu tugas dan badge `grid-cols-1 sm:grid-cols-2 lg:grid-cols-3`.

### Fase 6: Loading Skeleton, Verifikasi Visual Multi-Viewport & Quality Gate
- [ ] Tambahkan `loading.tsx` minimal pada `/dashboard`, `/leads`, `/students`, `/billing`, `/schedules`, `/reports`, `/settings` menggunakan `page-skeleton.tsx` (`ui/skeleton`).
- [ ] Audit ulang dengan `batch_search`:
  - `<select` di `src/app` → **0 hasil**
  - `<table` di `src/app` → **0 hasil**
  - `<button` di `src/app` → **0 hasil** *(kecuali jika ada alasan eksplisit yang terdokumentasi)*
- [ ] Verifikasi `npm run typecheck`, `npm test`, dan `npm run build` lulus 0 error.
- [ ] Uji responsivitas lintas viewport (`360×800`, `390×844`, `768×1024`, `1024×768`, `1440×900`):
  - Tidak ada *horizontal scrollbar* (`scrollWidth <= innerWidth`) di halaman mana pun.
  - Tidak ada teks/tab/tombol terpotong.
  - Light & Dark mode admin kontras terbaca jelas.
  - Mode cetak QR (`QrBadgeCard`) & invoice (`billing/[id]`) tetap bersih di `@media print`.

---

## 4. Urutan Eksekusi yang Disarankan

1. **Batch A (Fondasi):** Fase 1 + Fase 2 (pasang `alert`, `input-otp`, `scroll-area`, `breadcrumb`, buat `AppSelect`, `ResponsiveTabsList`, `UserAvatar`, `TooltipProvider`, refactor `AppShell`, `CommandPalette`, public `Sheet`).
2. **Batch B (Publik, Auth & Kiosk):** Fase 3 (bersihkan `trial`, `sign-in` 2FA `InputOTP`, `kiosk` 8 tombol & PIN display).
3. **Batch C (Admin Core):** Fase 4 (`dashboard`, `leads`, `students`, `students/[id]`, `schedules`, `attendance`, `billing`, `billing/[id]`, `learning`, `reports`, `settings`).
4. **Batch D (Portals & Polish):** Fase 5 + Fase 6 (`tutor/*`, `parent/*`, `student/*`, `loading.tsx`, audit regex 0 raw tags, build + viewport check).

---

## 5. Checklist Definition of Done (DoD)

- [ ] Seluruh `12` `<select>`, `9` `<table>`, dan `20` `<button>` mentah telah bermigrasi ke komponen dari `@/components/ui/*`.
- [ ] Seluruh `21` komponen eksisting di `src/components/ui` (+ `alert`, `input-otp`, `scroll-area`, `breadcrumb`) digunakan secara konsisten sesuai fungsinya.
- [ ] Tidak ada nested `<Link><Button>` di seluruh codebase (menggunakan `buttonVariants`).
- [ ] `<TabsList>` dapat di-scroll horizontal dengan rapi pada layar `360px` tanpa memotong label.
- [ ] Halaman operasional utama (`students`, `attendance`, `billing`, `leads`, `settings`) memiliki tampilan tabel desktop + kartu ringkas mobile (`md:hidden`).
- [ ] Topbar Portal Orang Tua, Navbar Publik (`Sheet`), dan Tablet Kiosk nyaman digunakan di `360px`, `768px`, `1024px`, dan `1440px`.
- [ ] `npm run typecheck`, `npm test`, dan `npm run build` lulus tanpa error.
