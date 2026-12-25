"use client";

import * as React from "react";
import Link from "next/link";
import { Calendar, CheckCircle2, ClipboardList, Columns3, List, Plus, UserCheck } from "lucide-react";
import { toast } from "sonner";
import { useDemoStore } from "@/context/demo-store";
import { LEAD_STATUS_META } from "@/lib/status-maps";
import { formatDateTimeBranch } from "@/lib/formatters";
import type { Lead, LeadStatus } from "@/types/domain";
import { AppSelect } from "@/components/shared/app-select";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { UserAvatar } from "@/components/shared/user-avatar";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

const PIPELINE_COLS: LeadStatus[] = [
  "new",
  "contacted",
  "trial_scheduled",
  "trial_completed",
  "no_show",
];

export default function LeadsPage() {
  const {
    activeBranch,
    leads,
    programs,
    packages,
    rooms,
    staff,
    scheduleTrial,
    saveTrialObservation,
    convertLeadToStudent,
    updateLeadStatus,
  } = useDemoStore();

  const [view, setView] = React.useState<"kanban" | "table">("kanban");
  const [selectedLead, setSelectedLead] = React.useState<Lead | null>(null);
  const [modalMode, setModalMode] = React.useState<"trial" | "obs" | "convert" | null>(null);

  const branchLeads = leads.filter((l) => l.branchId === activeBranch.id);
  const branchRooms = rooms.filter((r) => r.branchId === activeBranch.id);
  const branchTutors = staff.filter((s) => s.role === "tutor");

  const [trialForm, setTrialForm] = React.useState({
    startsAt: "2026-12-28T16:00",
    tutorName: branchTutors[0]?.nickname ?? "Kak Rina",
    roomName: branchRooms[0]?.name ?? rooms[0]?.name ?? "Ruang Pelangi",
  });
  const [obsForm, setObsForm] = React.useState({
    focusScore: 4,
    literacyScore: 4,
    numeracyScore: 3,
    confidenceScore: 4,
    recommendedLevelName: "Calistung Pemula (A)",
    notes: "",
  });
  const [selectedPkgId, setSelectedPkgId] = React.useState(packages[0]?.id ?? "pkg-8");

  const openModal = (lead: Lead, mode: "trial" | "obs" | "convert") => {
    setSelectedLead(lead);
    setModalMode(mode);
    if (lead.observation) setObsForm(lead.observation);
  };

  const getProgramName = (id: string) => programs.find((p) => p.id === id)?.name ?? "-";

  return (
    <div className="space-y-6">
      <PageHeader
        title="Pendaftar"
        description={activeBranch.name}
        actions={
          <>
            <div className="inline-flex rounded-lg border bg-card p-0.5">
              <Button
                type="button"
                size="sm"
                variant={view === "kanban" ? "default" : "ghost"}
                onClick={() => setView("kanban")}
                className="h-8 gap-1.5 text-xs"
              >
                <Columns3 className="h-3.5 w-3.5" />
                Kanban
              </Button>
              <Button
                type="button"
                size="sm"
                variant={view === "table" ? "default" : "ghost"}
                onClick={() => setView("table")}
                className="h-8 gap-1.5 text-xs"
              >
                <List className="h-3.5 w-3.5" />
                Tabel
              </Button>
            </div>
            <Link href="/trial" className={cn(buttonVariants({ size: "sm" }), "h-9")}>
              <Plus className="mr-1.5 h-3.5 w-3.5" />
              Form Trial Publik
            </Link>
          </>
        }
      />

      {view === "kanban" ? (
        <div className="no-scrollbar flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2 2xl:grid 2xl:grid-cols-5 2xl:overflow-visible">
          {PIPELINE_COLS.map((status) => {
            const colLeads = branchLeads.filter((l) => l.status === status);
            return (
              <div
                key={status}
                className="w-[260px] shrink-0 snap-start space-y-3 rounded-2xl border bg-muted/40 p-3 sm:w-[270px] 2xl:w-auto"
              >
                <div className="flex items-center justify-between px-1">
                  <StatusBadge meta={LEAD_STATUS_META[status]} />
                  <span className="text-xs font-semibold text-muted-foreground">{colLeads.length}</span>
                </div>
                <div className="space-y-2.5">
                  {colLeads.map((lead) => (
                    <Card key={lead.id} className="py-0 shadow-xs">
                      <CardContent className="space-y-2.5 p-3.5">
                        <div className="flex items-start gap-2.5">
                          <UserAvatar name={lead.childName} className="size-8" />
                          <div className="min-w-0">
                            <p className="truncate font-display text-sm font-bold">{lead.childName}</p>
                            <p className="truncate text-xs text-muted-foreground">
                              {lead.childAgeYears} thn · {lead.schoolGrade} · {lead.parentName}
                            </p>
                          </div>
                        </div>
                        <p className="rounded-lg bg-muted/60 px-2.5 py-1 text-[11px] font-medium">
                          {getProgramName(lead.programId)}
                        </p>
                        {lead.trialScheduledAt ? (
                          <p className="flex items-center gap-1 text-[11px] text-amber-700 dark:text-amber-300">
                            <Calendar className="h-3 w-3 shrink-0" />
                            {formatDateTimeBranch(lead.trialScheduledAt, activeBranch.timezone)}
                          </p>
                        ) : null}
                        {lead.observation ? (
                          <p className="text-[11px] text-emerald-700 dark:text-emerald-300">
                            Rek: <strong>{lead.observation.recommendedLevelName}</strong>
                          </p>
                        ) : null}
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {(status === "new" || status === "contacted" || status === "no_show") && (
                            <Button size="xs" variant="outline" onClick={() => openModal(lead, "trial")}>
                              Jadwal Trial
                            </Button>
                          )}
                          {status === "trial_scheduled" && (
                            <Button size="xs" variant="outline" onClick={() => openModal(lead, "obs")}>
                              <ClipboardList className="mr-1 h-3 w-3" />
                              Observasi
                            </Button>
                          )}
                          {status === "trial_completed" && (
                            <Button size="xs" onClick={() => openModal(lead, "convert")}>
                              <UserCheck className="mr-1 h-3 w-3" />
                              Konversi
                            </Button>
                          )}
                          {status === "new" && (
                            <Button
                              size="xs"
                              variant="ghost"
                              onClick={() => {
                                updateLeadStatus(lead.id, "contacted");
                                toast.success(`${lead.parentName} ditandai sudah dihubungi.`);
                              }}
                            >
                              Dihubungi
                            </Button>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                  {colLeads.length === 0 ? (
                    <p className="py-6 text-center text-xs text-muted-foreground">Kosong</p>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <>
          {/* Mobile & iPad Portrait Card List */}
          <div className="grid gap-3 md:grid-cols-2 lg:hidden">
            {branchLeads.map((lead) => (
              <Card key={lead.id} className="py-0">
                <CardContent className="space-y-2.5 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <UserAvatar name={lead.childName} />
                      <div>
                        <p className="text-sm font-semibold">{lead.childName} ({lead.schoolGrade})</p>
                        <p className="text-xs text-muted-foreground">{lead.parentName}</p>
                      </div>
                    </div>
                    <StatusBadge meta={LEAD_STATUS_META[lead.status]} />
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {getProgramName(lead.programId)} · {lead.source} · {lead.parentWa}
                  </p>
                  {lead.status === "trial_completed" ? (
                    <Button size="sm" className="w-full" onClick={() => openModal(lead, "convert")}>
                      Konversi ke Siswa Aktif
                    </Button>
                  ) : lead.status !== "converted" ? (
                    <Button size="sm" variant="outline" className="w-full" onClick={() => openModal(lead, "trial")}>
                      Jadwalkan Trial
                    </Button>
                  ) : null}
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Desktop Table */}
          <Card className="hidden overflow-hidden pb-0 shadow-xs lg:block">
            <CardHeader>
              <CardTitle className="text-base">Daftar Semua Lead ({branchLeads.length})</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/50">
                    <TableHead className="px-4">Anak / Ortu</TableHead>
                    <TableHead className="px-4">Program</TableHead>
                    <TableHead className="px-4">Sumber</TableHead>
                    <TableHead className="px-4">Status</TableHead>
                    <TableHead className="px-4 text-right">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {branchLeads.map((lead) => (
                    <TableRow key={lead.id}>
                      <TableCell className="px-4 py-3">
                        <p className="font-semibold">{lead.childName} ({lead.schoolGrade})</p>
                        <p className="text-xs text-muted-foreground">{lead.parentName} · {lead.parentWa}</p>
                      </TableCell>
                      <TableCell className="px-4 text-xs">{getProgramName(lead.programId)}</TableCell>
                      <TableCell className="px-4 text-xs text-muted-foreground">{lead.source}</TableCell>
                      <TableCell className="px-4">
                        <StatusBadge meta={LEAD_STATUS_META[lead.status]} />
                      </TableCell>
                      <TableCell className="px-4 text-right">
                        {lead.status === "trial_completed" ? (
                          <Button size="xs" onClick={() => openModal(lead, "convert")}>Konversi</Button>
                        ) : lead.status === "converted" ? (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600">
                            <CheckCircle2 className="h-3.5 w-3.5" /> Terdaftar
                          </span>
                        ) : (
                          <Button size="xs" variant="outline" onClick={() => openModal(lead, "trial")}>
                            Jadwalkan
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </>
      )}

      {/* Modal: Jadwalkan Trial */}
      <Dialog open={modalMode === "trial"} onOpenChange={(o) => !o && setModalMode(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Jadwalkan Sesi Trial</DialogTitle>
            <DialogDescription>Calon siswa: {selectedLead?.childName} ({selectedLead?.parentName})</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label>Tanggal & Jam</Label>
              <Input
                type="datetime-local"
                value={trialForm.startsAt}
                onChange={(e) => setTrialForm({ ...trialForm, startsAt: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Tentor</Label>
              <AppSelect
                value={trialForm.tutorName}
                onValueChange={(v) => setTrialForm({ ...trialForm, tutorName: v })}
                options={branchTutors.map((t) => ({
                  value: t.nickname,
                  label: `${t.nickname} (${t.specialty ?? "Umum"})`,
                }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Ruangan</Label>
              <AppSelect
                value={trialForm.roomName}
                onValueChange={(v) => setTrialForm({ ...trialForm, roomName: v })}
                options={branchRooms.map((r) => ({
                  value: r.name,
                  label: `${r.name} (kap. ${r.capacity})`,
                }))}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setModalMode(null)}>Batal</Button>
            <Button
              onClick={() => {
                if (!selectedLead) return;
                scheduleTrial(selectedLead.id, new Date(trialForm.startsAt).toISOString(), trialForm.tutorName, trialForm.roomName);
                toast.success("Sesi trial dijadwalkan.");
                setModalMode(null);
              }}
            >
              Simpan Jadwal Trial
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal: Observasi Tentor */}
      <Dialog open={modalMode === "obs"} onOpenChange={(o) => !o && setModalMode(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Form Observasi Trial</DialogTitle>
            <DialogDescription>Nilai awal untuk rekomendasi level {selectedLead?.childName}.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              {[
                { key: "focusScore", label: "Fokus (1–5)" },
                { key: "literacyScore", label: "Baca/Tulis (1–5)" },
                { key: "numeracyScore", label: "Hitung/Logika (1–5)" },
                { key: "confidenceScore", label: "Percaya Diri (1–5)" },
              ].map((field) => (
                <div key={field.key} className="space-y-1">
                  <Label className="text-xs">{field.label}</Label>
                  <Input
                    type="number"
                    min={1}
                    max={5}
                    value={obsForm[field.key as keyof typeof obsForm]}
                    onChange={(e) => setObsForm({ ...obsForm, [field.key]: Number(e.target.value) })}
                  />
                </div>
              ))}
            </div>
            <div className="space-y-1">
              <Label>Rekomendasi Level</Label>
              <Input
                value={obsForm.recommendedLevelName}
                onChange={(e) => setObsForm({ ...obsForm, recommendedLevelName: e.target.value })}
              />
            </div>
            <div className="space-y-1">
              <Label>Catatan Observasi</Label>
              <Textarea
                rows={3}
                value={obsForm.notes}
                onChange={(e) => setObsForm({ ...obsForm, notes: e.target.value })}
                placeholder="Kekuatan & hal yang perlu pendampingan..."
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setModalMode(null)}>Batal</Button>
            <Button
              onClick={() => {
                if (!selectedLead) return;
                saveTrialObservation(selectedLead.id, obsForm);
                toast.success("Observasi tersimpan! Lead siap dikonversi.");
                setModalMode(null);
              }}
            >
              Simpan Observasi
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal: Konversi 1-Klik */}
      <Dialog open={modalMode === "convert"} onOpenChange={(o) => !o && setModalMode(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Daftarkan sebagai Siswa Aktif</DialogTitle>
            <DialogDescription>
              Membuat profil siswa <strong>{selectedLead?.childName}</strong> untuk wali{" "}
              <strong>{selectedLead?.parentName}</strong> beserta paket dan tagihan awal.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label>Pilih Paket Belajar Awal</Label>
              <AppSelect
                value={selectedPkgId}
                onValueChange={setSelectedPkgId}
                options={packages.map((p) => ({
                  value: p.id,
                  label: `${p.name} — Rp ${p.priceIdr.toLocaleString("id-ID")}`,
                }))}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setModalMode(null)}>Batal</Button>
            <Button
              onClick={() => {
                if (!selectedLead) return;
                const res = convertLeadToStudent(selectedLead.id, selectedPkgId);
                if (res) {
                  toast.success(`Berhasil! Siswa ${res.student.studentCode} & Draft Invoice ${res.invoice.invoiceNumber} dibuat.`);
                }
                setModalMode(null);
              }}
            >
              Konversi Sekarang
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
