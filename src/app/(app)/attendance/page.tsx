"use client";

import * as React from "react";
import { Edit3 } from "lucide-react";
import { toast } from "sonner";
import { useDemoStore } from "@/context/demo-store";
import { ATTENDANCE_METHOD_LABEL, ATTENDANCE_STATUS_META } from "@/lib/status-maps";
import { formatDateTimeBranch } from "@/lib/formatters";
import type { AttendanceRecord, AttendanceStatus } from "@/types/domain";
import { AppSelect } from "@/components/shared/app-select";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { UserAvatar } from "@/components/shared/user-avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";

const STATUS_OPTIONS = [
  { value: "present", label: "Hadir (memotong kuota)" },
  { value: "late", label: "Terlambat (memotong kuota)" },
  { value: "excused", label: "Izin Resmi (kembalikan kuota)" },
  { value: "absent", label: "Alpha (memotong kuota)" },
];

export default function AttendancePage() {
  const { activeBranch, attendances, students, sessions, correctAttendance } = useDemoStore();
  const [target, setTarget] = React.useState<AttendanceRecord | null>(null);
  const [newStatus, setNewStatus] = React.useState<AttendanceStatus>("excused");
  const [reason, setReason] = React.useState("");

  const branchAtt = attendances.filter((a) => a.branchId === activeBranch.id);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Absensi"
        description={`Rekap & koreksi kehadiran (${activeBranch.name})`}
      />

      {/* Mobile & iPad Cards (7 kolom tabel lega di xl+) */}
      <div className="grid gap-3 md:grid-cols-2 xl:hidden">
        {branchAtt.map((att) => {
          const student = students.find((s) => s.id === att.studentId);
          const ses = sessions.find((s) => s.id === att.classSessionId);
          return (
            <Card key={att.id} className="py-0">
              <CardContent className="space-y-2.5 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <UserAvatar name={student?.fullName ?? att.studentId} />
                    <div>
                      <p className="text-sm font-semibold">{student?.fullName ?? att.studentId}</p>
                      <p className="text-xs text-muted-foreground">{ses?.classGroupName ?? "-"}</p>
                    </div>
                  </div>
                  <StatusBadge meta={ATTENDANCE_STATUS_META[att.status]} />
                </div>
                <div className="grid grid-cols-2 gap-2 rounded-lg bg-muted/40 p-2.5 text-[11px]">
                  <div>
                    <p className="text-muted-foreground">Check-in</p>
                    <p className="font-medium tabular-nums">
                      {att.checkInAt ? formatDateTimeBranch(att.checkInAt, activeBranch.timezone) : "-"}
                    </p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Metode / Kuota</p>
                    <p>{ATTENDANCE_METHOD_LABEL[att.method]} · {att.quotaDeducted ? "Potong" : "Utuh"}</p>
                  </div>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  className="w-full"
                  onClick={() => {
                    setTarget(att);
                    setNewStatus(att.status === "excused" ? "present" : "excused");
                    setReason("");
                  }}
                >
                  <Edit3 className="mr-1.5 h-3.5 w-3.5" /> Koreksi Absensi
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Desktop Table */}
      <Card className="hidden overflow-hidden py-0 shadow-xs xl:block">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50">
                <TableHead className="px-4">Siswa</TableHead>
                <TableHead className="px-4">Sesi Kelas</TableHead>
                <TableHead className="px-4">Check-in / Check-out</TableHead>
                <TableHead className="px-4">Metode</TableHead>
                <TableHead className="px-4">Kuota</TableHead>
                <TableHead className="px-4">Status</TableHead>
                <TableHead className="px-4 text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {branchAtt.map((att) => {
                const student = students.find((s) => s.id === att.studentId);
                const ses = sessions.find((s) => s.id === att.classSessionId);
                return (
                  <TableRow key={att.id}>
                    <TableCell className="px-4 font-semibold">{student?.fullName ?? att.studentId}</TableCell>
                    <TableCell className="px-4 text-xs">
                      <p className="font-medium">{ses?.classGroupName ?? "-"}</p>
                      <p className="text-muted-foreground">{ses?.dateStr} · {ses?.timeRange}</p>
                    </TableCell>
                    <TableCell className="px-4 text-xs tabular-nums">
                      <p>In: {att.checkInAt ? formatDateTimeBranch(att.checkInAt, activeBranch.timezone) : "-"}</p>
                      <p className="text-muted-foreground">
                        Out: {att.checkOutAt ? formatDateTimeBranch(att.checkOutAt, activeBranch.timezone) : "-"}
                        {att.pickedUpBy ? ` (${att.pickedUpBy})` : ""}
                      </p>
                    </TableCell>
                    <TableCell className="px-4 text-xs text-muted-foreground">{ATTENDANCE_METHOD_LABEL[att.method]}</TableCell>
                    <TableCell className="px-4 text-xs">
                      <StatusBadge label={att.quotaDeducted ? "Terpotong" : "Tidak"} tone={att.quotaDeducted ? "warning" : "neutral"} />
                    </TableCell>
                    <TableCell className="px-4">
                      <StatusBadge meta={ATTENDANCE_STATUS_META[att.status]} />
                    </TableCell>
                    <TableCell className="px-4 text-right">
                      <Button
                        size="xs"
                        variant="outline"
                        onClick={() => {
                          setTarget(att);
                          setNewStatus(att.status === "excused" ? "present" : "excused");
                          setReason("");
                        }}
                      >
                        <Edit3 className="mr-1 h-3 w-3" /> Koreksi
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={Boolean(target)} onOpenChange={(o) => !o && setTarget(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Koreksi Absensi & Audit Trail</DialogTitle>
            <DialogDescription>
              Mengubah status antara <strong>Izin</strong> dan status lain yang memotong kuota akan otomatis menyesuaikan riwayat kuota siswa.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label>Status Baru</Label>
              <AppSelect
                value={newStatus}
                onValueChange={(v) => setNewStatus(v as AttendanceStatus)}
                options={STATUS_OPTIONS}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Alasan Koreksi (Wajib Audit Log)</Label>
              <Textarea
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="cth. Orang tua mengirimkan surat dokter susulan"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setTarget(null)}>Batal</Button>
            <Button
              onClick={() => {
                if (!target || reason.trim().length < 5) {
                  toast.error("Alasan koreksi wajib diisi minimal 5 karakter.");
                  return;
                }
                correctAttendance(target.classSessionId, target.studentId, newStatus, reason);
                toast.success("Absensi dikoreksi, ledger kuota & audit log diperbarui.");
                setTarget(null);
              }}
            >
              Simpan Koreksi
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
