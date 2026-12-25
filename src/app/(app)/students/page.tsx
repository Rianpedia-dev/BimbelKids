"use client";

import * as React from "react";
import Link from "next/link";
import { AlertCircle, ArrowRight, Search } from "lucide-react";
import { useDemoStore } from "@/context/demo-store";
import { ENROLLMENT_STATUS_META } from "@/lib/status-maps";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { UserAvatar } from "@/components/shared/user-avatar";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";

export default function StudentsPage() {
  const { activeBranch, students, enrollments, parents } = useDemoStore();
  const [query, setQuery] = React.useState("");
  const [filter, setFilter] = React.useState<"all" | "low_quota" | "at_risk">("all");

  const branchStudents = students.filter((s) => s.branchId === activeBranch.id);
  const filtered = branchStudents.filter((s) => {
    const matchesQuery =
      !query.trim() ||
      s.fullName.toLowerCase().includes(query.toLowerCase()) ||
      s.studentCode.toLowerCase().includes(query.toLowerCase()) ||
      s.levelName.toLowerCase().includes(query.toLowerCase());
    if (!matchesQuery) return false;
    const enr = enrollments.find((e) => e.studentId === s.id);
    if (filter === "low_quota") return (enr?.remainingSessions ?? 0) <= 2;
    if (filter === "at_risk") return s.churnRisk?.level === "high" || s.churnRisk?.level === "medium";
    return true;
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Siswa"
        description={`${branchStudents.length} siswa di ${activeBranch.name}`}
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Cari nama, kode siswa, atau level..."
            className="h-10 pl-9"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {[
            { id: "all", label: "Semua" },
            { id: "low_quota", label: "Kuota ≤ 2 Sesi" },
            { id: "at_risk", label: "Risiko Churn" },
          ].map((tab) => (
            <Button
              key={tab.id}
              type="button"
              size="sm"
              variant={filter === tab.id ? "default" : "outline"}
              className="rounded-full"
              onClick={() => setFilter(tab.id as typeof filter)}
            >
              {tab.label}
            </Button>
          ))}
        </div>
      </div>

      {/* Mobile & iPad Portrait Card List */}
      <div className="grid gap-3 md:grid-cols-2 lg:hidden">
        {filtered.map((student) => {
          const parent = parents.find((p) => p.id === student.parentId);
          const enr = enrollments.find((e) => e.studentId === student.id);
          const pct = enr ? Math.round((enr.remainingSessions / Math.max(1, enr.totalSessions)) * 100) : 0;
          return (
            <Card key={student.id} className="py-0">
              <CardContent className="space-y-3 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <UserAvatar name={student.fullName} />
                    <div className="min-w-0">
                      <p className="truncate font-semibold">{student.fullName}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {student.studentCode} · {student.levelName}
                      </p>
                    </div>
                  </div>
                  {enr ? <StatusBadge meta={ENROLLMENT_STATUS_META[enr.status]} /> : null}
                </div>
                {enr ? (
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className={enr.remainingSessions <= 2 ? "font-semibold text-amber-700" : "font-medium"}>
                        Sisa {enr.remainingSessions}/{enr.totalSessions} sesi
                      </span>
                      <span className="text-muted-foreground">sd {enr.validUntil}</span>
                    </div>
                    <Progress value={pct} className="h-1.5" />
                  </div>
                ) : null}
                <div className="flex items-center justify-between border-t pt-2.5 text-xs">
                  <span className="truncate text-muted-foreground">{parent?.fullName}</span>
                  <Link
                    href={`/students/${student.id}`}
                    className={cn(buttonVariants({ variant: "link", size: "xs" }), "px-0 font-semibold")}
                  >
                    Buka <ArrowRight className="ml-1 h-3.5 w-3.5" />
                  </Link>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Desktop Table */}
      <Card className="hidden overflow-hidden py-0 shadow-xs lg:block">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50">
                <TableHead className="px-4">Siswa</TableHead>
                <TableHead className="px-4">Orang Tua / Wali</TableHead>
                <TableHead className="px-4">Paket & Sisa Kuota</TableHead>
                <TableHead className="px-4">Status</TableHead>
                <TableHead className="px-4 text-right">Detail</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((student) => {
                const parent = parents.find((p) => p.id === student.parentId);
                const enr = enrollments.find((e) => e.studentId === student.id);
                const pct = enr ? Math.round((enr.remainingSessions / Math.max(1, enr.totalSessions)) * 100) : 0;
                const low = (enr?.remainingSessions ?? 0) <= 2;
                return (
                  <TableRow key={student.id}>
                    <TableCell className="px-4 py-3.5">
                      <div className="flex items-center gap-3">
                        <UserAvatar name={student.fullName} />
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="font-semibold">{student.fullName}</span>
                            {student.allergyNotes ? (
                              <span title={student.allergyNotes} className="text-amber-600">
                                <AlertCircle className="h-3.5 w-3.5" />
                              </span>
                            ) : null}
                          </div>
                          <p className="text-xs text-muted-foreground">
                            <span className="font-mono">{student.studentCode}</span> · {student.levelName}
                          </p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="px-4 text-xs">
                      <p className="font-medium text-foreground">{parent?.fullName ?? "-"}</p>
                      <p className="text-muted-foreground">{parent?.phoneWa}</p>
                    </TableCell>
                    <TableCell className="px-4">
                      {enr ? (
                        <div className="w-44 space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className={low ? "font-semibold text-amber-700" : "font-medium"}>
                              {enr.remainingSessions}/{enr.totalSessions} sesi
                            </span>
                            <span className="text-[11px] text-muted-foreground">sd {enr.validUntil}</span>
                          </div>
                          <Progress value={pct} className="h-1.5" />
                        </div>
                      ) : (
                        <span className="text-xs text-muted-foreground">-</span>
                      )}
                    </TableCell>
                    <TableCell className="px-4">
                      <div className="flex flex-wrap gap-1.5">
                        {enr ? <StatusBadge meta={ENROLLMENT_STATUS_META[enr.status]} /> : null}
                        {student.churnRisk?.level === "high" ? (
                          <StatusBadge label="Risiko Churn" tone="danger" />
                        ) : null}
                      </div>
                    </TableCell>
                    <TableCell className="px-4 text-right">
                      <Link
                        href={`/students/${student.id}`}
                        className={cn(buttonVariants({ variant: "link", size: "xs" }), "px-0 font-semibold")}
                      >
                        Buka <ArrowRight className="ml-1 h-3.5 w-3.5" />
                      </Link>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
