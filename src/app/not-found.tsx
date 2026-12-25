import Link from "next/link";
import { Compass } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export default function NotFound() {
  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-12">
      <Card className="w-full max-w-md py-0 text-center">
        <CardContent className="space-y-4 p-8">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <Compass className="h-8 w-8" />
          </div>
          <div className="space-y-1.5">
            <h1 className="text-3xl font-bold tracking-tight">Halaman Tidak Ditemukan</h1>
            <p className="text-sm text-muted-foreground">
              Maaf, halaman yang kamu cari tidak tersedia atau telah dipindahkan.
            </p>
          </div>
          <div className="flex flex-col justify-center gap-2 sm:flex-row">
            <Link href="/dashboard" className={cn(buttonVariants({ size: "lg" }), "min-h-[44px]")}>
              Ke Dashboard
            </Link>
            <Link
              href="/"
              className={cn(buttonVariants({ variant: "outline", size: "lg" }), "min-h-[44px]")}
            >
              Beranda
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
