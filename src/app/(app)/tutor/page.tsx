"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CalendarClock,
  CheckSquare,
  ClipboardCheck,
  ShieldCheck,
} from "lucide-react";
import { useDemoStore } from "@/context/demo-store";
import { SESSION_STATUS_META } from "@/lib/status-maps";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { ResponsiveTabsList } from "@/components/shared/responsive-tabs-list";
import { StatusBadge } from "@/components/shared/status-badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsTrigger } from "@/components/ui/tabs";
import type { ClassSession } from "@/types/domain";

export default function TutorHomePage() {
  const { sessions, staff, activeTutorId, submissions, materials } = useDemoStore();
  const activeTutor = staff.find((s) => s.id === activeTutorId);
  const tutorName = activeTutor?.nickname ?? "Kak Rina";

  const mySessions = sessions.filter((s) => s.tutorId === activeTutorId);
  const upcomingSessions = mySessions.filter(
    (s) => s.status === "scheduled" || s.status === "in_progress" || s.status === "makeup"
  );
  const completedSessions = mySessions.filter(
    (s) => s.status === "completed" || s.status === "cancelled"
  );
  const ungradedCount = submissions.filter((s) => s.status === "submitted").length;

  const renderSessionGrid = (list: ClassSession[], emptyTitle: string, emptyDesc: string) => {
    if (list.length === 0) {
      return <EmptyState icon={CalendarClock} title={emptyTitle} description={emptyDesc} />;
    }
    return (
      <div className="grid grid-cols-1 items-stretch gap-3 md:grid-cols-2 xl:grid-cols-3">
        {list.map((ses) => (
          <Link key={ses.id} href={`/tutor/sessions/${ses.id}`} className="block h-full">
            <Card className="h-full py-0 transition hover:border-primary/40 hover:shadow-md">
              <CardContent className="flex h-full items-center justify-between gap-3 p-4 sm:p-5">
                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-display text-sm font-semibold sm:text-base">
                      {ses.classGroupName}
                    </p>
                    <StatusBadge meta={SESSION_STATUS_META[ses.status]} />
                    {ses.originalTutorName ? <StatusBadge label="Pengganti" tone="warning" /> : null}
                  </div>
                  <p className="text-xs text-muted-foreground tabular-nums">
                    {ses.dateStr} · {ses.timeRange} · {ses.roomName} · {ses.studentIds.length} siswa
                  </p>
                  <p className="line-clamp-2 text-xs text-muted-foreground">{ses.topicSummary}</p>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" />
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    );
  };

  return (
    <div className="space-y-4">
      <PageHeader
        className="mb-0"
        title={`Halo, ${tutorName}`}
        badge={
          <span className="text-xs font-medium text-muted-foreground tabular-nums">
            {upcomingSessions.length} kelas aktif
          </span>
        }
      />

      <div className="space-y-3">
        <Tabs defaultValue="upcoming" className="space-y-3">
          <ResponsiveTabsList>
            <TabsTrigger value="upcoming">Mendatang ({upcomingSessions.length})</TabsTrigger>
            <TabsTrigger value="completed">Selesai ({completedSessions.length})</TabsTrigger>
          </ResponsiveTabsList>

          <TabsContent value="upcoming">
            {renderSessionGrid(
              upcomingSessions,
              "Tidak ada sesi aktif",
              "Belum ada jadwal kelas mendatang yang ditugaskan untuk Anda."
            )}
          </TabsContent>
          <TabsContent value="completed">
            {renderSessionGrid(
              completedSessions,
              "Belum ada sesi selesai",
              "Riwayat kelas yang sudah berlangsung akan muncul di sini."
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
