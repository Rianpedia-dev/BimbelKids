"use client";

import * as React from "react";
import Link from "next/link";
import { Clock, ExternalLink, KeyRound, ShieldCheck, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useDemoStore } from "@/context/demo-store";
import { ConfirmReasonDialog } from "@/components/shared/confirm-reason-dialog";
import { PageHeader } from "@/components/shared/page-header";
import { QrBadgeCard } from "@/components/shared/qr-badge-card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

export default function ParentConsentsPage() {
  const { students, activeParentId, activeChildId, branches, updateConsent, rotateStudentQr } =
    useDemoStore();
  const child =
    students.find((s) => s.id === activeChildId && s.parentId === activeParentId) ??
    students.find((s) => s.parentId === activeParentId) ??
    students[0];
  const branch = branches.find((b) => b.id === child.branchId) ?? branches[0];
  const [rotateOpen, setRotateOpen] = React.useState(false);
  const [deleteOpen, setDeleteOpen] = React.useState(false);
  const [deletionMap, setDeletionMap] = React.useState<Record<string, string>>({});

  React.useEffect(() => {
    try {
      const saved = window.sessionStorage.getItem("bimbelkids_deletion_requests");
      if (saved) setDeletionMap(JSON.parse(saved));
    } catch {
      // ignore storage errors
    }
  }, []);

  const markDeletionRequested = (studentId: string, reason: string) => {
    setDeletionMap((prev) => {
      const next = { ...prev, [studentId]: reason };
      try {
        window.sessionStorage.setItem("bimbelkids_deletion_requests", JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const labels = {
    data_processing: "Pemrosesan Data Pendidikan Anak (Wajib)",
    whatsapp_notification: "Notifikasi WhatsApp Kehadiran & Tagihan",
    photo_publication: "Izin Publikasi Foto Kegiatan di Media Sosial (Opsional)",
  };

  const deletionRequestedReason = deletionMap[child.id];

  return (
    <div className="space-y-4">
      <PageHeader
        className="mb-0"
        title="Privasi"
        actions={
          <Link
            href="/kebijakan-privasi"
            className={cn(buttonVariants({ variant: "outline", size: "sm" }), "min-h-[38px]")}
          >
            <ExternalLink className="mr-1.5 h-3.5 w-3.5" />
            Kebijakan Privasi
          </Link>
        }
      />

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
      <Card className="lg:col-span-7">
        <CardHeader>
          <CardTitle className="text-[15px]">Persetujuan Data {child.nickname}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {child.consents.map((c, idx) => {
            const switchId = `consent-${child.id}-${c.type}`;
            return (
              <div key={c.type}>
                {idx > 0 ? <Separator className="mb-4" /> : null}
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0 space-y-0.5">
                    <Label htmlFor={switchId} className="cursor-pointer text-sm font-medium leading-snug">
                      {labels[c.type]}
                    </Label>
                    <p className="text-[11px] text-muted-foreground">
                      Diperbarui {c.updatedAt}
                    </p>
                  </div>
                  <Switch
                    id={switchId}
                    checked={c.granted}
                    disabled={c.type === "data_processing"}
                    onCheckedChange={(v) => {
                      updateConsent(child.id, c.type, v);
                      toast.success("Persetujuan diperbarui.");
                    }}
                  />
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>

      <div className="lg:col-span-5">
      {deletionRequestedReason ? (
        <Alert className="border-amber-200 bg-amber-50 p-4 text-amber-900 dark:border-amber-900 dark:bg-amber-950/50 dark:text-amber-200">
          <Clock className="h-4 w-4 shrink-0 text-amber-700 dark:text-amber-300" />
          <AlertTitle className="font-semibold">
            Permintaan Penghapusan Data Menunggu Verifikasi Owner
          </AlertTitle>
          <AlertDescription className="text-xs text-amber-800 dark:text-amber-200/90">
            Alasan diajukan: “{deletionRequestedReason}”. Tim kami akan menghubungi Anda sebelum anonimisasi dijalankan.
          </AlertDescription>
        </Alert>
      ) : (
        <Alert variant="destructive" className="p-4">
          <Trash2 className="h-4 w-4 shrink-0" />
          <AlertTitle className="font-semibold">
            Hak Penghapusan / Anonimisasi Data (UU PDP)
          </AlertTitle>
          <AlertDescription className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <span className="text-xs">
              Ajukan permintaan penghapusan data pribadi anak setelah berhenti belajar.
            </span>
            <Button
              size="sm"
              variant="destructive"
              className="min-h-[40px] w-full shrink-0 sm:w-auto"
              onClick={() => setDeleteOpen(true)}
            >
              <Trash2 className="mr-1.5 h-3.5 w-3.5" />
              Ajukan Hapus Data
            </Button>
          </AlertDescription>
        </Alert>
      )}
      </div>
      </div>

      <ConfirmReasonDialog
        open={rotateOpen}
        onOpenChange={setRotateOpen}
        title="Rotate QR Code Anak"
        description="QR lama akan langsung dinonaktifkan di tablet kiosk."
        confirmLabel="Rotate Sekarang"
        onConfirm={(reason) => {
          rotateStudentQr(child.id, reason);
          toast.success("Kartu QR baru berhasil dibuat!");
        }}
      />

      <ConfirmReasonDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Ajukan Penghapusan Data Anak"
        description="Permintaan akan diverifikasi Owner untuk anonimisasi PII sesuai UU No. 27 Tahun 2022."
        confirmLabel="Kirim Permintaan"
        destructive
        onConfirm={(reason) => {
          markDeletionRequested(child.id, reason);
          toast.success("Permintaan penghapusan data dikirim ke admin.");
        }}
      />
    </div>
  );
}
