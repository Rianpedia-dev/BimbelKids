"use client";

import Link from "next/link";
import {
  ArrowRight,
  Award,
  Calendar,
  CalendarClock,
  CheckCircle2,
  CreditCard,
  FileText,
  QrCode,
  ShieldCheck,
} from "lucide-react";
import { useDemoStore } from "@/context/demo-store";
import { formatTimeBranch } from "@/lib/formatters";
import { ATTENDANCE_METHOD_LABEL } from "@/lib/status-maps";
import { CurrencyText } from "@/components/shared/currency-text";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";

export default function ParentHomePage() {
  const {
    parents,
    activeParentId,
    students,
    activeChildId,
    branches,
    enrollments,
    attendances,
    sessions,
    invoices,
    badges,
    evaluations,
  } = useDemoStore();

  const parent = parents.find((p) => p.id === activeParentId);
  const child =
    students.find((s) => s.id === activeChildId && s.parentId === activeParentId) ??
    students.find((s) => s.parentId === activeParentId) ??
    students[0];
  const branch = branches.find((b) => b.id === child.branchId) ?? branches[0];
  const enr = enrollments.find((e) => e.studentId === child.id);

  // Urutkan berdasarkan waktu terbaru agar selalu menampilkan aktivitas terkini
  const latestAtt = [...attendances]
    .filter((a) => a.studentId === child.id)
    .sort((a, b) => (b.checkOutAt ?? b.checkInAt ?? "").localeCompare(a.checkOutAt ?? a.checkInAt ?? ""))[0];

  const latestEval = [...evaluations]
    .filter((e) => e.studentId === child.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];

  const nextSession = sessions
    .filter((s) => s.studentIds.includes(child.id) && s.status !== "cancelled" && s.status !== "completed")
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt))[0];

  const pendingInv = invoices.filter(
    (i) => i.studentId === child.id && (i.status === "pending" || i.status === "expired")
  );
  const childBadges = badges.filter((b) => b.studentId === child.id);
  const pct = enr ? Math.min(100, Math.round((enr.remainingSessions / Math.max(1, enr.totalSessions)) * 100)) : 0;

  return (
    <div className="space-y-4">
      <PageHeader
        className="mb-0"
        title={`Halo, ${parent?.fullName ?? "Ayah / Bunda"}`}
      />

      {/* Status Kehadiran Hari Ini */}
      <Alert className="rounded-[16px] border-emerald-200 bg-emerald-50/80 p-4 text-emerald-950 sm:p-5 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-100">
        <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
        <AlertTitle className="font-display text-base font-semibold sm:text-lg">
          {latestAtt?.checkOutAt
            ? `${child.nickname} sudah dijemput pukul ${formatTimeBranch(latestAtt.checkOutAt, branch.timezone)}`
            : latestAtt?.checkInAt
              ? `${child.nickname} sudah tiba pukul ${formatTimeBranch(latestAtt.checkInAt, branch.timezone)}`
              : "Belum ada check-in hari ini"}
        </AlertTitle>
        <AlertDescription className="text-xs text-emerald-900/85 dark:text-emerald-200/85">
          {latestAtt?.checkOutAt
            ? `Penjemput: ${latestAtt.pickedUpBy ?? "Wali"} · ${branch.name}`
            : latestAtt?.checkInAt
              ? `Metode: ${ATTENDANCE_METHOD_LABEL[latestAtt.method]} · Sedang mengikuti kelas di ${branch.name}`
              : `Jadwal berikutnya di ${branch.name}.`}
        </AlertDescription>
      </Alert>

      {/* Kuota & Tagihan */}
      <div className="grid grid-cols-1 items-stretch gap-4 lg:grid-cols-12">
        {enr ? (
          <Card className="lg:col-span-7">
            <CardHeader className="pb-2">
              <CardTitle className="flex flex-wrap items-center justify-between gap-2 text-base">
                <span className="min-w-0 truncate">{enr.packageName}</span>
                <StatusBadge
                  label={`Sisa ${enr.remainingSessions}/${enr.totalSessions} sesi`}
                  tone={enr.remainingSessions <= 2 ? "warning" : "info"}
                />
              </CardTitle>
              <CardDescription>Masa aktif s.d. {enr.validUntil}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <Progress value={pct} className="h-2.5" />
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                <span>Jatah izin terpakai</span>
                <span className="font-medium text-foreground tabular-nums">
                  {enr.usedExcusedReschedules} / {enr.maxExcusedReschedules}×
                </span>
              </div>
              {enr.remainingSessions <= 2 ? (
                <Alert className="border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900 dark:bg-amber-950/50 dark:text-amber-200">
                  <AlertDescription className="text-xs font-medium text-amber-900 dark:text-amber-200">
                    Kuota belajar {child.nickname} tinggal sedikit. Yuk perpanjang paket agar jadwal tetap aman.
                  </AlertDescription>
                </Alert>
              ) : null}
            </CardContent>
          </Card>
        ) : null}

        {pendingInv.length > 0 ? (
          <Card className="border-amber-200 py-0 lg:col-span-5 dark:border-amber-900">
            <CardContent className="flex h-full flex-col justify-between gap-4 p-5">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-200">
                  <CreditCard className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold">
                    {pendingInv.length} Tagihan Menunggu Pembayaran
                  </p>
                  <p className="truncate font-mono text-xs text-muted-foreground">
                    {pendingInv[0].invoiceNumber}
                  </p>
                  <p className="mt-1 font-display text-lg font-semibold text-foreground tabular-nums">
                    <CurrencyText amount={pendingInv[0].totalIdr} />
                  </p>
                </div>
              </div>
              <Link
                href="/parent/invoices"
                className={cn(buttonVariants({ size: "sm" }), "min-h-[44px] w-full sm:w-auto sm:self-start")}
              >
                Bayar Sekarang
                <ArrowRight className="ml-1.5 h-4 w-4" />
              </Link>
            </CardContent>
          </Card>
        ) : nextSession ? (
          <Card className="py-0 lg:col-span-5">
            <CardContent className="flex h-full flex-col justify-between gap-3 p-5">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <CalendarClock className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-medium text-muted-foreground">Kelas Berikutnya</p>
                  <p className="font-display text-base font-semibold">{nextSession.classGroupName}</p>
                  <p className="text-xs text-muted-foreground">
                    {nextSession.dateStr} · {nextSession.timeRange} · {nextSession.roomName}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Tentor: <strong className="text-foreground">{nextSession.tutorName}</strong>
                  </p>
                </div>
              </div>
              <Link
                href="/parent/reschedule"
                className={cn(
                  buttonVariants({ variant: "outline", size: "sm" }),
                  "min-h-[40px] w-full sm:w-auto sm:self-start"
                )}
              >
                <Calendar className="mr-1.5 h-3.5 w-3.5" />
                Ajukan Izin / Reschedule
              </Link>
            </CardContent>
          </Card>
        ) : null}
      </div>

      {/* Jadwal berikutnya bila card tagihan sedang tampil */}
      {pendingInv.length > 0 && nextSession ? (
        <Card className="py-0">
          <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <CalendarClock className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-medium text-muted-foreground">Jadwal Kelas Berikutnya</p>
                <p className="truncate font-display text-sm font-semibold">{nextSession.classGroupName}</p>
                <p className="text-xs text-muted-foreground">
                  {nextSession.dateStr} · {nextSession.timeRange} · {nextSession.roomName} · {nextSession.tutorName}
                </p>
              </div>
            </div>
            <Link
              href="/parent/reschedule"
              className={cn(buttonVariants({ variant: "outline", size: "sm" }), "min-h-[40px] w-full shrink-0 sm:w-auto")}
            >
              Ajukan Izin
            </Link>
          </CardContent>
        </Card>
      ) : null}

      {/* Catatan Tentor & Bintang Apresiasi */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {latestEval ? (
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-[15px]">Catatan Tentor Terbaru</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <p>{latestEval.strengthNote}</p>
              <Separator />
              <p className="text-xs text-muted-foreground">
                <strong className="text-foreground">Latihan di rumah:</strong> {latestEval.improvementNote}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {latestEval.behaviorTags.map((tag) => (
                  <Badge key={tag} variant="secondary" className="bg-accent text-[11px] font-medium text-accent-foreground">
                    {tag}
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>
        ) : null}

        {childBadges.length > 0 ? (
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-[15px]">
                Bintang {child.nickname}
              </CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {childBadges.map((b) => (
                <div
                  key={b.id}
                  className="rounded-[10px] border border-status-warn/25 bg-status-warn/10 px-3 py-2.5 text-xs text-foreground"
                >
                  <p className="font-semibold">{b.title}</p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">{b.description}</p>
                </div>
              ))}
            </CardContent>
          </Card>
        ) : null}
      </div>
    </div>
  );
}
