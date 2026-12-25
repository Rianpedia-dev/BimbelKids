"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { AlertCircle, Award, CheckCircle2, LogOut, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { useDemoStore } from "@/context/demo-store";
import { formatTimeBranch } from "@/lib/formatters";
import { SESSION_STATUS_META } from "@/lib/status-maps";
import type { AttendanceStatus } from "@/types/domain";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { UserAvatar } from "@/components/shared/user-avatar";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

const BEHAVIOR_TAGS = [
  "Aktif Bertanya",
  "Fokus Baik",
  "Ceria",
  "Sangat Mandiri",
  "Butuh Pendampingan Membaca",
  "Kerja Sama Baik",
];

const ATT_BUTTONS: { value: AttendanceStatus; label: string; activeCls: string }[] = [
  {
    value: "present",
    label: "Hadir",
    activeCls: "bg-emerald-600 text-white border-emerald-600 hover:bg-emerald-700",
  },
  {
    value: "late",
    label: "Telat",
    activeCls: "bg-amber-500 text-white border-amber-500 hover:bg-amber-600",
  },
  {
    value: "excused",
    label: "Izin",
    activeCls: "bg-sky-600 text-white border-sky-600 hover:bg-sky-700",
  },
  {
    value: "absent",
    label: "Alpha",
    activeCls: "bg-rose-600 text-white border-rose-600 hover:bg-rose-700",
  },
];

const PICKUP_OPTIONS = ["Mama / Ibu", "Papa / Ayah", "Kakek / Nenek", "Wali / Lainnya"];

function ScoreSelector({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (n: number) => void;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <Label>{label}</Label>
        <span className="font-mono font-semibold text-primary">{value}/4</span>
      </div>
      <div className="grid grid-cols-4 gap-1.5">
        {[1, 2, 3, 4].map((n) => (
          <Button
            key={n}
            type="button"
            variant={value === n ? "default" : "outline"}
            onClick={() => onChange(n)}
            className="min-h-[40px] font-display text-sm font-semibold"
          >
            {n}
          </Button>
        ))}
      </div>
    </div>
  );
}

