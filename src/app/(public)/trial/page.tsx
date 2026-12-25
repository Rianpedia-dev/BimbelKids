"use client";

import * as React from "react";
import Link from "next/link";
import { CheckCircle2, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { useDemoStore } from "@/context/demo-store";
import { publicLeadSchema } from "@/lib/schemas";
import { normalizePhoneWa } from "@/lib/formatters";
import { AppSelect } from "@/components/shared/app-select";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

const GRADE_OPTIONS = ["PAUD", "TK A", "TK B", "1 SD", "2 SD", "3 SD", "4 SD", "5 SD", "6 SD", "SMP"].map(
  (g) => ({ value: g, label: g })
);

export default function TrialPage() {
  const { branches, programs, addPublicLead } = useDemoStore();
  const [submittedRef, setSubmittedRef] = React.useState<string | null>(null);
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [form, setForm] = React.useState({
    parentName: "",
    parentWa: "",
    parentEmail: "",
    branchId: branches[0]?.id ?? "br-kemang",
    childName: "",
    childAgeYears: "6",
    schoolGrade: "TK B",
    programId: programs[0]?.id ?? "prg-calistung",
    notes: "",
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = publicLeadSchema.safeParse(form);
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "form");
        if (!next[key]) next[key] = issue.message;
      }
      setErrors(next);
      toast.error("Mohon periksa kembali isian formulir.");
      return;
    }
    setErrors({});
    const lead = addPublicLead({
      branchId: parsed.data.branchId,
      parentName: parsed.data.parentName,
      parentWa: normalizePhoneWa(parsed.data.parentWa),
      parentEmail: parsed.data.parentEmail || undefined,
      childName: parsed.data.childName,
      childAgeYears: parsed.data.childAgeYears,
      schoolGrade: parsed.data.schoolGrade,
      programId: parsed.data.programId,
      source: "Web Form Trial",
      notes: parsed.data.notes ?? "",
    });
    setSubmittedRef(lead.id.toUpperCase());
    toast.success("Pendaftaran trial berhasil! Data juga masuk ke menu /leads.");
  };

  if (submittedRef) {
    return (
      <div className="mx-auto max-w-lg px-4 py-12 sm:py-16">
        <Card className="text-center">
          <CardHeader className="items-center">
            <div className="mb-2 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <CardTitle className="text-2xl">Pendaftaran Trial Diterima!</CardTitle>
            <CardDescription>
              Terima kasih, Ayah/Bunda. Admin cabang akan menghubungi melalui WhatsApp dalam waktu kurang dari 2 jam kerja.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-xl bg-muted px-4 py-3 text-sm">
              Nomor Referensi: <span className="font-mono font-bold text-primary">{submittedRef}</span>
            </div>
            <div className="flex flex-col justify-center gap-2 sm:flex-row">
              <Link href="/leads" className={cn(buttonVariants({ size: "lg" }), "min-h-[44px]")}>
                Lihat di Pipeline /leads
              </Link>
              <Button variant="outline" size="lg" className="min-h-[44px]" onClick={() => setSubmittedRef(null)}>
                Daftarkan Anak Lain
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6 sm:py-12">
      <div className="mb-6 text-center">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Daftar Kelas Trial Gratis</h1>
        <p className="mt-1.5 text-sm text-muted-foreground">
          Isi data singkat dalam 1 menit untuk mendapatkan rekomendasi level terbaik bagi ananda.
        </p>
      </div>
      <Card>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="parentName">Nama Orang Tua / Wali *</Label>
                <Input
                  id="parentName"
                  placeholder="cth. Ibu Rina Kusuma"
                  value={form.parentName}
                  onChange={(e) => setForm({ ...form, parentName: e.target.value })}
                />
                {errors.parentName ? <p className="text-xs text-destructive">{errors.parentName}</p> : null}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="parentWa">Nomor WhatsApp *</Label>
                <Input
                  id="parentWa"
                  placeholder="0812xxxxxxxx"
                  value={form.parentWa}
                  onChange={(e) => setForm({ ...form, parentWa: e.target.value })}
                />
                {errors.parentWa ? <p className="text-xs text-destructive">{errors.parentWa}</p> : null}
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="parentEmail">Email (Opsional)</Label>
                <Input
                  id="parentEmail"
                  type="email"
                  placeholder="nama@email.com"
                  value={form.parentEmail}
                  onChange={(e) => setForm({ ...form, parentEmail: e.target.value })}
                />
                {errors.parentEmail ? <p className="text-xs text-destructive">{errors.parentEmail}</p> : null}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="branchId">Pilih Cabang *</Label>
                <AppSelect
                  id="branchId"
                  value={form.branchId}
                  onValueChange={(v) => setForm({ ...form, branchId: v })}
                  options={branches.map((b) => ({ value: b.id, label: `${b.name} (${b.city})` }))}
                />
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="childName">Nama Anak *</Label>
                <Input
                  id="childName"
                  placeholder="cth. Rafi"
                  value={form.childName}
                  onChange={(e) => setForm({ ...form, childName: e.target.value })}
                />
                {errors.childName ? <p className="text-xs text-destructive">{errors.childName}</p> : null}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="childAgeYears">Usia (Tahun) *</Label>
                <Input
                  id="childAgeYears"
                  type="number"
                  min={3}
                  max={16}
                  value={form.childAgeYears}
                  onChange={(e) => setForm({ ...form, childAgeYears: e.target.value })}
                />
                {errors.childAgeYears ? <p className="text-xs text-destructive">{errors.childAgeYears}</p> : null}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="schoolGrade">Jenjang *</Label>
                <AppSelect
                  id="schoolGrade"
                  value={form.schoolGrade}
                  onValueChange={(v) => setForm({ ...form, schoolGrade: v })}
                  options={GRADE_OPTIONS}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="programId">Minat Program *</Label>
              <AppSelect
                id="programId"
                value={form.programId}
                onValueChange={(v) => setForm({ ...form, programId: v })}
                options={programs.map((p) => ({
                  value: p.id,
                  label: `${p.name} (${p.ageMin}–${p.ageMax} thn)`,
                }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="notes">Preferensi Jadwal / Catatan Khusus</Label>
              <Textarea
                id="notes"
                rows={3}
                placeholder="cth. Lebih cocok sore Selasa/Kamis setelah jam 15.30"
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
              />
            </div>
            <Button type="submit" size="lg" className="min-h-[48px] w-full text-sm font-semibold">
              Kirim Permintaan Trial Gratis
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
