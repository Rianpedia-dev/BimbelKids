"use client";

import * as React from "react";
import Link from "next/link";
import { Download, Eye, FileText } from "lucide-react";
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from "recharts";
import { toast } from "sonner";
import { useDemoStore } from "@/context/demo-store";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import type { MonthlyReport } from "@/types/domain";

export default function ParentReportsPage() {
  const { students, activeParentId, activeChildId, reports } = useDemoStore();
  const child =
    students.find((s) => s.id === activeChildId && s.parentId === activeParentId) ??
    students.find((s) => s.parentId === activeParentId) ??
    students[0];
  const published = reports.filter((r) => r.studentId === child.id && r.status === "published");
  const [preview, setPreview] = React.useState<MonthlyReport | null>(null);

  return (
    <div className="space-y-4">
      <PageHeader className="mb-0" title="Rapor" />

      {published.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="Belum ada rapor terbit"
          description={`Rapor bulanan ${child.nickname} akan tampil di sini setelah ditinjau tentor dan diterbitkan admin.`}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {published.map((rpt) => {
            const chartData = [
              { metric: "Ketepatan", nilai: rpt.avgAccuracy },
              { metric: "Mandiri", nilai: rpt.avgIndependence },
              { metric: "Fokus", nilai: rpt.avgFocus },
            ];
            return (
              <Card key={rpt.id}>
                <CardHeader>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <CardTitle className="flex items-center gap-2 text-base">
                        <FileText className="h-4 w-4 shrink-0 text-primary" />
                        <span>Rapor {rpt.periodLabel}</span>
                      </CardTitle>
                      <CardDescription>{child.levelName}</CardDescription>
                    </div>
                    <StatusBadge label="Terbit" tone="success" />
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="rounded-xl bg-muted/60 p-2.5 sm:p-3">
                      <p className="font-display text-base font-semibold tabular-nums sm:text-lg">
                        {rpt.attendancePresent}/{rpt.attendanceTotal}
                      </p>
                      <p className="text-[11px] text-muted-foreground">Kehadiran</p>
                    </div>
                    <div className="rounded-xl bg-muted/60 p-2.5 sm:p-3">
                      <p className="font-display text-base font-semibold tabular-nums sm:text-lg">
                        {rpt.assignmentsCompleted}/{rpt.assignmentsTotal}
                      </p>
                      <p className="text-[11px] text-muted-foreground">Tugas</p>
                    </div>
                    <div className="rounded-xl bg-muted/60 p-2.5 sm:p-3">
                      <p className="font-display text-base font-semibold tabular-nums sm:text-lg">
                        {rpt.avgFocus.toFixed(1)}/4
                      </p>
                      <p className="text-[11px] text-muted-foreground">Fokus</p>
                    </div>
                  </div>

                  {/* Grafik Kompetensi */}
                  <div className="h-44 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={chartData} layout="vertical" margin={{ left: 8, right: 16 }}>
                        <XAxis type="number" domain={[0, 4]} hide />
                        <YAxis
                          type="category"
                          dataKey="metric"
                          width={76}
                          tick={{ fontSize: 12, fill: "var(--muted-foreground)" }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <RechartsTooltip
                          formatter={(value) => [`${Number(value).toFixed(1)} / 4.0`, "Skor"]}
                        />
                        <Bar dataKey="nilai" fill="var(--accent-primary)" radius={[0, 6, 6, 0]} barSize={18} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>

                  <p className="rounded-xl border-l-4 border-primary bg-muted/50 p-3.5 text-sm leading-relaxed text-foreground">
                    “{rpt.tutorNarrative}”
                  </p>

                  <div className="flex flex-col gap-2 sm:flex-row">
                    <Button
                      variant="outline"
                      className="min-h-[44px] flex-1"
                      onClick={() => setPreview(rpt)}
                    >
                      <Eye className="mr-1.5 h-4 w-4" />
                      Pratinjau
                    </Button>
                    <Button
                      className="min-h-[44px] flex-1"
                      onClick={() =>
                        toast.success(
                          `Mengunduh PDF Rapor ${rpt.periodLabel} (/api/reports/${rpt.id}/pdf)`
                        )
                      }
                    >
                      <Download className="mr-1.5 h-4 w-4" />
                      Unduh PDF
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <Dialog open={Boolean(preview)} onOpenChange={(o) => !o && setPreview(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Rapor {preview?.periodLabel}</DialogTitle>
            <DialogDescription>
              {child.fullName} · {child.levelName}
            </DialogDescription>
          </DialogHeader>
          {preview ? (
            <div className="space-y-4 text-sm">
              <div className="grid grid-cols-3 gap-2 text-center text-xs">
                <div className="rounded-xl border p-2.5">
                  <p className="text-muted-foreground">Ketepatan</p>
                  <p className="mt-0.5 font-display text-base font-semibold tabular-nums">
                    {preview.avgAccuracy.toFixed(1)}/4
                  </p>
                </div>
                <div className="rounded-xl border p-2.5">
                  <p className="text-muted-foreground">Kemandirian</p>
                  <p className="mt-0.5 font-display text-base font-semibold tabular-nums">
                    {preview.avgIndependence.toFixed(1)}/4
                  </p>
                </div>
                <div className="rounded-xl border p-2.5">
                  <p className="text-muted-foreground">Fokus</p>
                  <p className="mt-0.5 font-display text-base font-semibold tabular-nums">
                    {preview.avgFocus.toFixed(1)}/4
                  </p>
                </div>
              </div>
              <Separator />
              <p className="leading-relaxed">{preview.tutorNarrative}</p>
            </div>
          ) : null}
          <DialogFooter>
            <Button variant="outline" onClick={() => setPreview(null)}>
              Tutup
            </Button>
            {preview ? (
              <Button
                onClick={() =>
                  toast.success(
                    `Mengunduh PDF Rapor ${preview.periodLabel} (/api/reports/${preview.id}/pdf)`
                  )
                }
              >
                <Download className="mr-1.5 h-4 w-4" />
                Unduh PDF
              </Button>
            ) : null}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
