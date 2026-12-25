import Link from "next/link";
import { ArrowRight, Users } from "lucide-react";
import { INITIAL_LEVELS, INITIAL_PROGRAMS } from "@/data/mock-db";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";

export default function ProgramCatalogPage() {
  return (
    <div className="mx-auto max-w-[1280px] px-4 py-10 sm:px-6 sm:py-12">
      <div className="mb-8 flex flex-col gap-4 sm:mb-10 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Program & Jenjang Belajar</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Kurikulum bertahap sesuai usia anak dari PAUD/TK hingga SMP dengan rasio kelas kecil.
          </p>
        </div>
        <Link
          href="/trial"
          className={cn(buttonVariants({ size: "lg" }), "min-h-[44px] w-full font-semibold sm:w-auto")}
        >
          Jadwalkan Trial Gratis
          <ArrowRight className="ml-1.5 h-4 w-4" />
        </Link>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        {INITIAL_PROGRAMS.map((program) => {
          const levels = INITIAL_LEVELS.filter((l) => l.programId === program.id);
          return (
            <Card key={program.id} className="shadow-xs">
              <CardHeader>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1 space-y-1">
                    <CardTitle className="font-display text-xl font-bold">{program.name}</CardTitle>
                    <CardDescription>{program.shortDesc}</CardDescription>
                  </div>
                  <Badge variant="secondary" className="shrink-0 bg-primary/10 text-primary">
                    <Users className="mr-1 h-3.5 w-3.5" />
                    {program.ageMin}–{program.ageMax} thn
                  </Badge>
                </div>
              </CardHeader>
              {levels.length > 0 ? (
                <CardContent className="space-y-2.5 pt-0">
                  <Separator className="mb-3" />
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Tahapan Level
                  </p>
                  {levels.map((lv) => (
                    <div key={lv.id} className="rounded-xl bg-muted/50 px-3.5 py-2.5 text-sm">
                      <span className="font-semibold">{lv.name}</span>
                      <p className="text-xs text-muted-foreground">{lv.competencySummary}</p>
                    </div>
                  ))}
                </CardContent>
              ) : null}
            </Card>
          );
        })}
      </div>
    </div>
  );
}
