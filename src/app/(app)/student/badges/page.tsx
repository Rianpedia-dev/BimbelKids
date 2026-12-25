"use client";

import Link from "next/link";
import { Award } from "lucide-react";
import { useDemoStore } from "@/context/demo-store";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

export default function StudentBadgesPage() {
  const { students, activeStudentId, badges } = useDemoStore();
  const student = students.find((s) => s.id === activeStudentId) ?? students[0];
  const myBadges = badges.filter((b) => b.studentId === student.id);

  const colorMap = {
    amber: "border-status-warn/30 bg-status-warn/10 text-foreground",
    teal: "border-status-info/30 bg-status-info/10 text-foreground",
    emerald: "border-status-ok/30 bg-status-ok/10 text-foreground",
    sky: "border-status-info/30 bg-status-info/10 text-foreground",
    rose: "border-status-danger/30 bg-status-danger/10 text-foreground",
  };

  return (
    <div className="space-y-4">
      <PageHeader className="mb-0" title="Bintangku" />

      {myBadges.length === 0 ? (
        <EmptyState
          icon={Award}
          title="Belum ada bintang"
          description="Rajin hadir dan kerjakan tugas seru untuk mengumpulkan bintang pertamamu!"
        />
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
          {myBadges.map((b) => (
            <Card
              key={b.id}
              className={`rounded-[20px] border-2 py-0 text-center ${colorMap[b.color]}`}
            >
              <CardContent className="flex h-full flex-col items-center justify-between gap-2 p-4 sm:p-5">
                <div className="flex flex-col items-center">
                  <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-white/85 shadow-xs sm:h-16 sm:w-16 dark:bg-white/15">
                    <Award className="h-7 w-7 text-amber-500 sm:h-9 sm:w-9" />
                  </div>
                  <h2 className="font-display text-sm font-semibold leading-snug sm:text-base">
                    {b.title}
                  </h2>
                  <p className="mt-1 line-clamp-3 text-[11px] opacity-85 sm:text-xs">
                    {b.description}
                  </p>
                </div>
                <Badge
                  variant="secondary"
                  className="mt-1 bg-white/75 text-[10px] font-semibold text-inherit tabular-nums sm:text-[11px] dark:bg-white/15"
                >
                  {b.awardedAt}
                </Badge>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
