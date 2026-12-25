"use client";

import Link from "next/link";
import { Award, BookOpen, Calendar, CheckCircle2, Sparkles } from "lucide-react";
import { useDemoStore } from "@/context/demo-store";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

export default function StudentHomePage() {
  const { students, activeStudentId, groups, assignments, submissions, badges, sessions } =
    useDemoStore();
  const student = students.find((s) => s.id === activeStudentId) ?? students[0];
  const myBadges = badges.filter((b) => b.studentId === student.id);

  // Filter rombel & tugas secara dinamis berdasarkan siswa aktif
  const myGroupIds = new Set(
    groups.filter((g) => g.studentIds.includes(student.id)).map((g) => g.id)
  );
  const mySessions = sessions
    .filter((s) => s.studentIds.includes(student.id) && s.status !== "cancelled" && s.status !== "completed")
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  const nextSession = mySessions[0];
  mySessions.forEach((s) => myGroupIds.add(s.classGroupId));

  const myTasks =
    myGroupIds.size > 0
      ? assignments.filter((a) => myGroupIds.has(a.classGroupId))
      : assignments.filter((a) => a.branchId === student.branchId);

  return (
    <div className="space-y-5 sm:space-y-6">
      <Card className="overflow-hidden rounded-[12px] border border-primary bg-primary py-0 text-primary-foreground">
        <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div className="min-w-0 space-y-1">
            <h1 className="text-2xl font-semibold sm:text-3xl">
              Hai, {student.nickname}!
            </h1>
            <p className="text-sm text-primary-foreground/85">{student.levelName}</p>
          </div>
          <Link
            href="/student/badges"
            className="flex shrink-0 items-center justify-center gap-2.5 self-start rounded-[10px] border border-white/25 bg-card px-4 py-2.5 text-foreground transition hover:bg-subtle sm:self-auto"
          >
            <Award className="h-5 w-5 text-status-warn" />
            <span className="text-sm font-semibold tabular-nums">{myBadges.length} Bintangku</span>
          </Link>
        </CardContent>
      </Card>

      {nextSession ? (
        <Card className="py-0">
          <CardContent className="flex items-center gap-3.5 p-4 sm:gap-4 sm:p-5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[10px] bg-status-info/10 text-status-info">
              <Calendar className="h-6 w-6" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-muted-foreground">Kelas Berikutnya</p>
              <p className="truncate font-display text-base font-semibold">
                {nextSession.classGroupName}
              </p>
              <p className="text-xs text-muted-foreground tabular-nums">
                {nextSession.dateStr} · {nextSession.timeRange} · {nextSession.roomName}
              </p>
            </div>
          </CardContent>
        </Card>
      ) : null}

      <div className="space-y-3">
        <h2 className="flex items-center gap-2 font-display text-lg font-semibold">
          <BookOpen className="h-5 w-5 shrink-0 text-primary" />
          <span>Tugas Seru Kamu ({myTasks.length})</span>
        </h2>

        {myTasks.length === 0 ? (
          <EmptyState
            icon={BookOpen}
            title="Semua tugas sudah beres!"
            description="Belum ada tugas baru untukmu saat ini. Terus rajin belajar ya!"
          />
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
            {myTasks.map((task) => {
              const sub = submissions.find(
                (s) => s.assignmentId === task.id && s.studentId === student.id
              );
              const typeLabel =
                task.type === "multiple_choice"
                  ? "Kuis Pilihan"
                  : task.type === "short_essay"
                    ? "Cerita Singkat"
                    : "Foto Tugas";

              return (
                <Link key={task.id} href={`/student/tasks/${task.id}`} className="block h-full">
                  <Card className="h-full rounded-[20px] border-2 py-0 transition hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-md">
                    <CardContent className="flex h-full flex-col gap-2.5 p-4 sm:p-5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <Badge
                          variant="secondary"
                          className="bg-accent text-xs font-semibold text-accent-foreground"
                        >
                          {typeLabel}
                        </Badge>
                        {sub?.status === "graded" ? (
                          <Badge
                            variant="secondary"
                            className="bg-emerald-500/15 text-xs font-semibold text-emerald-800 dark:text-emerald-200"
                          >
                            <CheckCircle2 className="mr-1 h-3.5 w-3.5" />
                            Skor {sub.score}
                          </Badge>
                        ) : sub?.status === "submitted" ? (
                          <Badge
                            variant="secondary"
                            className="bg-amber-500/15 text-xs font-semibold text-amber-800 dark:text-amber-200"
                          >
                            Terkirim
                          </Badge>
                        ) : null}
                      </div>
                      <h3 className="font-display text-base font-semibold leading-snug sm:text-lg">
                        {task.title}
                      </h3>
                      <p className="line-clamp-2 text-xs text-muted-foreground">
                        {task.instructions}
                      </p>
                    </CardContent>
                  </Card>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
