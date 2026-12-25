# Design System Rules — BimbelKids OS

## 1. Identitas Visual & Anti-Slop Mandate
* **Arah visual:** Operasional, hangat, membumi (*editorial utility*). Terasa seperti sistem internal sekolah/bimbel yang rapi—bukan *landing page* SaaS AI.
* **Larangan keras (Hard Bans):**
  * Dilarang memakai *gradient* ungu-biru, *neon glow*, atau *glassmorphism* (`backdrop-blur` berat) pada *card*, *sidebar*, maupun *modal*.
  * Dilarang memakai ilustrasi 3D *glossy* atau ikon ber-efek *drop shadow* besar di area kerja admin/tentor.
  * Dilarang menumpuk > 4 kartu KPI seragam di atas lipatan (*above the fold*).
  * Dilarang menggunakan *copywriting* generik/promosional di dalam aplikasi (hindari *"Unlock your potential"*, *"Seamless experience"*, *"AI-powered"*).
  * Dilarang membuat *component* baru untuk pola yang sudah ada di `src/components/ui/`.

## 2. Color Tokens (Semantic First)
Gunakan CSS custom properties / Tailwind v4 `@theme` tokens di [globals.css](src/app/globals.css); komponen dilarang menulis *hex* mentah di luar token.

* **Surface & Background**
  * `--bg-canvas`: `#FAF8F5` (latar utama hangat, mengurangi silau)
  * `--bg-surface`: `#FFFFFF` (*card*, *table*, *drawer*)
  * `--bg-subtle`: `#F2EFE9` (header tabel, *toolbar* sekunder, *empty well*)
  * `--border-hairline`: `#E3DDD3` (batas utama `1px`, pengganti *shadow* berat)
* **Text**
  * `--text-primary`: `#18201E` (teks utama & angka)
  * `--text-secondary`: `#525C58` (label, metadata, *breadcrumb*)
  * `--text-muted`: `#7C8581` (placeholder, catatan kaki)
* **Brand & Status (Maksimal 1 aksi utama + status fungsional)**
  * `--accent-primary`: `#1E4D3B` (tombol utama, *active nav*, fokus)
  * `--accent-primary-hover`: `#163A2C`
  * `--status-ok`: `#1F6F50` (hadir, lunas, *paid*)
  * `--status-warn`: `#A16207` (kuota ≤ 2, terlambat, *pending*)
  * `--status-danger`: `#B42318` (alfa, gagal bayar, *expired*)
  * `--status-info`: `#1D4E89` (izin/reschedule, *trial*)

## 3. Tipografi & Angka
* **Font family:** `Plus Jakarta Sans` untuk UI, `JetBrains Mono` / `tabular-nums` untuk kode invoice & jam.
* **Aturan angka:** Semua nominal rupiah, sisa sesi, jam kelas, dan persentase kehadiran **wajib** memakai `font-variant-numeric: tabular-nums` (`tabular-nums`).
* **Hierarki ukuran:**
  * Judul halaman: `20px–22px`, `font-semibold`, `tracking-tight`
  * Judul *section* / *drawer*: `15px–16px`, `font-semibold`
  * Body & sel tabel: `13px–14px`, `leading-relaxed`
  * Badge / metadata: `11px–12px`, `font-medium` (maksimal 1–2 kata)

## 4. Layout, Spasi & Density per Role
* **Radius:** `8px` untuk *input* & tombol, `10px–12px` untuk *card* & *modal*, `9999px` hanya untuk *status pill* kecil.
* **Elevation:** Utamakan `border: 1px solid var(--border-hairline)`. Pakai *shadow* tipis hanya untuk *popover*/*dropdown* mengambang.
* **Aturan per *role*:**
  * **Owner / Admin:** *Sidebar* tetap (`220px–240px`), *header* filter cabang/periode, **table-first** + *slide-over drawer* untuk detail/koreksi (hindari pindah halaman untuk aksi kecil).
  * **Tentor:** Fokus sesi hari ini; daftar siswa dengan aksi *check-in*, input nilai/catatan, dan unggah LKPD dalam 1–2 klik.
  * **Orang Tua:** *Mobile-first* (`max-w-md` / *single column*), kartu status anak hari ini di paling atas, tombol bayar/unduh rapor jelas, riwayat WA ringkas.
  * **Siswa:** Kontras tinggi, tombol besar, navigasi minimal (Jadwal, Tugas, QR/PIN), tanpa angka tagihan atau istilah administratif.

## 5. Aturan State Wajib (No Happy-Path Only)
Setiap halaman/modul harus menyertakan:
* **Loading:** *Skeleton* yang menyerupai bentuk akhir (tabel/kartu), bukan *spinner* penuh layar.
* **Empty state:** 1 kalimat penjelasan + 1 CTA spesifik (contoh: *"Belum ada jadwal hari ini"* → *Buat Jadwal*).
* **Error & conflict:** Pesan bahasa Indonesia yang jelas + info *request/event ID* bila relevan untuk *support*.
* **Destructive / financial actions:** *Refund*, *void invoice*, dan koreksi absensi wajib memakai *confirmation dialog* + kolom alasan (`reason`).

## 6. Workflow Implementasi
1. **Scaffold dulu:** Tokens, `AppShell`, `DataTable`, `StatusBadge`, dan `Sheet`/`Dialog` sebelum halaman fitur.
2. **Satu fitur = satu *slice*:** Sertakan *types*, *states* (loading/empty/error), dan *accessibility* (`aria-label`, *keyboard* ESC pada *drawer*).
3. **Audit pass:** Hapus *wrapper* berlapis, samakan *spacing* ke kelipatan `4px`, dan pangkas teks *badge* yang redundan.
