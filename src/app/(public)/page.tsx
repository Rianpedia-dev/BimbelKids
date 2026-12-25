import Link from "next/link";
import {
  ArrowRight,
  BookOpenCheck,
  CalendarClock,
  FileText,
  QrCode,
  ReceiptText,
  Search,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const PHASES = [
  {
    icon: UserCheck,
    title: "Lead & Trial Class",
    desc: "Form publik, jadwal trial, observasi tentor, dan konversi ke siswa aktif.",
  },
  {
    icon: QrCode,
    title: "Check-in QR / PIN + WA",
    desc: "Bukti kedatangan dan penjemputan anak langsung dikirim ke WhatsApp orang tua.",
  },
  {
    icon: CalendarClock,
    title: "Jadwal Anti-Bentrok",
    desc: "Generator kelas rutin, lewati hari libur otomatis, tentor pengganti, dan kelas makeup.",
  },
  {
    icon: BookOpenCheck,
    title: "LKPD, Tugas & Rubrik",
    desc: "Unggah foto lembar kerja, kuis pilihan ganda, catatan perilaku, dan apresiasi bintang.",
  },
  {
    icon: ReceiptText,
    title: "Tagihan & Kuota",
    desc: "Pembayaran QRIS/VA/e-wallet otomatis dan buku besar kuota sesi yang jelas.",
  },
  {
    icon: FileText,
    title: "Rapor Mini PDF",
    desc: "Ringkasan perkembangan bulanan siap unduh beserta pengingat kuota & risiko churn.",
  },
];

const ROLE_CARDS = [
  {
    label: "Owner & Admin",
    desc: "Dashboard cabang, lead, jadwal, tagihan & audit log",
    href: "/dashboard",
  },
  {
    label: "Portal Tentor",
    desc: "Absensi kelas hari ini, LKPD, nilai rubrik & badge",
    href: "/tutor",
  },
  {
    label: "Portal Orang Tua",
    desc: "Status tiba/pulang anak, bayar tagihan & rapor PDF",
    href: "/parent",
  },
  {
    label: "Tablet Kiosk Cabang",
    desc: "Scan QR & keypad PIN besar untuk check-in anak",
    href: "/kiosk/kemang",
  },
];

export default function LandingPage() {
  return (
    <div className="bg-background">
      {/* Editorial flat hero (no gradients, no glassmorphism) */}
      <section className="border-b border-border bg-subtle/50 px-4 py-12 sm:px-6 sm:py-16 lg:py-20">
        <div className="mx-auto flex max-w-[1024px] flex-col items-center text-center">
          <Badge
            variant="outline"
            className="mb-5 h-auto rounded-full border-border bg-card px-3.5 py-1 text-xs font-medium text-foreground"
          >
            BimbelKids OS
          </Badge>

          <h1 className="max-w-3xl text-balance text-3xl font-semibold leading-tight tracking-tight text-foreground sm:text-4xl lg:text-5xl">
            Orang Tua Tenang, Admin Rapi, Belajar Anak Lebih Terukur
          </h1>

          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
            Satukan absensi QR/PIN dengan notifikasi WhatsApp, buku besar kuota sesi, tagihan
            QRIS/VA, hingga rapor perkembangan bulanan dalam satu sistem internal yang rapi.
          </p>

          <div className="mt-7 flex w-full flex-col items-center justify-center gap-3 sm:w-auto sm:flex-row">
            <Link
              href="/trial"
              className={cn(
                buttonVariants({ size: "lg" }),
                "h-11 w-full px-6 text-sm font-semibold sm:w-auto"
              )}
            >
              Daftar Trial Gratis
              <ArrowRight className="ml-1.5 h-4 w-4" />
            </Link>
            <Link
              href="/dashboard"
              className={cn(
                buttonVariants({ variant: "outline", size: "lg" }),
                "h-11 w-full px-6 text-sm font-semibold sm:w-auto"
              )}
            >
              Jelajahi Demo Aplikasi
            </Link>
          </div>

          <form action="/program" className="relative mt-7 w-full max-w-[560px]">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
            <Input
              name="q"
              placeholder="Cari program, jenjang, atau cabang..."
              className="h-11 pl-10 pr-4 text-sm"
            />
          </form>
        </div>
      </section>

      {/* Role Portal Cards (max 4, clean hairline cards) */}
      <section className="mx-auto max-w-[1280px] px-4 py-10 sm:px-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {ROLE_CARDS.map((card) => (
            <Link key={card.href} href={card.href} className="group block">
              <Card className="h-full transition hover:border-primary/50 hover:bg-subtle/40">
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between gap-2">
                    <CardTitle className="text-[15px] font-semibold">{card.label}</CardTitle>
                    <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground transition group-hover:translate-x-0.5 group-hover:text-primary" />
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-[13px] leading-relaxed text-muted-foreground">{card.desc}</p>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </section>

      {/* 6 Operational Modules */}
      <section className="mx-auto max-w-[1280px] px-4 pb-16 pt-6 sm:px-6">
        <div className="mb-8 max-w-2xl">
          <h2 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
            6 Alur Operasional dalam Satu Sistem
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Dirancang khusus untuk operasional harian bimbel PAUD, TK, SD, dan SMP tanpa rekap
            spreadsheet manual.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {PHASES.map((phase) => (
            <Card key={phase.title} className="transition hover:border-primary/40">
              <CardHeader className="pb-2">
                <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-[8px] bg-accent text-primary">
                  <phase.icon className="h-5 w-5" />
                </div>
                <CardTitle className="text-[15px] font-semibold">{phase.title}</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription className="text-[13px] leading-relaxed">
                  {phase.desc}
                </CardDescription>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}
