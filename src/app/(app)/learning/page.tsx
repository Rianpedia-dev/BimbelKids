"use client";

import Link from "next/link";
import { FileText, Plus, Video } from "lucide-react";
import { toast } from "sonner";
import { useDemoStore } from "@/context/demo-store";
import { PageHeader } from "@/components/shared/page-header";
import { ResponsiveTabsList } from "@/components/shared/responsive-tabs-list";
import { StatusBadge } from "@/components/shared/status-badge";
import { ASSIGNMENT_TYPE_LABEL } from "@/lib/status-maps";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

export default function LearningPage() {
  const { materials, assignments, submissions } = useDemoStore();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Materi & Tugas"
        actions={
          <Link href="/tutor/materials" className={cn(buttonVariants({ size: "sm" }), "h-9")}>
            <Plus className="mr-1.5 h-3.5 w-3.5" /> Tambah Materi
          </Link>
        }
      />

      <Tabs defaultValue="materials" className="space-y-4">
        <ResponsiveTabsList>
          <TabsTrigger value="materials">Materi & LKPD ({materials.length})</TabsTrigger>
          <TabsTrigger value="assignments">Tugas & Kuis ({assignments.length})</TabsTrigger>
        </ResponsiveTabsList>

        <TabsContent value="materials" className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {materials.map((m) => (
            <Card key={m.id} className="shadow-xs">
              <CardHeader className="pb-2">
                <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  {m.format === "Video Link" ? <Video className="h-5 w-5" /> : <FileText className="h-5 w-5" />}
                </div>
                <CardTitle className="text-base">{m.title}</CardTitle>
                <CardDescription>{m.levelName} · Pertemuan {m.sessionOrder}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                <p className="text-muted-foreground">{m.description}</p>
                <Separator />
                <div className="flex items-center justify-between">
                  <StatusBadge label={`${m.format} · ${m.sizeLabel}`} tone="info" />
                  <Button size="xs" variant="outline" onClick={() => toast.info("Membuka pratinjau materi.")}>
                    Pratinjau
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </TabsContent>

        <TabsContent value="assignments" className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {assignments.map((asg) => {
            const subCount = submissions.filter((s) => s.assignmentId === asg.id).length;
            return (
              <Card key={asg.id} className="py-0">
                <CardContent className="flex h-full flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold">{asg.title}</span>
                      <StatusBadge label={ASSIGNMENT_TYPE_LABEL[asg.type]} tone="accent" />
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {asg.classGroupName} · Oleh {asg.createdByName} · {subCount} pengumpulan
                    </p>
                  </div>
                  <Link href="/tutor/grading" className={cn(buttonVariants({ variant: "outline", size: "sm" }), "w-full sm:w-auto")}>
                    Buka Panel Koreksi
                  </Link>
                </CardContent>
              </Card>
            );
          })}
        </TabsContent>
      </Tabs>
    </div>
  );
}
