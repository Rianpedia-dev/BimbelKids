"use client";

import * as React from "react";
import Link from "next/link";
import { ClipboardCheck, FileImage, Search } from "lucide-react";
import { toast } from "sonner";
import { useDemoStore } from "@/context/demo-store";
import { SUBMISSION_STATUS_META } from "@/lib/status-maps";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { ResponsiveTabsList } from "@/components/shared/responsive-tabs-list";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Tabs, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

export default function TutorGradingPage() {
  const { submissions, assignments, students, gradeSubmission } = useDemoStore();
  const [filterTab, setFilterTab] = React.useState<"all" | "submitted" | "graded">("all");
  const [query, setQuery] = React.useState("");
  const [selectedId, setSelectedId] = React.useState(submissions[0]?.id ?? "");
  const [mobileSheetOpen, setMobileSheetOpen] = React.useState(false);
  const [score, setScore] = React.useState("90");
  const [feedback, setFeedback] = React.useState("");

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return submissions.filter((sub) => {
      if (filterTab === "submitted" && sub.status !== "submitted") return false;
      if (filterTab === "graded" && sub.status !== "graded") return false;
      if (!q) return true;
      const stu = students.find((s) => s.id === sub.studentId);
      const asg = assignments.find((a) => a.id === sub.assignmentId);
      return (
        (stu?.fullName ?? "").toLowerCase().includes(q) ||
        (stu?.nickname ?? "").toLowerCase().includes(q) ||
        (asg?.title ?? "").toLowerCase().includes(q)
      );
    });
  }, [submissions, filterTab, query, students, assignments]);

  const activeSub = submissions.find((s) => s.id === selectedId) ?? filtered[0];
  const activeAsg = assignments.find((a) => a.id === activeSub?.assignmentId);
  const activeStu = students.find((s) => s.id === activeSub?.studentId);

  // Sinkronkan skor & feedback setiap kali submission aktif berubah
  React.useEffect(() => {
    if (!activeSub) return;
    setScore(String(activeSub.score ?? 90));
    setFeedback(activeSub.feedback ?? "");
  }, [activeSub]);

  const handleSave = (closeSheet = false) => {
    if (!activeSub) return;
    const numeric = Math.max(0, Math.min(activeAsg?.maxScore ?? 100, Number(score) || 0));
    gradeSubmission(
      activeSub.id,
      numeric,
      feedback.trim() || "Bagus sekali, terus semangat belajar ya!"
    );
    toast.success(`Nilai ${numeric} untuk ${activeStu?.nickname ?? "siswa"} tersimpan.`);
    if (closeSheet) setMobileSheetOpen(false);
  };

  const renderGradingForm = (inSheet = false) =>
    activeSub ? (
      <div className="space-y-4">
        {activeSub.attachmentName ? (
          <div className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-border bg-muted/40 p-6 text-center">
            <FileImage className="mb-2 h-10 w-10 text-primary/80" />
            <p className="text-xs font-semibold">{activeSub.attachmentName}</p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              Lampiran file jawaban siswa
            </p>
          </div>
        ) : null}
        {activeSub.answerText ? (
          <div className="rounded-xl border border-border bg-muted/40 p-3.5 text-sm">
            {activeSub.answerText}
          </div>
        ) : null}
        <div className="space-y-1.5">
          <Label htmlFor={inSheet ? "sheet-score" : "desk-score"}>
            Skor (0–{activeAsg?.maxScore ?? 100})
          </Label>
          <Input
            id={inSheet ? "sheet-score" : "desk-score"}
            type="number"
            min={0}
            max={activeAsg?.maxScore ?? 100}
            value={score}
            onChange={(e) => setScore(e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={inSheet ? "sheet-feedback" : "desk-feedback"}>
            Feedback untuk Anak & Orang Tua
          </Label>
          <Textarea
            id={inSheet ? "sheet-feedback" : "desk-feedback"}
            rows={3}
            value={feedback}
            onChange={(e) => setFeedback(e.target.value)}
            placeholder="Apresiasi & saran latihan di rumah..."
          />
        </div>
        <Button className="min-h-[44px] w-full" onClick={() => handleSave(inSheet)}>
          Simpan Nilai
        </Button>
      </div>
    ) : null;

  return (
    <div className="space-y-4">
      <PageHeader className="mb-0" title="Tugas" />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Tabs
          value={filterTab}
          onValueChange={(v) => setFilterTab(v as "all" | "submitted" | "graded")}
          className="gap-0"
        >
          <ResponsiveTabsList>
            <TabsTrigger value="all">Semua ({submissions.length})</TabsTrigger>
            <TabsTrigger value="submitted">
              Perlu Dinilai ({submissions.filter((s) => s.status === "submitted").length})
            </TabsTrigger>
            <TabsTrigger value="graded">
              Sudah Dinilai ({submissions.filter((s) => s.status === "graded").length})
            </TabsTrigger>
          </ResponsiveTabsList>
        </Tabs>

        <div className="relative w-full sm:w-80">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari nama atau tugas..."
            className="h-10 pl-9"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={ClipboardCheck}
          title="Tidak ada tugas yang cocok"
          description="Coba ubah filter status atau kata kunci pencarian."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-12 md:items-start">
          <div className="space-y-2.5 md:col-span-4">
            {filtered.map((sub) => {
              const stu = students.find((s) => s.id === sub.studentId);
              const asg = assignments.find((a) => a.id === sub.assignmentId);
              const selected = activeSub?.id === sub.id;
              return (
                <Button
                  key={sub.id}
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setSelectedId(sub.id);
                    if (typeof window !== "undefined" && window.innerWidth < 768) {
                      setMobileSheetOpen(true);
                    }
                  }}
                  className={cn(
                    "flex h-auto w-full flex-col items-start gap-1 rounded-[14px] p-4 text-left font-normal whitespace-normal transition",
                    selected
                      ? "border-primary bg-primary/10 ring-1 ring-primary/40 hover:bg-primary/15 dark:border-primary dark:bg-primary/15 dark:hover:bg-primary/20"
                      : "hover:border-border hover:bg-muted/60"
                  )}
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span className="truncate text-sm font-semibold">
                      {stu?.nickname ?? "Siswa"}
                    </span>
                    <StatusBadge meta={SUBMISSION_STATUS_META[sub.status]} />
                  </div>
                  <p className="line-clamp-1 text-xs text-muted-foreground">{asg?.title}</p>
                  {sub.score !== undefined ? (
                    <p className="text-[11px] font-medium text-emerald-700 tabular-nums dark:text-emerald-300">
                      Skor: {sub.score}
                    </p>
                  ) : null}
                </Button>
              );
            })}
          </div>

          {/* Desktop Split View */}
          <Card className="hidden md:sticky md:top-20 md:col-span-8 md:block">
            {activeSub ? (
              <>
                <CardHeader>
                  <CardTitle className="text-base">{activeAsg?.title}</CardTitle>
                  <CardDescription>Siswa: {activeStu?.fullName}</CardDescription>
                </CardHeader>
                <CardContent>{renderGradingForm(false)}</CardContent>
              </>
            ) : null}
          </Card>
        </div>
      )}

      {/* Mobile Grading Sheet (<768px) */}
      <Sheet open={mobileSheetOpen} onOpenChange={setMobileSheetOpen}>
        <SheetContent side="bottom" className="max-h-[90dvh] overflow-y-auto rounded-t-2xl">
          <SheetHeader>
            <SheetTitle>{activeAsg?.title ?? "Koreksi Tugas"}</SheetTitle>
            <SheetDescription>Siswa: {activeStu?.fullName}</SheetDescription>
          </SheetHeader>
          <div className="px-4 pb-6">{renderGradingForm(true)}</div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
