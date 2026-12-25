import { ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

const SECTIONS = [
  {
    title: "1. Minimasi Data Anak",
    body: "Anak usia PAUD, TK, dan SD awal tidak diwajibkan memiliki email, nomor telepon, atau kata sandi sendiri. Seluruh profil anak dikelola melalui akun orang tua/wali resmi (parent-managed profile).",
  },
  {
    title: "2. Persetujuan Eksplisit (Consent)",
    body: "Orang tua dapat mengelola persetujuan pemrosesan data pendidikan, notifikasi WhatsApp kehadiran, dan publikasi foto kegiatan kapan saja melalui menu Portal Orang Tua → Consent Privasi. Publikasi foto kegiatan bersifat opsional (default non-aktif).",
  },
  {
    title: "3. Pembatasan Akses Peran",
    body: "Tentor hanya dapat mengakses nama, jenjang, dan catatan belajar/alergi siswa di kelas yang diajar. Tentor tidak memiliki akses ke nomor telepon pribadi orang tua, alamat rumah lengkap, maupun data finansial.",
  },
  {
    title: "4. Keamanan QR, PIN & Hak Penghapusan",
    body: "Kartu QR siswa dapat di-rotate seketika jika hilang. Orang tua berhak mengajukan permintaan penghapusan/anonimisasi data pribadi anak sesuai ketentuan UU PDP, dengan tetap menjaga keutuhan catatan finansial dan audit wajib hukum.",
  },
];

export default function PrivacyPolicyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-12">
      <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <ShieldCheck className="h-6 w-6" />
        </div>
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Kebijakan Privasi & Data Anak</h1>
            <Badge variant="secondary">v2.0</Badge>
          </div>
          <p className="text-sm text-muted-foreground">Selaras dengan UU No. 27 Tahun 2022 (UU PDP)</p>
        </div>
      </div>

      <Card className="py-0 shadow-xs">
        <CardContent className="space-y-5 p-5 text-sm leading-relaxed sm:p-6">
          {SECTIONS.map((sec, idx) => (
            <div key={sec.title}>
              {idx > 0 ? <Separator className="mb-5" /> : null}
              <h2 className="font-display text-base font-bold text-foreground">{sec.title}</h2>
              <p className="mt-1.5 text-muted-foreground">{sec.body}</p>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
