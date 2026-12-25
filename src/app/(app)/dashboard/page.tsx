"use client";

import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  CreditCard,
  GraduationCap,
  TrendingUp,
  UserPlus,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useDemoStore } from "@/context/demo-store";
import { ATTENDANCE_TREND_14D, REVENUE_TREND_6M } from "@/data/mock-db";
import { formatIDR, formatShortIDR } from "@/lib/formatters";
import { SESSION_STATUS_META } from "@/lib/status-maps";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { UserAvatar } from "@/components/shared/user-avatar";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export default function DashboardPage() {
  const {
    activeBranch,
    students,
    enrollments,
    invoices,
    leads,
    sessions,
    reschedules,
    dlq,
    creditNotes,
  } = useDemoStore();

  const branchStudents = students.filter((s) => s.branchId === activeBranch.id);
  const branchEnr = enrollments.filter((e) => e.branchId === activeBranch.id);
  const branchInv = invoices.filter((i) => i.branchId === activeBranch.id);
  const branchLeads = leads.filter((l) => l.branchId === activeBranch.id);
  const branchSessions = sessions.filter((s) => s.branchId === activeBranch.id);

  const paidRevenue = branchInv
    .filter((i) => i.status === "paid")
    .reduce((acc, i) => acc + i.paidIdr, 0);
  const pendingAmount = branchInv
    .filter((i) => i.status === "pending" || i.status === "expired")
    .reduce((acc, i) => acc + (i.totalIdr - i.paidIdr), 0);
  const lowQuotaCount = branchEnr.filter((e) => e.status === "active" && e.remainingSessions <= 2).length;
  const openDlq = dlq.filter((d) => !d.resolvedAt).length;
  const pendingReschedules = reschedules.filter(
    (r) => r.branchId === activeBranch.id && r.status === "pending_approval"
  ).length;
  const pendingCn = creditNotes.filter(
    (c) => c.branchId === activeBranch.id && c.status === "pending_approval"
  ).length;
  const newLeadCount = branchLeads.filter((l) => l.status === "new" || l.status === "trial_scheduled").length;

  const kpis = [
    {
      label: "Siswa Aktif",
      value: String(branchStudents.length),
      sub: `${lowQuotaCount} kuota ≤ 2 sesi`,
      icon: GraduationCap,
      color: "bg-accent text-primary",
    },
    {
      label: "Kehadiran Hari Ini",
      value: "92%",
      sub: "Rata-rata 14 hari: 90,2%",
      icon: CheckCircle2,
      color: "bg-status-ok/10 text-status-ok",
    },
    {
      label: "Pendapatan Lunas",
      value: formatShortIDR(paidRevenue),
      sub: formatIDR(paidRevenue),
      icon: TrendingUp,
      color: "bg-status-info/10 text-status-info",
    },
    {
      label: "Tagihan Pending",
      value: formatShortIDR(pendingAmount),
      sub: `${branchInv.filter((i) => i.status === "pending" || i.status === "expired").length} invoice aktif`,
      icon: CreditCard,
      color: "bg-status-warn/10 text-status-warn",
    },
  ];

  const actionItems = [
    { label: "Lead & Trial aktif di pipeline", count: newLeadCount, href: "/leads", tone: "info" as const },
    { label: "Siswa kuota tersisa ≤ 2 sesi", count: lowQuotaCount, href: "/students", tone: "warning" as const },
    { label: "Pengajuan reschedule pending", count: pendingReschedules, href: "/schedules", tone: "info" as const },
    { label: "Credit Note menunggu Owner", count: pendingCn, href: "/billing", tone: "accent" as const },
    { label: "Job notifikasi WA di DLQ", count: openDlq, href: "/settings", tone: "danger" as const },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Dashboard ${activeBranch.name}`}
      />

      {/* KPI Row — maksimal 4 kartu bersih di atas lipatan */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((kpi) => (
          <Card key={kpi.label} className="min-w-0 py-0">
            <CardContent className="p-4">
              <span className="text-xs font-medium text-muted-foreground">{kpi.label}</span>
              <p className="mt-1.5 text-2xl font-semibold tabular-nums">{kpi.value}</p>
              <p className="mt-0.5 truncate text-[11px] text-muted-foreground tabular-nums">{kpi.sub}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Charts */}
      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="min-w-0">
          <CardHeader className="pb-2">
            <CardTitle className="text-[15px] font-semibold">Kehadiran 14 Hari (%)</CardTitle>
          </CardHeader>
          <CardContent className="h-56 min-w-0 sm:h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={ATTENDANCE_TREND_14D} margin={{ top: 10, right: 12, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-hairline)" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: "var(--text-muted)" }} interval="preserveStartEnd" minTickGap={20} />
                <YAxis tick={{ fontSize: 11, fill: "var(--text-muted)" }} domain={[0, 100]} />
                <Tooltip />
                <Line type="monotone" dataKey="hadir" name="Hadir %" stroke="var(--accent-primary)" strokeWidth={2.5} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="telat" name="Telat %" stroke="var(--status-warn)" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="min-w-0">
          <CardHeader className="pb-2">
            <CardTitle className="text-[15px] font-semibold">Pendapatan 6 Bulan</CardTitle>
          </CardHeader>
          <CardContent className="h-56 min-w-0 sm:h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={REVENUE_TREND_6M} margin={{ top: 10, right: 12, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-hairline)" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: "var(--text-muted)" }} minTickGap={16} />
                <YAxis tick={{ fontSize: 11, fill: "var(--text-muted)" }} tickFormatter={(v) => `${Math.round(v / 1_000_000)}jt`} />
                <Tooltip formatter={(val: number) => formatIDR(val)} />
                <Bar dataKey="kemang" name="Kemang" fill="var(--accent-primary)" radius={[6, 6, 0, 0]} />
                <Bar dataKey="dago" name="Dago" fill="var(--status-info)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Bottom Split — stack di iPad Landscape 1024px agar lega */}
      <div className="grid gap-5 xl:grid-cols-5">
        <Card className="min-w-0 shadow-xs xl:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
              Perlu Tindakan Hari Ini
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {actionItems.map((item) => (
              <Link
                key={item.label}
                href={item.href}
                className="flex min-h-[48px] items-center justify-between gap-2 rounded-xl border bg-muted/30 px-3.5 py-2.5 text-sm transition hover:bg-muted"
              >
                <span className="min-w-0 truncate font-medium">{item.label}</span>
                <div className="flex shrink-0 items-center gap-2">
                  <StatusBadge label={String(item.count)} tone={item.count > 0 ? item.tone : "success"} />
                  <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
                </div>
              </Link>
            ))}
          </CardContent>
        </Card>

        <Card className="min-w-0 shadow-xs xl:col-span-3">
          <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="flex items-center gap-2 text-base">
                <CalendarClock className="h-4 w-4 shrink-0 text-primary" />
                Sesi Kelas Cabang Ini
              </CardTitle>
              <CardDescription>Status berlangsung, selesai, dan sesi pengganti.</CardDescription>
            </div>
            <Link href="/schedules" className={cn(buttonVariants({ variant: "link", size: "sm" }), "px-0 text-xs")}>
              Lihat Kalender →
            </Link>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {branchSessions.slice(0, 4).map((ses) => (
              <div
                key={ses.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border px-3.5 py-3"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <UserAvatar name={ses.tutorName} />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{ses.classGroupName}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {ses.dateStr} · {ses.timeRange} · {ses.roomName} · {ses.tutorName}
                    </p>
                  </div>
                </div>
                <StatusBadge meta={SESSION_STATUS_META[ses.status]} />
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
