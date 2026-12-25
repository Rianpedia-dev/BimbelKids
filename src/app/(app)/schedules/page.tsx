"use client";

import * as React from "react";
import { CalendarDays, Check, Plus, RefreshCw, ShieldCheck, Users, X } from "lucide-react";
import { toast } from "sonner";
import { useDemoStore } from "@/context/demo-store";
import { RESCHEDULE_STATUS_META, SESSION_STATUS_META } from "@/lib/status-maps";
import { AppSelect } from "@/components/shared/app-select";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { ConfirmReasonDialog } from "@/components/shared/confirm-reason-dialog";
import { ResponsiveTabsList } from "@/components/shared/responsive-tabs-list";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsTrigger } from "@/components/ui/tabs";
import type { ClassSession } from "@/types/domain";

export default function SchedulesPage() {
  const {
    activeBranch,
    sessions,
    groups,
    holidays,
    staff,
    students,
    reschedules,
    assignSubstituteTutor,
    cancelSession,
    reviewReschedule,
  } = useDemoStore();

  const branchSessions = sessions.filter((s) => s.branchId === activeBranch.id);
  const branchGroups = groups.filter((g) => g.branchId === activeBranch.id);
  const branchReschedules = reschedules.filter((r) => r.branchId === activeBranch.id);
  const tutors = staff.filter((s) => s.role === "tutor");

  const [subTarget, setSubTarget] = React.useState<ClassSession | null>(null);
  const [subTutorId, setSubTutorId] = React.useState(tutors[1]?.id ?? tutors[0]?.id ?? "");
  const [subReason, setSubReason] = React.useState("");
  const [cancelTarget, setCancelTarget] = React.useState<ClassSession | null>(null);
  const [genOpen, setGenOpen] = React.useState(false);

  const pendingCount = branchReschedules.filter((r) => r.status === "pending_approval").length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Jadwal"
        description={activeBranch.name}
        actions={
          <Button size="sm" onClick={() => setGenOpen(true)} className="w-full sm:w-auto">
            <Plus className="mr-1.5 h-3.5 w-3.5" />
            Generate Jadwal Rutin
          </Button>
        }
      />

      <Tabs defaultValue="sessions" className="space-y-4">
        <ResponsiveTabsList>
          <TabsTrigger value="sessions">Sesi ({branchSessions.length})</TabsTrigger>
          <TabsTrigger value="groups">Rombel ({branchGroups.length})</TabsTrigger>
          <TabsTrigger value="reschedules">Izin ({pendingCount})</TabsTrigger>
        </ResponsiveTabsList>

        <TabsContent value="sessions" className="grid grid-cols-1 gap-3 xl:grid-cols-2">
          {branchSessions.map((ses) => (
            <Card key={ses.id} className="py-0 shadow-xs">
              <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display text-sm font-bold">{ses.classGroupName}</span>
                    <StatusBadge meta={SESSION_STATUS_META[ses.status]} />
                    {ses.originalTutorName ? (
                      <StatusBadge label={`Pengganti (${ses.originalTutorName} → ${ses.tutorName})`} tone="warning" />
                    ) : null}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    <CalendarDays className="mr-1 inline h-3.5 w-3.5" />
                    {ses.dateStr} · {ses.timeRange} · {ses.roomName} · Tentor: <strong>{ses.tutorName}</strong> ·{" "}
                    {ses.studentIds.length} siswa
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-300">Topik: {ses.topicSummary}</p>
                </div>
                {ses.status !== "cancelled" && ses.status !== "completed" ? (
                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setSubTarget(ses);
                        setSubReason("");
                      }}
                    >
                      <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
                      Ganti Tentor
                    </Button>
                    <Button size="sm" variant="destructive" onClick={() => setCancelTarget(ses)}>
                      Batalkan
                    </Button>
                  </div>
                ) : null}
              </CardContent>
            </Card>
          ))}
        </TabsContent>

        <TabsContent value="groups" className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {branchGroups.map((grp) => (
            <Card key={grp.id} className="shadow-xs">
              <CardHeader className="pb-2">
                <CardTitle className="text-base">{grp.name}</CardTitle>
                <CardDescription>{grp.levelName}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2.5 text-xs">
                <p className="font-medium text-foreground">{grp.scheduleSummary}</p>
                <p className="text-muted-foreground">Ruang: {grp.roomName}</p>
                <p className="text-muted-foreground">
                  Tentor Utama: <strong>{grp.primaryTutorName}</strong>
                  {grp.backupTutorName ? ` · Cadangan: ${grp.backupTutorName}` : ""}
                </p>
                <Separator />
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1 font-semibold">
                    <Users className="h-3.5 w-3.5 text-primary" />
                    Okupansi {grp.studentIds.length}/{grp.maxStudents} kursi
                  </span>
                  <StatusBadge
                    label={grp.studentIds.length >= grp.maxStudents ? "Penuh" : "Tersedia"}
                    tone={grp.studentIds.length >= grp.maxStudents ? "danger" : "success"}
                  />
                </div>
              </CardContent>
            </Card>
          ))}
        </TabsContent>

        <TabsContent value="reschedules" className="space-y-3">
          {branchReschedules.map((req) => {
            const stu = students.find((s) => s.id === req.studentId);
            return (
              <Card key={req.id} className="py-0 shadow-xs">
                <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold">{stu?.fullName ?? req.studentId}</span>
                      <StatusBadge meta={RESCHEDULE_STATUS_META[req.status]} />
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Sesi asal: <strong>{req.sourceSessionLabel}</strong> · Pemohon: {req.requestedByName}
                    </p>
                    <p className="text-xs">Alasan: {req.reason}</p>
                    {req.makeupSessionLabel ? (
                      <p className="text-xs font-medium text-emerald-700 dark:text-emerald-300">
                        Jadwal pengganti: {req.makeupSessionLabel}
                      </p>
                    ) : null}
                  </div>
                  {req.status === "pending_approval" ? (
                    <div className="flex flex-wrap gap-2">
                      <Button
                        size="sm"
                        onClick={() => {
                          reviewReschedule(
                            req.id,
                            "approved",
                            "Disetujui admin cabang",
                            "Kam, 31 Des · 10.00 WIB (Ruang Bintang)"
                          );
                          toast.success("Reschedule disetujui & kelas pengganti dijadwalkan.");
                        }}
                      >
                        <Check className="mr-1 h-3.5 w-3.5" /> Setujui
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          reviewReschedule(req.id, "rejected", "Ruang pengganti belum tersedia minggu ini");
                          toast.info("Pengajuan reschedule ditolak.");
                        }}
                      >
                        <X className="mr-1 h-3.5 w-3.5" /> Tolak
                      </Button>
                    </div>
                  ) : null}
                </CardContent>
              </Card>
            );
          })}
        </TabsContent>
      </Tabs>

      <Dialog open={Boolean(subTarget)} onOpenChange={(o) => !o && setSubTarget(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Tugaskan Tentor Pengganti</DialogTitle>
            <DialogDescription>
              Hanya berlaku untuk sesi <strong>{subTarget?.classGroupName}</strong> ({subTarget?.dateStr}).
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label>Pilih Tentor Pengganti</Label>
              <AppSelect
                value={subTutorId}
                onValueChange={setSubTutorId}
                options={tutors.map((t) => ({
                  value: t.id,
                  label: `${t.nickname} — ${t.specialty ?? "Umum"}`,
                }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Alasan Audit</Label>
              <Input
                placeholder="cth. Tentor utama izin sakit"
                value={subReason}
                onChange={(e) => setSubReason(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setSubTarget(null)}>Batal</Button>
            <Button
              onClick={() => {
                if (!subTarget || subReason.trim().length < 5) {
                  toast.error("Alasan audit minimal 5 karakter.");
                  return;
                }
                assignSubstituteTutor(subTarget.id, subTutorId, subReason);
                toast.success("Tentor pengganti berhasil ditugaskan & tercatat di audit log.");
                setSubTarget(null);
              }}
            >
              Simpan Pengganti
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={genOpen} onOpenChange={setGenOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Generator Jadwal Rutin</DialogTitle>
            <DialogDescription>
              Preview jadwal 4 minggu yang otomatis melewati daftar <strong>hari libur</strong> cabang.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <Alert>
              <CalendarDays className="h-4 w-4" />
              <AlertTitle>Hari Libur Terdeteksi (Otomatis Dilewati)</AlertTitle>
              <AlertDescription>
                <ul className="mt-1 list-inside list-disc text-xs">
                  {holidays.map((h) => (
                    <li key={h.id}>{h.date} — {h.name}</li>
                  ))}
                </ul>
              </AlertDescription>
            </Alert>
            <Alert className="border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              <AlertTitle>Anti-Bentrok DB Aktif (EXCLUDE USING gist)</AlertTitle>
              <AlertDescription className="text-xs text-emerald-800 dark:text-emerald-200/90">
                Tidak ada tumpang tindih ruangan atau tentor pada slot yang dipilih.
              </AlertDescription>
            </Alert>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setGenOpen(false)}>Tutup</Button>
            <Button
              onClick={() => {
                toast.success("Preview jadwal berhasil divalidasi (dummy mode).");
                setGenOpen(false);
              }}
            >
              Generate (Simulasi)
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmReasonDialog
        open={Boolean(cancelTarget)}
        onOpenChange={(o) => !o && setCancelTarget(null)}
        title="Batalkan Sesi Kelas"
        description={`Batalkan sesi ${cancelTarget?.classGroupName} tanggal ${cancelTarget?.dateStr}?`}
        confirmLabel="Ya, Batalkan Sesi"
        destructive
        onConfirm={(reason) => {
          if (cancelTarget) {
            cancelSession(cancelTarget.id, reason);
            toast.success("Sesi dibatalkan & dicatat di audit log.");
          }
        }}
      />
    </div>
  );
}
