"use client";

import * as React from "react";
import { Download, Send } from "lucide-react";
import { toast } from "sonner";
import { useDemoStore } from "@/context/demo-store";
import { REPORT_STATUS_META } from "@/lib/status-maps";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { UserAvatar } from "@/components/shared/user-avatar";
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
import { Textarea } from "@/components/ui/textarea";
import type { MonthlyReport } from "@/types/domain";

export default function ReportsPage() {
  const { activeBranch, reports, students, updateReportStatus } = useDemoStore();
  const branchReports = reports.filter((r) => r.branchId === activeBranch.id);

  const [editing, setEditing] = React.useState<MonthlyReport | null>(null);
  const [narrative, setNarrative] = React.useState("");

  return (
    <div className="space-y-6">
      <PageHeader
        title="Rapor"
      />

      <div className="grid gap-4 md:grid-cols-2">
        {branchReports.map((rpt) => {
          const stu = students.find((s) => s.id === rpt.studentId);
          return (
            <Card key={rpt.id} className="shadow-xs">
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-3">
                    <UserAvatar name={stu?.fullName ?? rpt.studentId} />
                    <div className="min-w-0">
                      <CardTitle className="truncate text-base">{stu?.fullName ?? rpt.studentId}</CardTitle>
                      <CardDescription>{rpt.periodLabel} · {stu?.levelName}</CardDescription>
                    </div>
                  </div>
                  <StatusBadge meta={REPORT_STATUS_META[rpt.status]} />
                </div>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                <div className="grid grid-cols-3 gap-1.5 text-center sm:gap-2">
                  <div className="rounded-lg bg-muted/60 p-2 sm:p-2.5">
                    <p className="text-sm font-bold sm:text-base tabular-nums">{rpt.attendancePresent}/{rpt.attendanceTotal}</p>
                    <p className="text-[11px] text-muted-foreground">Hadir</p>
                  </div>
                  <div className="rounded-lg bg-muted/60 p-2 sm:p-2.5">
                    <p className="text-sm font-bold sm:text-base tabular-nums">{rpt.assignmentsCompleted}/{rpt.assignmentsTotal}</p>
                    <p className="text-[11px] text-muted-foreground">Tugas</p>
                  </div>
                  <div className="rounded-lg bg-muted/60 p-2 sm:p-2.5">
                    <p className="text-sm font-bold sm:text-base tabular-nums">{rpt.avgAccuracy.toFixed(1)}/4</p>
                    <p className="text-[11px] text-muted-foreground">Ketepatan</p>
                  </div>
                </div>
                <p className="rounded-xl border bg-muted/20 p-3 leading-relaxed">“{rpt.tutorNarrative}”</p>
                <div className="flex flex-wrap gap-2 pt-1">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setEditing(rpt);
                      setNarrative(rpt.tutorNarrative);
                    }}
                  >
                    Edit Narasi
                  </Button>
                  {rpt.status === "draft" ? (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        updateReportStatus(rpt.id, "reviewed");
                        toast.success("Rapor ditandai selesai direview.");
                      }}
                    >
                      Tandai Reviewed
                    </Button>
                  ) : null}
                  {rpt.status !== "published" ? (
                    <Button
                      size="sm"
                      onClick={() => {
                        updateReportStatus(rpt.id, "published");
                        toast.success("Rapor diterbitkan! Notif WA & job PDF masuk antrean.");
                      }}
                    >
                      <Send className="mr-1.5 h-3.5 w-3.5" /> Publish ke Ortu
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => toast.success(`Mengunduh PDF ${rpt.periodLabel}.`)}
                    >
                      <Download className="mr-1.5 h-3.5 w-3.5" /> Unduh PDF
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Dialog open={Boolean(editing)} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Narasi Rapor</DialogTitle>
            <DialogDescription>Periode {editing?.periodLabel}</DialogDescription>
          </DialogHeader>
          <Textarea rows={5} value={narrative} onChange={(e) => setNarrative(e.target.value)} />
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditing(null)}>Batal</Button>
            <Button
              onClick={() => {
                if (!editing) return;
                updateReportStatus(editing.id, editing.status, narrative);
                toast.success("Narasi rapor disimpan.");
                setEditing(null);
              }}
            >
              Simpan Narasi
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
