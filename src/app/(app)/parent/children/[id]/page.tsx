"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  AlertCircle,
  Calendar,
  FileText,
  KeyRound,
  QrCode,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { toast } from "sonner";
import { useDemoStore } from "@/context/demo-store";
import { formatDateTimeBranch } from "@/lib/formatters";
import {
  ATTENDANCE_METHOD_LABEL,
  ATTENDANCE_STATUS_META,
  ENROLLMENT_STATUS_META,
} from "@/lib/status-maps";
import { ConfirmReasonDialog } from "@/components/shared/confirm-reason-dialog";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { QrBadgeCard } from "@/components/shared/qr-badge-card";
import { ResponsiveTabsList } from "@/components/shared/responsive-tabs-list";
import { StatusBadge } from "@/components/shared/status-badge";
import { UserAvatar } from "@/components/shared/user-avatar";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

export default function ParentChildProfilePage() {
  const params = useParams<{ id: string }>();
  const {
    students,
    activeParentId,
    setActiveChildId,
    branches,
    enrollments,
    attendances,
    sessions,
    rotateStudentQr,
    resetStudentPin,
  } = useDemoStore();

  const child = students.find((s) => s.id === params.id && s.parentId === activeParentId);

  const [rotateOpen, setRotateOpen] = React.useState(false);
  const [pinOpen, setPinOpen] = React.useState(false);
  const [newPin, setNewPin] = React.useState("");
  const [pinReason, setPinReason] = React.useState("");

  React.useEffect(() => {
    if (child) setActiveChildId(child.id);
  }, [child, setActiveChildId]);

  if (!child) {
    return (
      <div className="space-y-4">
        <EmptyState
          icon={UserRound}
          title="Profil anak tidak ditemukan"
          description="Data anak ini tidak terhubung dengan akun orang tua Anda."
          action={
            <Link href="/parent" className={buttonVariants({ size: "sm" })}>
              Kembali ke Beranda
            </Link>
          }
        />
      </div>
    );
  }

  const branch = branches.find((b) => b.id === child.branchId) ?? branches[0];
  const enr = enrollments.find((e) => e.studentId === child.id);
  const childAttendances = [...attendances]
    .filter((a) => a.studentId === child.id)
    .sort((a, b) => (b.checkInAt ?? "").localeCompare(a.checkInAt ?? ""));
  const quotaPct = enr
    ? Math.min(100, Math.round((enr.remainingSessions / Math.max(1, enr.totalSessions)) * 100))
    : 0;

  return (
    <div className="space-y-4">
      <PageHeader
        title={child.fullName}
        description={`${child.studentCode} · ${child.levelName}`}
        badge={enr ? <StatusBadge meta={ENROLLMENT_STATUS_META[enr.status]} /> : null}
      />

      {child.allergyNotes ? (
        <Alert className="border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900 dark:bg-amber-950/50 dark:text-amber-200">
          <AlertCircle className="h-4 w-4 text-amber-700 dark:text-amber-300" />
          <AlertTitle>Catatan Khusus / Alergi</AlertTitle>
          <AlertDescription className="text-amber-800 dark:text-amber-200/90">
            {child.allergyNotes}
          </AlertDescription>
        </Alert>
      ) : null}

      <Tabs defaultValue="summary" className="space-y-4">
        <ResponsiveTabsList>
          <TabsTrigger value="summary">Profil & Kehadiran</TabsTrigger>
          <TabsTrigger value="qr">Kartu QR</TabsTrigger>
          <TabsTrigger value="pin">PIN Kiosk</TabsTrigger>
        </ResponsiveTabsList>

        <TabsContent value="summary" className="space-y-5">
          <div className="grid grid-cols-1 items-stretch gap-5 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2.5 text-[15px]">
                  <UserAvatar name={child.fullName} />
                  <span className="min-w-0 truncate">Biodata Ananda</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
                <div>
                  <p className="text-xs text-muted-foreground">Nama Panggilan</p>
                  <p className="font-medium">{child.nickname}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Usia / Lahir</p>
                  <p className="font-medium tabular-nums">
                    {child.ageYears} thn ({child.birthDate})
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Sekolah & Jenjang</p>
                  <p className="font-medium">
                    {child.schoolName} ({child.schoolGrade})
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Cabang Belajar</p>
                  <p className="font-medium">{branch.name}</p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex flex-wrap items-center justify-between gap-2 text-base">
                  <span>Paket & Sisa Kuota</span>
                  {enr ? (
                    <Badge
                      variant={enr.remainingSessions <= 2 ? "destructive" : "secondary"}
                      className="tabular-nums"
                    >
                      Sisa {enr.remainingSessions} / {enr.totalSessions}
                    </Badge>
                  ) : null}
                </CardTitle>
                <CardDescription>{enr?.packageName ?? "Belum ada paket aktif"}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                {enr ? (
                  <>
                    <Progress value={quotaPct} className="h-2.5" />
                    <Separator />
                    <div className="grid grid-cols-2 gap-3 text-xs">
                      <div>
                        <p className="text-muted-foreground">Masa Berlaku</p>
                        <p className="font-medium tabular-nums">{enr.validUntil}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Jatah Izin Terpakai</p>
                        <p className="font-medium tabular-nums">
                          {enr.usedExcusedReschedules} / {enr.maxExcusedReschedules}×
                        </p>
                      </div>
                    </div>
                  </>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    Hubungi admin cabang untuk aktivasi paket belajar.
                  </p>
                )}
              </CardContent>
            </Card>
          </div>

          <Card className="overflow-hidden pb-0">
            <CardHeader>
              <CardTitle className="text-[15px]">Riwayat Kehadiran Terbaru</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {childAttendances.length === 0 ? (
                <div className="p-5">
                  <EmptyState
                    icon={Calendar}
                    title="Belum ada riwayat kehadiran"
                    description="Catatan check-in & check-out akan otomatis muncul setelah sesi pertama."
                  />
                </div>
              ) : (
                <>
                  {/* Mobile cards */}
                  <div className="space-y-2.5 p-4 md:hidden">
                    {childAttendances.map((att) => {
                      const ses = sessions.find((s) => s.id === att.classSessionId);
                      return (
                        <div key={att.id} className="rounded-xl border border-border p-3 text-xs">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="font-semibold">{ses?.classGroupName ?? "Sesi Kelas"}</p>
                              <p className="text-muted-foreground tabular-nums">
                                {att.checkInAt ? formatDateTimeBranch(att.checkInAt, branch.timezone) : "-"}
                              </p>
                            </div>
                            <StatusBadge meta={ATTENDANCE_STATUS_META[att.status]} />
                          </div>
                          <Separator className="my-2" />
                          <div className="flex flex-wrap justify-between gap-2 text-muted-foreground">
                            <span>Metode: {ATTENDANCE_METHOD_LABEL[att.method]}</span>
                            <span>Penjemput: {att.pickedUpBy ?? "-"}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  {/* Tablet & Desktop Table */}
                  <div className="hidden md:block">
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-muted/50">
                          <TableHead className="px-4">Waktu Check-in</TableHead>
                          <TableHead className="px-4">Sesi Kelas</TableHead>
                          <TableHead className="px-4">Metode</TableHead>
                          <TableHead className="px-4">Penjemput</TableHead>
                          <TableHead className="px-4">Status</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {childAttendances.map((att) => {
                          const ses = sessions.find((s) => s.id === att.classSessionId);
                          return (
                            <TableRow key={att.id}>
                              <TableCell className="px-4 text-xs tabular-nums text-muted-foreground">
                                {att.checkInAt ? formatDateTimeBranch(att.checkInAt, branch.timezone) : "-"}
                              </TableCell>
                              <TableCell className="px-4 text-xs font-medium">
                                {ses?.classGroupName ?? "Sesi Kelas"}
                              </TableCell>
                              <TableCell className="px-4 text-xs text-muted-foreground">
                                {ATTENDANCE_METHOD_LABEL[att.method]}
                              </TableCell>
                              <TableCell className="px-4 text-xs text-muted-foreground">
                                {att.pickedUpBy ?? "-"}
                              </TableCell>
                              <TableCell className="px-4">
                                <StatusBadge meta={ATTENDANCE_STATUS_META[att.status]} />
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="qr">
          <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
            <Card className="lg:col-span-5">
              <CardHeader>
                <CardTitle className="text-[15px]">Kartu QR {child.nickname}</CardTitle>
              </CardHeader>
              <CardContent>
                <QrBadgeCard student={child} branch={branch} onRotate={() => setRotateOpen(true)} />
              </CardContent>
            </Card>
            <Card className="lg:col-span-7">
              <CardHeader>
                <CardTitle className="text-[15px]">Panduan Penggunaan</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm text-muted-foreground">
                <p>1. Cetak kartu QR atau simpan tangkapan layar di ponsel wali.</p>
                <p>2. Arahkan QR ke tablet kiosk cabang saat anak tiba dan pulang.</p>
                <p>3. Jika kartu hilang, segera tekan <strong className="text-foreground">Rotate QR</strong> agar kartu lama tidak berlaku.</p>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="pin">
          <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-[15px]">PIN Kiosk 6 Digit</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <Alert>
                  <KeyRound className="h-4 w-4" />
                  <AlertTitle>
                    {child.hasPin ? "PIN aktif" : "PIN belum diatur"}
                  </AlertTitle>
                  <AlertDescription>
                    PIN demo kiosk:{" "}
                    <code className="rounded bg-muted px-1.5 py-0.5 font-mono font-semibold text-foreground">
                      {child.kioskDemoPin}
                    </code>
                  </AlertDescription>
                </Alert>
                <Button
                  className="min-h-[44px] w-full sm:w-auto"
                  onClick={() => {
                    setNewPin("");
                    setPinReason("");
                    setPinOpen(true);
                  }}
                >
                  <KeyRound className="mr-1.5 h-4 w-4" />
                  Atur / Ganti PIN
                </Button>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="text-[15px]">Kapan PIN Digunakan?</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2.5 text-sm text-muted-foreground">
                <p>Gunakan PIN 6 digit sebagai alternatif bila kartu QR tertinggal.</p>
                <p>Hindari angka berurutan atau tanggal lahir agar akun anak tetap aman.</p>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>

      <ConfirmReasonDialog
        open={rotateOpen}
        onOpenChange={setRotateOpen}
        title="Rotate QR Code Anak"
        description="QR versi lama akan langsung tidak berlaku di tablet kiosk cabang. Cetak ulang kartu versi baru setelah ini."
        confirmLabel="Rotate Sekarang"
        onConfirm={(reason) => {
          rotateStudentQr(child.id, reason);
          toast.success("Kartu QR baru berhasil dibuat & dicatat di audit log.");
        }}
      />

      <Dialog open={pinOpen} onOpenChange={setPinOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Atur / Ganti PIN Kiosk</DialogTitle>
            <DialogDescription>
              Masukkan 6 digit angka baru untuk check-in {child.nickname} di tablet cabang.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="parent-new-pin">PIN Baru (6 digit)</Label>
              <div className="flex justify-center py-1">
                <InputOTP
                  id="parent-new-pin"
                  maxLength={6}
                  value={newPin}
                  onChange={(v) => setNewPin(v.replace(/\D/g, ""))}
                >
                  <InputOTPGroup>
                    <InputOTPSlot index={0} />
                    <InputOTPSlot index={1} />
                    <InputOTPSlot index={2} />
                    <InputOTPSlot index={3} />
                    <InputOTPSlot index={4} />
                    <InputOTPSlot index={5} />
                  </InputOTPGroup>
                </InputOTP>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="parent-pin-reason">Alasan Perubahan (Audit)</Label>
              <Textarea
                id="parent-pin-reason"
                rows={2}
                placeholder="cth. Lupa PIN lama atau ingin mengganti rutin"
                value={pinReason}
                onChange={(e) => setPinReason(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPinOpen(false)}>
              Batal
            </Button>
            <Button
              onClick={() => {
                if (newPin.length !== 6) {
                  toast.error("PIN wajib terdiri dari tepat 6 digit angka.");
                  return;
                }
                if (pinReason.trim().length < 5) {
                  toast.error("Alasan perubahan minimal 5 karakter.");
                  return;
                }
                resetStudentPin(child.id, newPin, pinReason.trim());
                toast.success("PIN Kiosk berhasil diperbarui!");
                setPinOpen(false);
              }}
            >
              Simpan PIN
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
