"use client";

import Link from "next/link";
import { AlertTriangle, MessageCircle, TrendingDown } from "lucide-react";
import { toast } from "sonner";
import { useDemoStore } from "@/context/demo-store";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { UserAvatar } from "@/components/shared/user-avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function RetentionPage() {
  const { activeBranch, students, parents, enrollments } = useDemoStore();
  const branchStudents = students.filter((s) => s.branchId === activeBranch.id);
  const atRisk = branchStudents.filter(
    (s) => s.churnRisk?.level === "high" || s.churnRisk?.level === "medium"
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Retensi"
        description={`Siswa perlu follow-up (${activeBranch.name})`}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className="py-0">
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Risiko Tinggi</p>
            <p className="mt-1 font-display text-2xl font-bold text-rose-600 tabular-nums">
              {atRisk.filter((s) => s.churnRisk?.level === "high").length}
            </p>
          </CardContent>
        </Card>
        <Card className="py-0">
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Risiko Sedang</p>
            <p className="mt-1 font-display text-2xl font-bold text-amber-600 tabular-nums">
              {atRisk.filter((s) => s.churnRisk?.level === "medium").length}
            </p>
          </CardContent>
        </Card>
        <Card className="py-0">
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Target Renewal Rate</p>
            <p className="mt-1 font-display text-2xl font-bold text-emerald-600 tabular-nums">86%</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <TrendingDown className="h-4 w-4 shrink-0 text-rose-600" />
            Daftar Siswa Perlu Follow-up ({atRisk.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {atRisk.map((stu) => {
            const par = parents.find((p) => p.id === stu.parentId);
            const enr = enrollments.find((e) => e.studentId === stu.id);
            return (
              <div
                key={stu.id}
                className="flex flex-col gap-3 rounded-xl border p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex min-w-0 items-start gap-3">
                  <UserAvatar name={stu.fullName} />
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link href={`/students/${stu.id}`} className="font-display text-sm font-bold hover:text-primary hover:underline">
                        {stu.fullName}
                      </Link>
                      <StatusBadge
                        label={stu.churnRisk?.level === "high" ? "Risiko Tinggi" : "Risiko Sedang"}
                        tone={stu.churnRisk?.level === "high" ? "danger" : "warning"}
                      />
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Wali: {par?.fullName} · Hadir 30h: <strong>{stu.churnRisk?.attendance30dPct}%</strong> · Sisa kuota:{" "}
                      <strong>{enr?.remainingSessions ?? 0} sesi</strong>
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {stu.churnRisk?.reasons.map((r) => (
                        <Badge
                          key={r}
                          variant="outline"
                          className="h-auto border-rose-200 bg-rose-50 px-2 py-0.5 text-[11px] font-medium text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300"
                        >
                          <AlertTriangle className="mr-1 h-3 w-3" /> {r}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </div>
                <Button
                  size="sm"
                  className="min-h-[40px] w-full shrink-0 sm:w-auto"
                  onClick={() => toast.success(`Pesan follow-up WA ke ${par?.fullName} dijadwalkan.`)}
                >
                  <MessageCircle className="mr-1.5 h-3.5 w-3.5" /> Follow-up WA
                </Button>
              </div>
            );
          })}
        </CardContent>
      </Card>
    </div>
  );
}