export default function TutorSessionDetailPage() {
  const params = useParams<{ id: string }>();
  const {
    sessions,
    branches,
    students,
    enrollments,
    attendances,
    evaluations,
    recordAttendance,
    saveSessionTopic,
    saveEvaluation,
    awardBadge,
  } = useDemoStore();

  const ses = sessions.find((s) => s.id === params.id) ?? sessions[0];
  const branch = branches.find((b) => b.id === ses.branchId) ?? branches[0];
  const sesStudents = students.filter((s) => ses.studentIds.includes(s.id));

  const [topic, setTopic] = React.useState(ses.topicSummary);
  React.useEffect(() => {
    setTopic(ses.topicSummary);
  }, [ses.id, ses.topicSummary]);

  const [evalStudentId, setEvalStudentId] = React.useState<string | null>(null);
  const [accuracy, setAccuracy] = React.useState(4);
  const [independence, setIndependence] = React.useState(3);
  const [focus, setFocus] = React.useState(4);
  const [tags, setTags] = React.useState<string[]>(["Fokus Baik"]);
  const [strength, setStrength] = React.useState("");
  const [improve, setImprove] = React.useState("");

  const [checkoutStudentId, setCheckoutStudentId] = React.useState<string | null>(null);
  const [pickedUpBy, setPickedUpBy] = React.useState(PICKUP_OPTIONS[0]);

  const openEvaluation = (studentId: string) => {
    const existing = evaluations.find(
      (e) => e.classSessionId === ses.id && e.studentId === studentId
    );
    if (existing) {
      setAccuracy(existing.accuracyScore);
      setIndependence(existing.independenceScore);
      setFocus(existing.focusScore);
      setTags(existing.behaviorTags);
      setStrength(existing.strengthNote);
      setImprove(existing.improvementNote);
    } else {
      setAccuracy(4);
      setIndependence(3);
      setFocus(4);
      setTags(["Fokus Baik"]);
      setStrength("");
      setImprove("");
    }
    setEvalStudentId(studentId);
  };

  const toggleTag = (t: string) => {
    setTags((prev) => (prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t]));
  };

  const evalStudent = students.find((s) => s.id === evalStudentId);
  const checkoutStudent = students.find((s) => s.id === checkoutStudentId);

  return (
    <div className="space-y-4">
      <PageHeader
        className="mb-0"
        title={ses.classGroupName}
        description={`${ses.dateStr} · ${ses.timeRange} · ${ses.roomName}`}
        badge={<StatusBadge meta={SESSION_STATUS_META[ses.status]} />}
      />

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold">Catatan Ringkas Sesi Hari Ini</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <Textarea
            rows={2}
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="Materi atau aktivitas hari ini..."
          />
          <Button
            size="sm"
            className="min-h-[40px] w-full sm:w-auto"
            onClick={() => {
              saveSessionTopic(ses.id, topic);
              toast.success("Catatan sesi tersimpan & terlihat di portal orang tua.");
            }}
          >
            Simpan Catatan Sesi
          </Button>
        </CardContent>
      </Card>

      <div className="space-y-3">
        <h2 className="font-display text-base font-semibold">
          Absensi 1-Tap Siswa ({sesStudents.length})
        </h2>
        <div className="grid grid-cols-1 items-stretch gap-3 md:grid-cols-2 xl:grid-cols-3">
          {sesStudents.map((stu) => {
            const att = attendances.find(
              (a) => a.classSessionId === ses.id && a.studentId === stu.id
            );
            const hasEval = evaluations.some(
              (e) => e.classSessionId === ses.id && e.studentId === stu.id
            );
            const enr = enrollments.find((e) => e.studentId === stu.id && e.status === "active");
            const low = (enr?.remainingSessions ?? 0) <= 1;
            const canCheckout = att && (att.status === "present" || att.status === "late");

            return (
              <Card key={stu.id} className="py-0">
                <CardContent className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-start gap-2.5">
                      <UserAvatar name={stu.fullName} />
                      <div className="min-w-0">
                        <p className="font-display text-base font-semibold">{stu.nickname}</p>
                        <p className="truncate text-xs text-muted-foreground">
                          {stu.fullName} · {stu.levelName}
                        </p>
                      </div>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1">
                      {low ? (
                        <StatusBadge label={`Sisa ${enr?.remainingSessions} sesi`} tone="danger" />
                      ) : null}
                      {hasEval ? (
                        <Badge
                          variant="secondary"
                          className="bg-emerald-500/15 text-[10px] font-medium text-emerald-800 dark:text-emerald-200"
                        >
                          <CheckCircle2 className="mr-1 h-3 w-3" />
                          Dievaluasi
                        </Badge>
                      ) : null}
                    </div>
                  </div>

                  {stu.allergyNotes ? (
                    <Alert className="border-amber-200 bg-amber-50 px-3 py-2 text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
                      <AlertCircle className="h-3.5 w-3.5 shrink-0 text-amber-700 dark:text-amber-300" />
                      <AlertDescription className="text-xs text-amber-800 dark:text-amber-200">
                        {stu.allergyNotes}
                      </AlertDescription>
                    </Alert>
                  ) : null}

                  {/* Responsif: 2x2 di mobile kecil, 4 kolom di sm+ */}
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {ATT_BUTTONS.map((btn) => {
                      const active = att?.status === btn.value;
                      return (
                        <Button
                          key={btn.value}
                          type="button"
                          variant={active ? "default" : "outline"}
                          onClick={() => {
                            recordAttendance(ses.id, stu.id, btn.value, "tutor_manual");
                            toast.success(`${stu.nickname} ditandai ${btn.label}`);
                          }}
                          className={cn(
                            "min-h-[44px] rounded-xl text-xs font-semibold transition active:scale-95",
                            active && btn.activeCls
                          )}
                        >
                          {btn.label}
                        </Button>
                      );
                    })}
                  </div>

                  {att?.checkInAt ? (
                    <p className="text-[11px] text-muted-foreground tabular-nums">
                      Tiba {formatTimeBranch(att.checkInAt, branch.timezone)}
                      {att.checkOutAt
                        ? ` · Pulang ${formatTimeBranch(att.checkOutAt, branch.timezone)} (${att.pickedUpBy ?? "Wali"})`
                        : ""}
                    </p>
                  ) : null}

                  <Separator />
                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      className="min-h-[38px] flex-1 sm:flex-none"
                      onClick={() => openEvaluation(stu.id)}
                    >
                      <Sparkles className="mr-1.5 h-3.5 w-3.5 text-primary" />
                      {hasEval ? "Edit Rubrik" : "Input Rubrik"}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="min-h-[38px] flex-1 sm:flex-none"
                      onClick={() => {
                        awardBadge({
                          studentId: stu.id,
                          badgeCode: "star_session",
                          title: "Bintang Semangat",
                          description: "Aktif dan ceria di sesi hari ini",
                          color: "amber",
                          awardedReason: `Sesi ${ses.classGroupName}`,
                        });
                        toast.success(`Badge Bintang Semangat diberikan ke ${stu.nickname}!`);
                      }}
                    >
                      <Award className="mr-1.5 h-3.5 w-3.5 text-amber-500" />
                      Beri Badge
                    </Button>
                    {canCheckout ? (
                      <Button
                        size="sm"
                        variant="secondary"
                        className="min-h-[38px] w-full sm:w-auto"
                        onClick={() => {
                          setPickedUpBy(PICKUP_OPTIONS[0]);
                          setCheckoutStudentId(stu.id);
                        }}
                      >
                        <LogOut className="mr-1.5 h-3.5 w-3.5" />
                        Catat Pulang
                      </Button>
                    ) : null}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>

      {/* Sheet Evaluasi Rubrik & Behavior Tag (nyaman di mobile & desktop) */}
      <Sheet open={Boolean(evalStudentId)} onOpenChange={(o) => !o && setEvalStudentId(null)}>
        <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-md">
          <SheetHeader>
            <SheetTitle>Evaluasi {evalStudent?.nickname ?? "Siswa"}</SheetTitle>
            <SheetDescription>
              Terhubung langsung ke rapor mini bulanan orang tua.
            </SheetDescription>
          </SheetHeader>
          <div className="space-y-4 px-4 py-2">
            <ScoreSelector label="Ketepatan" value={accuracy} onChange={setAccuracy} />
            <ScoreSelector label="Kemandirian" value={independence} onChange={setIndependence} />
            <ScoreSelector label="Fokus" value={focus} onChange={setFocus} />

            <Separator />

            <div className="space-y-2">
              <Label className="text-xs">Behavior Tag</Label>
              <div className="flex flex-wrap gap-1.5">
                {BEHAVIOR_TAGS.map((t) => (
                  <Button
                    key={t}
                    type="button"
                    size="xs"
                    variant={tags.includes(t) ? "default" : "outline"}
                    className="h-8 rounded-full px-3"
                    onClick={() => toggleTag(t)}
                  >
                    {t}
                  </Button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="eval-strength" className="text-xs">Kekuatan Anak</Label>
              <Textarea
                id="eval-strength"
                rows={2}
                value={strength}
                onChange={(e) => setStrength(e.target.value)}
                placeholder="cth. Berani membaca tanpa mengeja"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="eval-improve" className="text-xs">Area Latihan di Rumah</Label>
              <Textarea
                id="eval-improve"
                rows={2}
                value={improve}
                onChange={(e) => setImprove(e.target.value)}
                placeholder="cth. Rapikan jarak antar kata"
              />
            </div>
          </div>
          <SheetFooter className="flex-row gap-2">
            <Button variant="outline" className="flex-1" onClick={() => setEvalStudentId(null)}>
              Batal
            </Button>
            <Button
              className="flex-1"
              onClick={() => {
                if (!evalStudentId) return;
                saveEvaluation({
                  classSessionId: ses.id,
                  studentId: evalStudentId,
                  accuracyScore: accuracy,
                  independenceScore: independence,
                  focusScore: focus,
                  behaviorTags: tags,
                  strengthNote: strength || "Mengikuti kelas dengan antusias.",
                  improvementNote: improve || "Lanjutkan latihan singkat di rumah.",
                });
                toast.success("Evaluasi rubrik tersimpan!");
                setEvalStudentId(null);
              }}
            >
              Simpan Evaluasi
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      {/* Dialog Catat Check-out Penjemputan */}
      <Dialog
        open={Boolean(checkoutStudentId)}
        onOpenChange={(o) => !o && setCheckoutStudentId(null)}
      >
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Catat Kepulangan {checkoutStudent?.nickname}</DialogTitle>
            <DialogDescription>
              Pilih penjemput agar bukti pulang tercatat rapi untuk orang tua.
            </DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-2">
            {PICKUP_OPTIONS.map((opt) => (
              <Button
                key={opt}
                type="button"
                variant={pickedUpBy === opt ? "default" : "outline"}
                onClick={() => setPickedUpBy(opt)}
                className="min-h-[44px] rounded-xl text-xs font-medium"
              >
                {opt}
              </Button>
            ))}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCheckoutStudentId(null)}>
              Batal
            </Button>
            <Button
              onClick={() => {
                if (!checkoutStudentId) return;
                recordAttendance(
                  ses.id,
                  checkoutStudentId,
                  "present",
                  "tutor_manual",
                  `Dijemput oleh ${pickedUpBy}`
                );
                toast.success(
                  `Kepulangan ${checkoutStudent?.nickname} (${pickedUpBy}) berhasil dicatat.`
                );
                setCheckoutStudentId(null);
              }}
            >
              Konfirmasi Pulang
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
