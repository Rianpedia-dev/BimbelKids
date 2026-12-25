"use client";

import * as React from "react";
import Link from "next/link";
import { AlertCircle, Calendar, Clock } from "lucide-react";
import { toast } from "sonner";
import { useDemoStore } from "@/context/demo-store";
import { RESCHEDULE_STATUS_META } from "@/lib/status-maps";
import { AppSelect } from "@/components/shared/app-select";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";

export default function ParentReschedulePage() {
  const { students, activeParentId, activeChildId, branches, enrollments, sessions, reschedules, submitReschedule } =
    useDemoStore();
  const child =
    students.find((s) => s.id === activeChildId && s.parentId === activeParentId) ??
    students.find((s) => s.parentId === activeParentId) ??
    students[0];
  const branch = branches.find((b) => b.id === child.branchId) ?? branches[0];
  const enr = enrollments.find((e) => e.studentId === child.id);
  const childSessions = sessions.filter(
    (s) => s.studentIds.includes(child.id) && s.status !== "completed" && s.status !== "cancelled"
  );
  const myRequests = reschedules.filter((r) => r.studentId === child.id);

  const [sessionId, setSessionId] = React.useState(childSessions[0]?.id ?? "");
  const [reason, setReason] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);

  // Sinkronkan sessionId otomatis saat orang tua mengganti anak aktif
  React.useEffect(() => {
    setSessionId(childSessions[0]?.id ?? "");
    setError(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [child.id]);

  const remainingQuota = Math.max(
    0,
    (enr?.maxExcusedReschedules ?? 2) - (enr?.usedExcusedReschedules ?? 0)
  );
  const selectedSession = childSessions.find((s) => s.id === sessionId);
  const hoursUntilSession = selectedSession
    ? (new Date(selectedSession.startsAt).getTime() - Date.now()) / (1000 * 60 * 60)
    : null;
  const isPastCutoff =
    hoursUntilSession !== null && hoursUntilSession > -24 * 365 && hoursUntilSession < branch.rescheduleCutoffHours;

  const options = childSessions.map((s) => ({
    value: s.id,
    label: `${s.dateStr} · ${s.timeRange} — ${s.classGroupName}`,
  }));

  const disableSubmit = remainingQuota <= 0 || childSessions.length === 0 || !sessionId;

  return (
    <div className="space-y-4">
      <PageHeader
        className="mb-0"
        title="Izin & Reschedule"
        description={`Ajukan minimal H-${branch.rescheduleCutoffHours} jam sebelum kelas (${child.nickname}).`}
      />

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Form Pengajuan Izin</CardTitle>
            <CardDescription>
              Kuota izin bulan ini terpakai {enr?.usedExcusedReschedules ?? 0}/{enr?.maxExcusedReschedules ?? 2}×.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {remainingQuota <= 0 ? (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>Jatah izin bulan ini habis</AlertTitle>
                <AlertDescription className="text-xs">
                  Hubungi admin cabang {branch.name} jika ada kondisi darurat.
                </AlertDescription>
              </Alert>
            ) : null}

            {isPastCutoff ? (
              <Alert className="border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900 dark:bg-amber-950/50 dark:text-amber-200">
                <Clock className="h-4 w-4 text-amber-700 dark:text-amber-300" />
                <AlertDescription className="text-xs text-amber-900 dark:text-amber-200">
                  Sesi yang dipilih sudah melewati batas cutoff H-{branch.rescheduleCutoffHours} jam. Admin akan meninjau secara khusus.
                </AlertDescription>
              </Alert>
            ) : null}

            {childSessions.length === 0 ? (
              <EmptyState
                icon={Calendar}
                title="Tidak ada sesi mendatang"
                description={`Saat ini belum ada jadwal aktif yang bisa diajukan izin untuk ${child.nickname}.`}
              />
            ) : (
              <form
                className="space-y-3"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (reason.trim().length < 5) {
                    setError("Tuliskan alasan izin minimal 5 karakter.");
                    return;
                  }
                  setError(null);
                  submitReschedule(child.id, sessionId, reason.trim());
                  setReason("");
                  toast.success("Pengajuan reschedule dikirim ke admin cabang.");
                }}
              >
                <div className="space-y-1.5">
                  <Label htmlFor="reschedule-session">Pilih Sesi Kelas</Label>
                  <AppSelect
                    id="reschedule-session"
                    value={sessionId}
                    onValueChange={setSessionId}
                    options={options}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="reschedule-reason">Alasan Izin</Label>
                  <Textarea
                    id="reschedule-reason"
                    rows={3}
                    value={reason}
                    aria-invalid={Boolean(error)}
                    onChange={(e) => {
                      setReason(e.target.value);
                      if (error) setError(null);
                    }}
                    placeholder="cth. Ada acara keluarga / kontrol dokter"
                  />
                  {error ? <p className="text-xs text-destructive">{error}</p> : null}
                </div>
                <Button type="submit" disabled={disableSubmit} className="min-h-[44px] w-full">
                  <Calendar className="mr-1.5 h-4 w-4" />
                  Ajukan Reschedule
                </Button>
              </form>
            )}
          </CardContent>
        </Card>

        <div className="space-y-3 lg:col-span-7">
          <h2 className="font-display text-base font-semibold">
            Riwayat Pengajuan ({myRequests.length})
          </h2>
          {myRequests.length === 0 ? (
            <EmptyState
              icon={Calendar}
              title="Belum ada pengajuan izin"
              description={`Pengajuan izin atau kelas pengganti untuk ${child.nickname} akan tampil di sini.`}
            />
          ) : (
            <div className="space-y-3">
              {myRequests.map((req) => (
                <Card key={req.id} className="py-0">
                  <CardContent className="space-y-2 p-4 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-semibold">{req.sourceSessionLabel}</span>
                      <StatusBadge meta={RESCHEDULE_STATUS_META[req.status]} />
                    </div>
                    <p className="text-muted-foreground">Alasan: {req.reason}</p>
                    {req.makeupSessionLabel || req.reviewNotes ? <Separator /> : null}
                    {req.makeupSessionLabel ? (
                      <p className="font-medium text-emerald-700 dark:text-emerald-300">
                        Sesi pengganti: {req.makeupSessionLabel}
                      </p>
                    ) : null}
                    {req.reviewNotes ? (
                      <p className="text-muted-foreground">Catatan admin: {req.reviewNotes}</p>
                    ) : null}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
