"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { AlertCircle, KeyRound, Plus, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { useDemoStore } from "@/context/demo-store";
import { formatDateTimeBranch } from "@/lib/formatters";
import {
  ATTENDANCE_METHOD_LABEL,
  ATTENDANCE_STATUS_META,
  ENROLLMENT_STATUS_META,
  INVOICE_STATUS_META,
  LEDGER_TYPE_LABEL,
} from "@/lib/status-maps";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { CurrencyText } from "@/components/shared/currency-text";
import { QrBadgeCard } from "@/components/shared/qr-badge-card";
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
import { Switch } from "@/components/ui/switch";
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

export default function StudentDetailPage() {
  const params = useParams<{ id: string }>();
  const {
    students,
    branches,
    parents,
    enrollments,
    ledger,
    attendances,
    invoices,
    rotateStudentQr,
    resetStudentPin,
    updateConsent,
    adjustQuota,
  } = useDemoStore();

  const student = students.find((s) => s.id === params.id) ?? students[0];
  const branch = branches.find((b) => b.id === student.branchId) ?? branches[0];
  const parent = parents.find((p) => p.id === student.parentId);
  const enr = enrollments.find((e) => e.studentId === student.id);
  const studentLedger = ledger.filter((l) => l.studentId === student.id);
  const studentAtt = attendances.filter((a) => a.studentId === student.id);
  const studentInv = invoices.filter((i) => i.studentId === student.id);

  const [rotateOpen, setRotateOpen] = React.useState(false);
  const [pinOpen, setPinOpen] = React.useState(false);
  const [newPin, setNewPin] = React.useState("");
  const [pinReason, setPinReason] = React.useState("");

  const [adjustOpen, setAdjustOpen] = React.useState(false);
  const [delta, setDelta] = React.useState("1");
  const [adjReason, setAdjReason] = React.useState("");

  const consentLabels = {
    data_processing: { title: "Pemrosesan Data Pendidikan Anak (Wajib)", desc: "Pengelolaan jadwal, nilai, absensi, dan rapor belajar." },
    whatsapp_notification: { title: "Notifikasi WhatsApp Kehadiran & Tagihan", desc: "Kirim bukti check-in/out & pengingat jatuh tempo." },
    photo_publication: { title: "Publikasi Foto Kegiatan (Opsional)", desc: "Dokumentasi kelas untuk media sosial/katalog bimbel." },
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title={student.fullName}
        description={`${student.studentCode} · ${student.schoolName} (${student.schoolGrade}) · ${student.levelName}`}
        badge={enr ? <StatusBadge meta={ENROLLMENT_STATUS_META[enr.status]} /> : null}
      />

      {student.allergyNotes ? (
        <Alert className="border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900 dark:bg-amber-950/50 dark:text-amber-200">
          <AlertCircle className="h-4 w-4 text-amber-700 dark:text-amber-300" />
          <AlertTitle>Catatan Khusus / Alergi</AlertTitle>
          <AlertDescription className="text-amber-800 dark:text-amber-200/90">
            {student.allergyNotes}
          </AlertDescription>
        </Alert>
      ) : null}

      <Tabs defaultValue="summary" className="space-y-4">
        <ResponsiveTabsList>
          <TabsTrigger value="summary">Ringkasan</TabsTrigger>
          <TabsTrigger value="qr">QR & PIN</TabsTrigger>
          <TabsTrigger value="ledger">Kuota ({studentLedger.length})</TabsTrigger>
          <TabsTrigger value="history">Riwayat</TabsTrigger>
        </ResponsiveTabsList>

        <TabsContent value="summary" className="grid gap-5 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Biodata & Orang Tua / Wali</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div><p className="text-xs text-muted-foreground">Nama Panggilan</p><p className="font-medium">{student.nickname}</p></div>
                <div><p className="text-xs text-muted-foreground">Usia / Lahir</p><p className="font-medium">{student.ageYears} thn ({student.birthDate})</p></div>
                <div><p className="text-xs text-muted-foreground">Cabang</p><p className="font-medium">{branch.name}</p></div>
                <div><p className="text-xs text-muted-foreground">Level Saat Ini</p><p className="font-medium">{student.levelName}</p></div>
              </div>
              <Separator />
              <div className="space-y-1">
                <p className="text-xs font-semibold uppercase text-muted-foreground">Wali Utama ({student.parentRelationship})</p>
                <p className="font-semibold">{parent?.fullName}</p>
                <p className="text-xs text-muted-foreground">{parent?.phoneWa} · {parent?.email}</p>
                <p className="text-xs text-muted-foreground">{parent?.address}</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-[15px]">
                Persetujuan Privasi
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {student.consents.map((consent, idx) => (
                <div key={consent.type}>
                  {idx > 0 ? <Separator className="mb-4" /> : null}
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-sm font-medium">{consentLabels[consent.type].title}</p>
                      <p className="text-xs text-muted-foreground">{consentLabels[consent.type].desc}</p>
                      <p className="mt-1 text-[11px] text-muted-foreground">
                        Versi {consent.policyVersion} · Update {consent.updatedAt}
                      </p>
                    </div>
                    <Switch
                      checked={consent.granted}
                      disabled={consent.type === "data_processing"}
                      onCheckedChange={(checked) => {
                        updateConsent(student.id, consent.type, checked);
                        toast.success("Status persetujuan diperbarui & dicatat di audit log.");
                      }}
                    />
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="qr" className="grid gap-5 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Kartu QR Check-in / Check-out</CardTitle>
              <CardDescription>Cetak sebagai kartu ID siswa. Rotate QR jika kartu hilang.</CardDescription>
            </CardHeader>
            <CardContent>
              <QrBadgeCard student={student} branch={branch} onRotate={() => setRotateOpen(true)} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <KeyRound className="h-4 w-4 shrink-0 text-primary" />
                PIN Kiosk 6 Digit
              </CardTitle>
              <CardDescription>Alternatif check-in di tablet cabang bila kartu QR tertinggal.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Alert>
                <KeyRound className="h-4 w-4" />
                <AlertTitle>{student.hasPin ? "PIN aktif" : "PIN belum diatur"}</AlertTitle>
                <AlertDescription>
                  PIN demo kiosk: <code>{student.kioskDemoPin}</code>
                </AlertDescription>
              </Alert>
              <Button variant="outline" onClick={() => setPinOpen(true)}>
                Atur / Reset PIN 6 Digit
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="ledger" className="space-y-4">
          {enr ? (
            <Card className="overflow-hidden pb-0">
              <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <CardTitle className="text-base">{enr.packageName}</CardTitle>
                  <CardDescription>
                    Berlaku {enr.validFrom} s.d. {enr.validUntil} · Sisa Kuota:{" "}
                    <strong className="text-foreground">{enr.remainingSessions}</strong> / {enr.totalSessions} sesi
                  </CardDescription>
                </div>
                <Button size="sm" onClick={() => setAdjustOpen(true)} className="w-full sm:w-auto">
                  <Plus className="mr-1.5 h-3.5 w-3.5" />
                  Penyesuaian Kuota
                </Button>
              </CardHeader>
              <CardContent className="p-0">
                {/* Mobile & iPad Card Timeline */}
                <div className="grid gap-2.5 p-4 md:grid-cols-2 xl:hidden">
                  {studentLedger.map((entry) => (
                    <div key={entry.id} className="rounded-xl border p-3 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold">{LEDGER_TYPE_LABEL[entry.entryType]}</span>
                        <span className={entry.deltaSessions > 0 ? "font-mono font-bold text-emerald-600" : "font-mono font-bold text-rose-600"}>
                          {entry.deltaSessions > 0 ? `+${entry.deltaSessions}` : entry.deltaSessions} (Saldo: {entry.balanceAfter})
                        </span>
                      </div>
                      <p className="mt-1">{entry.reason}</p>
                      <p className="mt-1 text-[11px] text-muted-foreground">
                        {formatDateTimeBranch(entry.createdAt, branch.timezone)} · {entry.actorName}
                      </p>
                    </div>
                  ))}
                </div>
                {/* Desktop Table */}
                <div className="hidden xl:block">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-muted/50">
                        <TableHead className="px-4">Waktu</TableHead>
                        <TableHead className="px-4">Jenis Entri</TableHead>
                        <TableHead className="px-4">Delta</TableHead>
                        <TableHead className="px-4">Saldo</TableHead>
                        <TableHead className="px-4">Referensi & Alasan</TableHead>
                        <TableHead className="px-4">Aktor</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {studentLedger.map((entry) => (
                        <TableRow key={entry.id}>
                          <TableCell className="px-4 text-xs tabular-nums text-muted-foreground">
                            {formatDateTimeBranch(entry.createdAt, branch.timezone)}
                          </TableCell>
                          <TableCell className="px-4 text-xs font-medium">{LEDGER_TYPE_LABEL[entry.entryType]}</TableCell>
                          <TableCell className="px-4 font-mono text-xs font-bold">
                            <span className={entry.deltaSessions > 0 ? "text-emerald-600" : "text-rose-600"}>
                              {entry.deltaSessions > 0 ? `+${entry.deltaSessions}` : entry.deltaSessions}
                            </span>
                          </TableCell>
                          <TableCell className="px-4 font-mono text-xs font-semibold">{entry.balanceAfter}</TableCell>
                          <TableCell className="px-4 text-xs">
                            <p className="font-medium">{entry.reason}</p>
                            <p className="font-mono text-[11px] text-muted-foreground">{entry.refLabel}</p>
                          </TableCell>
                          <TableCell className="px-4 text-xs text-muted-foreground">{entry.actorName}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          ) : null}
        </TabsContent>

        <TabsContent value="history" className="grid gap-5 md:grid-cols-2">
          <Card>
            <CardHeader><CardTitle className="text-base">Riwayat Absensi</CardTitle></CardHeader>
            <CardContent className="space-y-2.5">
              {studentAtt.length === 0 ? (
                <p className="text-xs text-muted-foreground">Belum ada catatan absensi.</p>
              ) : (
                studentAtt.map((a) => (
                  <div key={a.id} className="flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-xs">
                    <div className="min-w-0">
                      <p className="font-medium">{a.checkInAt ? formatDateTimeBranch(a.checkInAt, branch.timezone) : "Tanpa check-in"}</p>
                      <p className="text-muted-foreground">Metode: {ATTENDANCE_METHOD_LABEL[a.method]} · Potong kuota: {a.quotaDeducted ? "Ya" : "Tidak"}</p>
                    </div>
                    <StatusBadge meta={ATTENDANCE_STATUS_META[a.status]} />
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-base">Tagihan Terkait</CardTitle></CardHeader>
            <CardContent className="space-y-2.5">
              {studentInv.map((inv) => (
                <Link key={inv.id} href={`/billing/${inv.id}`} className="flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-xs transition hover:bg-muted">
                  <div>
                    <p className="font-mono font-semibold">{inv.invoiceNumber}</p>
                    <CurrencyText amount={inv.totalIdr} className="text-muted-foreground" />
                  </div>
                  <StatusBadge meta={INVOICE_STATUS_META[inv.status]} />
                </Link>
              ))}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <ConfirmReasonDialog
        open={rotateOpen}
        onOpenChange={setRotateOpen}
        title="Rotate QR Code Siswa"
        description="Kartu QR versi lama akan langsung tidak berlaku di tablet kiosk. Cetak ulang kartu versi terbaru setelah ini."
        confirmLabel="Rotate QR"
        onConfirm={(reason) => {
          rotateStudentQr(student.id, reason);
          toast.success("QR Code berhasil diperbarui ke versi baru.");
        }}
      />

      <Dialog open={pinOpen} onOpenChange={setPinOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Atur Ulang PIN Kiosk</DialogTitle>
            <DialogDescription>Masukkan 6 digit angka baru untuk {student.nickname}.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label>PIN Baru (6 digit)</Label>
              <Input
                inputMode="numeric"
                maxLength={6}
                placeholder="123456"
                value={newPin}
                onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ""))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Alasan Audit</Label>
              <Textarea rows={2} value={pinReason} onChange={(e) => setPinReason(e.target.value)} placeholder="cth. Permintaan orang tua karena lupa PIN" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPinOpen(false)}>Batal</Button>
            <Button
              onClick={() => {
                if (newPin.length !== 6 || pinReason.trim().length < 5) {
                  toast.error("PIN wajib 6 digit & alasan minimal 5 karakter.");
                  return;
                }
                resetStudentPin(student.id, newPin, pinReason);
                toast.success("PIN Kiosk diperbarui & tercatat di audit log.");
                setNewPin("");
                setPinReason("");
                setPinOpen(false);
              }}
            >
              Simpan PIN
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={adjustOpen} onOpenChange={setAdjustOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Penyesuaian Kuota Manual</DialogTitle>
            <DialogDescription>Perubahan akan tercatat di riwayat kuota siswa.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label>Perubahan Sesi (+ tambah / - kurang)</Label>
              <Input type="number" value={delta} onChange={(e) => setDelta(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Alasan Wajib</Label>
              <Textarea rows={2} value={adjReason} onChange={(e) => setAdjReason(e.target.value)} placeholder="cth. Kompensasi sesi dibatalkan cabang" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAdjustOpen(false)}>Batal</Button>
            <Button
              onClick={() => {
                const n = Number(delta);
                if (!enr || !Number.isInteger(n) || n === 0 || adjReason.trim().length < 5) {
                  toast.error("Delta harus angka bulat ≠ 0 dan alasan min. 5 karakter.");
                  return;
                }
                adjustQuota(enr.id, n, adjReason);
                toast.success("Entri penyesuaian berhasil ditambahkan ke ledger.");
                setAdjReason("");
                setAdjustOpen(false);
              }}
            >
              Simpan ke Ledger
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
