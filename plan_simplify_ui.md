# Plan Penyederhanaan & Perapihan UI Semua Halaman (BimbelKids OS)

> **Tujuan:** Membuat seluruh 33 halaman **BimbelKids OS** terasa **simpel, tenang, ringan dibaca, dan ramah pengguna** — tanpa jargon teknis backend, tanpa pintasan ganda yang sudah ada di sidebar, tanpa `Breadcrumb` di halaman utama, serta memangkas `Badge`, `Alert`, `CardDescription`, dan ikon yang tidak esensial.
>
> **Acuan visual:** Tetap patuh penuh pada [DESIGN.md](file:///c:/Rianpedia_Project/BimbelKids/DESIGN.md) (*editorial utility* `#FAF8F5`, `#FFFFFF`, `#F2EFE9`, `#E3DDD3`, `#1E4D3B`, `Plus Jakarta Sans` + `tabular-nums`).

---

## 1. Aturan Emas Penyederhanaan (Berlaku di Semua Halaman)

1. **Hapus jargon teknis / istilah developer dari UI** — pengguna akhir (orang tua, tentor, admin, anak) tidak perlu melihat:
   - `webhook idempoten`, `quota_ledgers`, `audit_logs`, `immutable`, `scrypt`, `Better Auth Organizations`, `presigned GET URL`, `presigned upload`, `rule-based transparan`, `pipeline`, `DLQ`, `UU PDP` yang diulang di setiap kartu/tombol.
   - Ganti dengan bahasa manusia singkat (contoh: *"Riwayat kuota"* alih-alih *"immutable quota_ledgers"*, *"File PDF"* alih-alih *"File PDF (via presigned upload)"*).
2. **Hapus `Breadcrumb` di halaman level-1** — hanya pertahankan di halaman **detail** (`/students/[id]`, `/billing/[id]`, `/tutor/sessions/[id]`, `/parent/children/[id]`, `/student/tasks/[id]`). Halaman yang sudah ada di sidebar (`/parent/invoices`, `/parent/reports`, `/parent/reschedule`, `/parent/consents`, `/tutor/grading`, `/tutor/materials`, `/student/badges`) tidak butuh breadcrumb!
3. **Hapus kartu pintasan yang menduplikasi Sidebar** — jika sebuah halaman sudah ada di Sidebar, jangan buat kartu link kedua di isi beranda (`parent/page.tsx` punya 3 kartu pintasan ganda; `tutor/page.tsx` punya 2 kartu link ganda; `student/page.tsx` punya tombol `Bintangku` di **3 tempat sekaligus**!).
4. **Satu baris header yang tenang** — `PageHeader` hanya berisi **judul singkat** (maks. 2–4 kata) + **1 tombol aksi utama** (bila perlu). `description` dihapus atau dipendekkan jadi ≤ 8 kata **tanpa nama tabel/teknis**.
5. **Pangkas `Badge`, `Alert`, dan `CardDescription` redundan:**
   - Maksimal **1 badge status** per kartu/baris (hapus badge yang mengulang teks judul/deskripsi).
   - `CardDescription` hanya dipertahankan jika benar-benar menambah informasi penting (jangan mengulang `CardTitle`).
   - `Alert` hanya dipakai untuk **peringatan penting** (alergi anak, kuota menipis, error/batas izin) — hapus banner informatif pasif yang terus muncul di atas halaman.
   - Hapus ikon dekoratif kecil yang menempel di setiap `CardTitle` (biarkan ikon di navigasi, status penting, empty state, dan tombol aksi utama).

---

## 2. Penyederhanaan Global (Shell & Komponen Bersama)

| File | Yang Dihapus / Disederhanakan | Hasil Akhir |
| :--- | :--- | :--- |
| [app-shell.tsx](file:///c:/Rianpedia_Project/BimbelKids/src/components/layout/app-shell.tsx) | • Hapus badge konteks duplikat di topbar desktop (`{portalMeta.subtitle}` yang sudah ada di sidebar!).<br>• Di sidebar `student`, hapus badge jumlah bintang jika sudah ada pill `Bintangku` di header (atau hapus pill `Bintangku` di header — cukup 1 di sidebar + 1 di hero!).<br>• Pendekkan label menu sidebar menjadi 1–2 kata (`Lead & Trial` → `Pendaftar`, `Siswa & Kuota` → `Siswa`, `Jadwal & Makeup` → `Jadwal`, `Materi & Tugas` → `Materi`, `Billing & Refund` → `Tagihan`, `Rapor Bulanan` → `Rapor`, `Retensi & Churn` → `Retensi`, `Profil, QR & PIN` → `Profil Anak`, `Izin & Reschedule` → `Izin`, `Tagihan & Bayar` → `Tagihan`, `Consent Privasi` → `Privasi`, `Kelas Hari Ini` → `Hari Ini`, `Absensi & Sesi` → `Absensi`, `Koreksi Tugas` → `Tugas`, `Materi & LKPD` → `Materi`, `Belajar & Tugas` → `Tugas`, `Lemari Bintang` → `Bintang`).<br>• Hapus tombol `Buka Tablet Kiosk` dari footer sidebar tentor (cukup di admin). | Sidebar sangat bersih, mudah dipindai dalam 1 detik. |
| [page-header.tsx](file:///c:/Rianpedia_Project/BimbelKids/src/components/shared/page-header.tsx) | • Biarkan `description` opsional & ringan (`text-[13px]`), kurangi `mb-6` → `mb-4` / `space-y-4` agar rapat namun lega. | Header ringkas & fokus. |
| [status-maps.ts](file:///c:/Rianpedia_Project/BimbelKids/src/lib/status-maps.ts) | • Pangkas label status > 2 kata (`Menunggu Persetujuan` → `Menunggu`, `Menunggu Owner` → `Menunggu`, `Direview Admin` → `Direview`, `Draft Tentor` → `Draft`, `Kelas Pengganti` → `Pengganti`, `Trial Terjadwal` → `Terjadwal`, `Trial Selesai` → `Selesai`, `Tidak Hadir` → `No-show`, `Menunggu Bayar` → `Belum Bayar`, `Refund Parsial` → `Refund`, `Perlu Revisi` → `Revisi`). | Status pill 1–2 kata sesuai `DESIGN.md`. |
| [role-switcher.tsx](file:///c:/Rianpedia_Project/BimbelKids/src/components/layout/role-switcher.tsx) | • Hapus teks panjang `"Mode Demo:"` di topbar (cukup tampilkan nama role + ikon kecil) dan hapus deskripsi panjang di tiap item dropdown. | Topbar lebih lega di mobile & desktop. |

---

## 3. Plan Perapihan Spesifik — Semua Halaman

### A. Admin & Owner (12 Halaman)

| Halaman | Yang Dihapus | Yang Disederhanakan / Diperbaiki |
| :--- | :--- | :--- |
| **`/dashboard`** | • Hapus deskripsi jam operasional & kode cabang di `PageHeader`.<br>• Hapus tombol `Buka Tablet Kiosk` di header (sudah ada di sidebar).<br>• Hapus ikon berwarna di pojok tiap kartu KPI.<br>• Hapus `CardDescription` di kedua chart. | • Header cukup: `Dashboard` + nama cabang.<br>• 4 kartu KPI bersih (label, angka `tabular-nums`, 1 subline singkat).<br>• Panel `Perlu Tindakan` disisakan hanya item dengan `count > 0` (atau tampilkan *"Semua beres"*).<br>• List sesi cukup 4 baris ringkas tanpa avatar duplikat. |
| **`/leads`** | • Hapus deskripsi panjang *"Kelola calon siswa, jadwal trial, observasi tentor, dan konversi 1-klik"*.<br>• Hapus avatar di tiap kartu Kanban (sempit!). | • Header: `Pendaftar` + toggle `Kanban / Tabel` + tombol `Tambah`.<br>• Kartu Kanban cukup 3 baris: **Nama anak**, **Usia & program**, **Ortu / WA**.<br>• Ubah toast `"notif WA masuk antrean (simulasi)"` → *"Trial dijadwalkan."* |
| **`/students`** | • Hapus deskripsi jumlah siswa (tampilkan angka di samping judul atau tab).<br>• Hapus badge berlebih di mobile card. | • Header: `Siswa` + kolom cari + filter kuota.<br>• Tabel ramping: Nama, Level, Wali, Sisa Kuota (angka + bar tipis), Status, Aksi. |
| **`/students/[id]`** | • Hapus jargon `scrypt` di tab PIN (`"PIN Aktif (Tersimpan ter-hash scrypt)"` → *"PIN aktif"*).<br>• Hapus jargon `"entri immutable baru pada quota_ledgers & audit_logs"` → *"Catatan perubahan tersimpan di riwayat kuota."*<br>• Hapus `CardDescription` di tiap kartu yang hanya mengulang judul. | • **Pertahankan** `Breadcrumb` (`Siswa > Nama`).<br>• **Pertahankan** `Alert` alergi (kritis!).<br>• Tab pendek: `Ringkasan`, `QR & PIN`, `Kuota`, `Riwayat`. |
| **`/schedules`** | • Hapus deskripsi *"Deteksi bentrok ruangan/tentor aktif · Otomatis lewati hari libur"*.<br>• Hapus ikon `CalendarDays` inline di tiap baris sesi. | • Header: `Jadwal` + tombol `Buat Jadwal`.<br>• Tab pendek: `Sesi`, `Rombel`, `Izin (N)`.<br>• Setiap baris sesi cukup: Nama kelas, status pill, tanggal/jam/ruang/tentor, 1–2 tombol aksi. |
| **`/attendance`** | • Hapus jargon *"quota_ledgers & audit_logs"* di deskripsi `PageHeader`.<br>• Hapus `CardDescription` duplikat. | • Header: `Absensi` + filter tanggal/kelas.<br>• Baris tabel/kartu ringkas: Siswa, Kelas, Jam, Status, tombol `Koreksi`. |
| **`/learning`** | • Hapus `CardDescription` berlebih & ikon kotak besar `h-10 w-10` di kartu materi (ganti ikon inline kecil).<br>• Pangkas `description` `PageHeader`. | • Header: `Materi & Tugas` + tombol `Tambah`.<br>• Tab pendek: `Materi`, `Tugas`.<br>• Hapus toast `(simulasi)` → *"Membuka pratinjau."* |
| **`/billing`** | • Hapus jargon *"Webhook pembayaran idempoten (QRIS/VA/E-Wallet) & Credit Note terpisah"*. | • Header: `Tagihan`.<br>• 3 kartu KPI ringkas (`Lunas`, `Menunggu`, `Kedaluwarsa`) tanpa teks berlebih.<br>• Tab pendek: `Invoice`, `Pembayaran`, `Refund`. |
| **`/billing/[id]`** | • Hapus teks panjang berulang pada metadata invoice. | • **Pertahankan** `Breadcrumb` (`Tagihan > INV-...`).<br>• Fokus: info siswa/wali, tabel item, ringkasan total, tombol `Cetak PDF` & `Aksi`. |
| **`/reports`** | • Hapus deskripsi `"Pipeline: Draft Tentor → Review Admin → Terbit ke Orang Tua (PDF + notifikasi WA)."`.<br>• Hapus `(simulasi)` di toast unduh PDF. | • Header: `Rapor` + filter bulan.<br>• Daftar bersih: Siswa, Periode, Skor rata-rata, Status pill, tombol `Terbitkan` / `PDF`. |
| **`/reports/retention`** | • Hapus deskripsi rumus panjang `"Rule-based transparan: ≥ 2× alpha..."` (taruh di tooltip/info singkat jika perlu).<br>• Hapus `(simulasi)` pada toast WA. | • Header: `Retensi`.<br>• 3 KPI ringkas + daftar siswa perlu perhatian dengan alasan singkat & 1 tombol `Hubungi WA`. |
| **`/settings`** | • Hapus jargon `"immutable"`, `"Better Auth Organizations"`, `"RBAC"`, `"DLQ"` di judul/deskripsi.<br>• Pangkas jumlah tab dari 6 yang panjang menjadi label 1 kata: `Cabang`, `Staf`, `Kiosk`, `Notifikasi`, `Promo`, `Riwayat`.<br>• Hapus blok JSON `BEFORE`/`AFTER` mentah dari tampilan default (sembunyikan di tombol `Lihat Detail`). | • Jauh lebih mudah dipahami pemilik bimbel non-teknis. |

---

### B. Portal Tentor (4 Halaman)

| Halaman | Yang Dihapus | Yang Disederhanakan / Diperbaiki |
| :--- | :--- | :--- |
| **`/tutor`** | • **Hapus banner `Alert` UU PDP** yang muncul permanen di atas halaman.<br>• **Hapus 2 kartu pintasan** (`Tugas belum dinilai`, `Materi & LKPD`) karena sudah ada di sidebar & bottom nav.<br>• Hapus `PageHeader` description *"Absensi cepat 1-tap, catatan sesi, evaluasi rubrik, dan koreksi tugas siswa."*<br>• Hapus tab `Semua` (cukup `Hari Ini / Mendatang` & `Selesai`). | • Halaman super fokus: sapaan singkat `Halo, Kak Rina` + 1 angka ringkas kelas aktif + daftar kartu sesi yang langsung bisa diklik. |
| **`/tutor/sessions/[id]`** | • Hapus badge `Dievaluasi` bertumpuk dengan badge kuota (cukup 1 baris status kecil teks *"Sudah dievaluasi"*).<br>• Hapus tombol `Catat Pulang` jika belum `Hadir` (sudah bagus) & sederhanakan tombol jadi 1 baris rapi: `Rubrik`, `Badge`, `Pulang`. | • **Pertahankan** `Breadcrumb` (`Hari Ini > Nama Kelas`).<br>• **Pertahankan** `Alert` alergi (penting untuk keselamatan anak!).<br>• Catatan sesi diperkecil jadi textarea 1–2 baris kolaps/ringkas di bawah absensi agar daftar siswa langsung tampil di atas lipatan. |
| **`/tutor/grading`** | • **Hapus `Breadcrumb`** (sudah ada di sidebar).<br>• Hapus teks `Preview file privat via presigned GET URL (simulasi)` → cukup nama file.<br>• Hapus `PageHeader` description. | • Header: `Tugas`.<br>• Filter tab (`Semua`, `Belum Dinilai`, `Dinilai`) + search bar sejajar.<br>• List submission kiri + form nilai & feedback kanan (atau sheet di mobile). |
| **`/tutor/materials`** | • **Hapus `Breadcrumb`** (sudah ada di sidebar).<br>• Hapus `description` `PageHeader` & `DialogDescription` panjang.<br>• Ganti `"File PDF (via presigned upload)"` → `"File PDF"`.<br>• Hapus `"Pratinjau file privat via presigned URL (mode demo)"`. | • Header: `Materi` + tombol `Tambah`.<br>• Filter format (`Semua`, `PDF`, `Video`) + cari.<br>• Kartu ringkas 3 baris: Judul, Level · Sesi, badge format + tombol `Lihat`. |

---

### C. Portal Orang Tua (6 Halaman)

| Halaman | Yang Dihapus | Yang Disederhanakan / Diperbaiki |
| :--- | :--- | :--- |
| **`/parent`** | • **Hapus 3 kartu pintasan** (`Profil, QR & PIN`, `Consent Privasi`, `Rapor Bulanan`) — semuanya sudah ada di sidebar & bottom nav!<br>• Hapus `PageHeader` description panjang.<br>• Hapus `CardDescription` berulang di kartu catatan & bintang. | • Mobile-first super tenang: **1 kartu status anak hari ini** di paling atas + **1 kartu sisa kuota & jadwal berikutnya** + **1 kartu tagihan (hanya jika ada yg belum bayar)** + **catatan tentor terbaru**. Selesai! |
| **`/parent/children/[id]`** | • Hapus **6 dari 8 `CardDescription`** yang hanya mengulang judul.<br>• Hapus 3 tombol pintasan di `PageHeader` (`Izin`, `Rapor`, `Privasi` — semua sudah ada di sidebar!).<br>• Hapus penjelasan `"ter-hash aman"` di tab PIN → cukup `"PIN aktif"`. | • **Pertahankan** `Breadcrumb` (`Beranda > Nama Anak`).<br>• **Pertahankan** `Alert` alergi.<br>• 3 tab ringkas: `Profil`, `Kartu QR`, `PIN Kiosk`. |
| **`/parent/reschedule`** | • **Hapus `Breadcrumb`** (sudah ada di sidebar).<br>• Hapus badge `Sisa jatah` duplikat (cukup 1 kalimat kecil di atas form). | • Header: `Izin Kelas`.<br>• Form 2 kolom (desktop) / 1 kolom (mobile): Pilih sesi, alasan, tombol `Ajukan`.<br>• Riwayat pengajuan sederhana di samping/bawah. |
| **`/parent/invoices`** | • **Hapus `Breadcrumb`** (sudah ada di sidebar).<br>• Hapus 3 kartu KPI atas (terlalu ramai untuk orang tua — cukup 1 ringkasan kecil atau langsung filter tab `Belum Bayar` / `Lunas`!).<br>• Hapus jargon `"webhook idempoten"` di dialog pembayaran & toast. | • Header: `Tagihan`.<br>• Tab: `Semua`, `Belum Bayar`, `Lunas`.<br>• Kartu tagihan bersih: Judul paket, nominal besar `tabular-nums`, status pill, tombol `Rincian` & `Bayar` / `Kwitansi`. |
| **`/parent/reports`** | • **Hapus `Breadcrumb`** (sudah ada di sidebar).<br>• Hapus `description` `PageHeader` & `CardDescription` berulang.<br>• Hapus tombol `Pratinjau` terpisah jika semua isi rapor sudah tampil lengkap di kartu (cukup 1 tombol `Unduh PDF`!). | • Header: `Rapor`.<br>• Tiap kartu langsung tampil: Periode, 3 angka (`Hadir`, `Tugas`, `Fokus`), chart ringkas, catatan tentor, tombol `Unduh PDF`. |
| **`/parent/consents`** | • **Hapus `Breadcrumb`** (sudah ada di sidebar).<br>• **Hapus duplikasi `QrBadgeCard`** (kartu QR sudah ada di halaman `/parent/children/[id]` — cukup 1 tombol link *"Lihat Kartu QR"* atau fokus murni pada **Persetujuan Privasi**!).<br>• Hapus tombol ganda di `PageHeader`. | • Header: `Privasi`.<br>• 1 kartu bersih berisi 3 toggle persetujuan dengan teks jelas + link kecil ke *Kebijakan Privasi* + bagian *Hapus Data Anak* yang rapi di bawah. |

---

### D. Portal Siswa (3 Halaman)

| Halaman | Yang Dihapus | Yang Disederhanakan / Diperbaiki |
| :--- | :--- | :--- |
| **`/student`** | • **Hapus duplikasi tombol `Bintangku`** (saat ini muncul di sidebar, topbar, DAN hero — cukup **1** di sidebar/bottom nav dan **1** di hero!).<br>• Hapus badge `Semangat belajar hari ini` di dalam hero.<br>• Hapus `description` berulang. | • Ramah anak, super bersih: sapaan besar `Hai, Aisyah!` + kartu `Kelas Berikutnya` + daftar kartu `Tugas`. |
| **`/student/badges`** | • **Hapus `Breadcrumb`** (sudah ada di sidebar).<br>• Hapus badge jumlah bintang yang mengulang judul. | • Header: `Bintangku`.<br>• Grid kartu bintang warna lembut, ikon, judul, tanggal. |
| **`/student/tasks/[id]`** | • Hapus badge tipe tugas jika judul sudah jelas.<br>• Sederhanakan teks alert hasil penilaian. | • **Pertahankan** `Breadcrumb` (`Belajar > Judul Tugas`).<br>• Fokus 1 kolom besar: instruksi singkat, soal/upload foto, 1 tombol kirim besar. |

---

### E. Publik, Auth & Kiosk (9 Halaman)

| Halaman | Yang Dihapus | Yang Disederhanakan / Diperbaiki |
| :--- | :--- | :--- |
| **`/`** | • Hapus 3 klaim kecil di bawah search bar (`Multi-Cabang`, `Notifikasi WA < 60 detik`, `Webhook Pembayaran Idempoten`).<br>• Hapus jargon `"webhook idempoten"` di kartu modul.<br>• Hapus badge panjang di atas headline (atau singkat jadi `BimbelKids OS`). | • Hero tenang & fokus: headline, 1 kalimat subjudul, 2 tombol CTA, 1 kolom cari program.<br>• 4 kartu portal + 6 kartu alur ringkas tanpa teks berlebih. |
| **`/program`** | • Hapus badge ikon `Users` di tiap kartu bila cukup teks `4–7 thn`. | • Fokus: judul, deskripsi singkat, jenjang usia, tahapan level, 1 tombol `Daftar Trial`. |
| **`/trial`** | • Hapus badge promo/marketing `Tanpa Biaya • Termasuk Observasi Tentor` di atas judul. | • Form pendek 1 kolom rapi tanpa distraksi. |
| **`/kebijakan-privasi`** | • Hapus badge `v2.0` besar di samping judul (pindah ke teks kecil di bawah). | • Dokumen teks tenang, mudah dibaca orang tua. |
| **`/sign-in`** | • Ganti `"Masuk (Simulasi Better Auth)"` → `"Masuk"`.<br>• Sederhanakan bagian tombol demo role (jadi 1 baris ringkas atau expandable `"Coba Akun Demo"`). | • Layar login fokus & profesional. |
| **`/sign-up`, `/forgot-password`, `/accept-invite`** | • Pangkas `CardDescription` yang terlalu panjang & hapus `(simulasi)` di toast. | • Singkat, jelas, langsung ke form. |
| **`/kiosk/[branchSlug]`** | • Hapus badge jam/online berlebih di mobile (cukup indikator titik hijau kecil).<br>• Persingkat teks instruksi demo di panel kanan. | • Layar sentuh anak super besar, kontras tinggi, minim teks. |

---

## 4. Urutan Eksekusi (4 Gelombang Aman)

1. **Gelombang 1 — Global & Navigasi:** `status-maps.ts`, `role-switcher.tsx`, `app-shell.tsx` (label sidebar pendek, buang badge duplikat, buang `Bintangku` duplikat).
2. **Gelombang 2 — Portal Orang Tua & Siswa (9 halaman):** hapus breadcrumb level-1, hapus 3 kartu pintasan di `/parent`, hapus duplikasi QR di `/parent/consents`, hapus 3 KPI di `/parent/invoices`, pangkas `CardDescription` & jargon.
3. **Gelombang 3 — Portal Tentor (4 halaman):** hapus banner UU PDP permanen, hapus 2 kartu link ganda di `/tutor`, hapus breadcrumb level-1 & jargon `presigned URL`.
4. **Gelombang 4 — Admin, Publik, Auth & Kiosk (21 halaman):** pangkas deskripsi `PageHeader`, hapus jargon backend (`immutable`, `scrypt`, `Better Auth`, `webhook idempoten`, `quota_ledgers`), rapikan `/dashboard` & `/settings`.

### Kriteria Selesai
- Tidak ada istilah internal backend (`scrypt`, `immutable`, `idempoten`, `presigned`, `Better Auth`, `quota_ledgers`, `DLQ` mentah) yang terlihat oleh user biasa.
- Tidak ada kartu pintasan di beranda yang menduplikasi link Sidebar.
- Tidak ada `Breadcrumb` di halaman level-1.
- Setiap `StatusBadge` maksimal **1–2 kata**.
- `npm run typecheck`, `$env:CI=''; npm test`, dan `npm run build` lulus tanpa error.
