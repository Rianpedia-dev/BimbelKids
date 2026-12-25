"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Camera, CheckCircle2, Sparkles, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useDemoStore } from "@/context/demo-store";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

const MAX_FILE_BYTES = 10 * 1024 * 1024;

export default function StudentTaskDetailPage() {
  const params = useParams<{ id: string }>();
  const { assignments, submissions, activeStudentId, submitAssignment } = useDemoStore();
  const task = assignments.find((a) => a.id === params.id) ?? assignments[0];
  const existingSub = submissions.find(
    (s) => s.assignmentId === task.id && s.studentId === activeStudentId
  );

  const [answers, setAnswers] = React.useState<Record<string, number>>({});
  const [essayText, setEssayText] = React.useState(existingSub?.answerText ?? "");
  const [photoFile, setPhotoFile] = React.useState<{ name: string; previewUrl?: string } | null>(
    null
  );
  const [doneScore, setDoneScore] = React.useState<number | null>(null);
  const [confirmIncompleteOpen, setConfirmIncompleteOpen] = React.useState(false);

  React.useEffect(() => {
    return () => {
      if (photoFile?.previewUrl) URL.revokeObjectURL(photoFile.previewUrl);
    };
  }, [photoFile]);

  const totalQuestions = task.questions?.length ?? 0;
  const answeredCount = Object.keys(answers).length;
  const progressPct = totalQuestions > 0 ? Math.round((answeredCount / totalQuestions) * 100) : 0;

  const finalizeQuiz = () => {
    const qs = task.questions ?? [];
    if (qs.length === 0) return;
    let correct = 0;
    for (const q of qs) {
      if (answers[q.id] === q.correctOptionIndex) correct += 1;
    }
    const score = Math.round((correct / qs.length) * 100);
    submitAssignment(task.id, activeStudentId, { score });
    setDoneScore(score);
    toast.success(`Hebat! Skor kuis kamu: ${score}!`);
  };

  const handleSubmitQuiz = () => {
    if (answeredCount < totalQuestions) {
      setConfirmIncompleteOpen(true);
      return;
    }
    finalizeQuiz();
  };

  const handleSubmitEssay = () => {
    if (essayText.trim().length < 5) {
      toast.error("Tulis jawabanmu minimal 5 karakter dulu ya.");
      return;
    }
    submitAssignment(task.id, activeStudentId, { answerText: essayText.trim() });
    setDoneScore(-1);
    toast.success("Jawabanmu berhasil dikirim ke tentor!");
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > MAX_FILE_BYTES) {
      toast.error("Ukuran file maksimal 10 MB ya.");
      return;
    }
    if (photoFile?.previewUrl) URL.revokeObjectURL(photoFile.previewUrl);
    const previewUrl = file.type.startsWith("image/") ? URL.createObjectURL(file) : undefined;
    setPhotoFile({ name: file.name, previewUrl });
  };

  const handleSubmitPhoto = () => {
    submitAssignment(task.id, activeStudentId, {
      attachmentName: photoFile?.name ?? "foto-tugas-siswa.jpg",
    });
    setDoneScore(-1);
    toast.success("Foto tugas berhasil dikirim ke tentor!");
  };

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <Card className="rounded-[20px] border-2 py-0 sm:rounded-[24px]">
        <CardContent className="space-y-5 p-4 sm:p-6">
          <div className="space-y-1.5">
            <Badge variant="secondary" className="bg-accent text-xs font-semibold text-accent-foreground">
              {task.type === "multiple_choice"
                ? "Kuis Pilihan"
                : task.type === "short_essay"
                  ? "Cerita Singkat"
                  : "Foto Tugas"}
            </Badge>
            <h1 className="font-display text-xl font-semibold sm:text-2xl">{task.title}</h1>
            <p className="text-sm text-muted-foreground">{task.instructions}</p>
          </div>

          {existingSub && doneScore === null ? (
            <Alert
              className={cn(
                existingSub.status === "graded"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-950 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-100"
                  : "border-amber-200 bg-amber-50 text-amber-950 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-100"
              )}
            >
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <AlertTitle className="font-semibold">
                {existingSub.status === "graded"
                  ? `Sudah Dinilai — Skor ${existingSub.score}/${task.maxScore}`
                  : "Tugas Sudah Terkirim"}
              </AlertTitle>
              <AlertDescription className="text-xs">
                {existingSub.feedback ?? "Menunggu penilaian tentor. Kamu tetap bisa mencoba lagi di bawah bila perlu."}
              </AlertDescription>
            </Alert>
          ) : null}

          {doneScore !== null ? (
            <div className="space-y-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center text-emerald-950 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-100">
              <CheckCircle2 className="mx-auto h-14 w-14 text-emerald-600 dark:text-emerald-400" />
              <h2 className="font-display text-2xl font-semibold">
                {doneScore >= 0 ? `Yeay! Skor Kamu ${doneScore}!` : "Tugas Sudah Terkirim!"}
              </h2>
              <p className="text-sm opacity-85">
                {doneScore >= 0
                  ? "Kamu hebat sekali! Terus semangat belajar ya!"
                  : "Tentor akan segera memeriksa hasil pekerjaanmu."}
              </p>
              <Link
                href="/student"
                className={cn(buttonVariants({ size: "lg" }), "mt-2 min-h-[44px] w-full rounded-xl sm:w-auto")}
              >
                Kembali ke Ruang Belajar
              </Link>
            </div>
          ) : task.type === "multiple_choice" && task.questions ? (
            <div className="space-y-5">
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>Progres Jawaban</span>
                  <span className="font-semibold text-foreground tabular-nums">
                    {answeredCount} / {totalQuestions} soal
                  </span>
                </div>
                <Progress value={progressPct} className="h-2" />
              </div>

              {task.questions.map((q, idx) => (
                <div key={q.id} className="space-y-3 rounded-2xl border border-border bg-muted/40 p-4">
                  <p className="font-display text-base font-semibold">
                    {idx + 1}. {q.prompt}
                  </p>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                    {q.options?.map((opt, optIdx) => {
                      const picked = answers[q.id] === optIdx;
                      return (
                        <Button
                          key={opt}
                          type="button"
                          variant={picked ? "default" : "outline"}
                          onClick={() => setAnswers({ ...answers, [q.id]: optIdx })}
                          className="min-h-[50px] whitespace-normal rounded-xl border-2 px-3 py-2 text-sm font-semibold"
                        >
                          {opt}
                        </Button>
                      );
                    })}
                  </div>
                </div>
              ))}
              <Button
                size="lg"
                className="min-h-[52px] w-full rounded-2xl text-base font-semibold"
                onClick={handleSubmitQuiz}
              >
                <Sparkles className="mr-2 h-5 w-5" />
                Kirim Jawaban
              </Button>
            </div>
          ) : task.type === "short_essay" ? (
            <div className="space-y-4">
              <div className="space-y-1.5">
                <Textarea
                  rows={5}
                  value={essayText}
                  onChange={(e) => setEssayText(e.target.value)}
                  placeholder="Tulis jawabanmu di sini dengan rapi ya..."
                  className="text-base"
                />
                <p className="text-right text-[11px] text-muted-foreground tabular-nums">
                  {essayText.length} karakter
                </p>
              </div>
              <Button
                size="lg"
                className="min-h-[52px] w-full rounded-2xl text-base font-semibold"
                onClick={handleSubmitEssay}
              >
                <Sparkles className="mr-2 h-5 w-5" />
                Kirim Cerita
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              {photoFile ? (
                <div className="space-y-3 rounded-2xl border border-border bg-muted/30 p-4 text-center">
                  {photoFile.previewUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={photoFile.previewUrl}
                      alt="Pratinjau tugas"
                      className="mx-auto max-h-64 rounded-xl object-contain"
                    />
                  ) : null}
                  <p className="truncate text-xs font-semibold">{photoFile.name}</p>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setPhotoFile(null)}
                  >
                    <Trash2 className="mr-1.5 h-3.5 w-3.5" />
                    Ganti Foto
                  </Button>
                </div>
              ) : (
                <label className="flex cursor-pointer flex-col items-center justify-center rounded-[20px] border-2 border-dashed border-primary/40 bg-accent/35 p-8 text-center transition hover:border-primary sm:p-10">
                  <Camera className="mb-3 h-12 w-12 text-primary" />
                  <span className="font-display text-base font-semibold">
                    Ketuk untuk Ambil / Pilih Foto
                  </span>
                  <span className="mt-1 text-xs text-muted-foreground">
                    JPG / PNG / PDF maks. 10 MB
                  </span>
                  <input
                    type="file"
                    accept="image/*,application/pdf"
                    capture="environment"
                    className="hidden"
                    onChange={handleFileChange}
                  />
                </label>
              )}
              <Button
                size="lg"
                className="min-h-[52px] w-full rounded-2xl text-base font-semibold"
                onClick={handleSubmitPhoto}
              >
                Kirim Foto Tugas
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      <AlertDialog open={confirmIncompleteOpen} onOpenChange={setConfirmIncompleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Masih ada soal yang belum dijawab</AlertDialogTitle>
            <AlertDialogDescription>
              Kamu baru menjawab {answeredCount} dari {totalQuestions} soal. Yakin mau kirim sekarang?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Lanjut Jawab</AlertDialogCancel>
            <AlertDialogAction onClick={finalizeQuiz}>Tetap Kirim</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
