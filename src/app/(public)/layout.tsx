"use client";

import * as React from "react";
import Link from "next/link";
import { Menu, Sparkles } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

const PUBLIC_LINKS = [
  { href: "/program", label: "Program" },
  { href: "/kebijakan-privasi", label: "Privasi Anak" },
  { href: "/kiosk/kemang", label: "Demo Kiosk" },
];

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  const [menuOpen, setMenuOpen] = React.useState(false);

  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-background text-foreground">
      {/* Editorial announcement strip */}
      <div className="bg-primary px-3 py-1.5 text-center text-[11px] leading-snug font-medium text-primary-foreground sm:px-4">
        <span className="inline-flex flex-wrap items-center justify-center gap-x-1.5 gap-y-0.5">
          <Sparkles className="h-3 w-3 shrink-0" />
          <span>Semester Baru 2027 — Potongan Rp 100.000 dengan kode</span>
          <strong className="font-mono underline underline-offset-2">EARLY2027</strong>
        </span>
      </div>

      {/* Navigation bar (solid hairline, no heavy blur) */}
      <header className="sticky top-0 z-30 border-b border-border bg-card">
        <div className="mx-auto flex h-14 max-w-[1280px] items-center justify-between gap-2 px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] bg-primary text-primary-foreground">
              <Sparkles className="h-4 w-4" />
            </div>
            <span className="text-base font-semibold tracking-tight text-foreground">
              BimbelKids OS
            </span>
          </Link>

          <nav className="hidden items-center gap-6 md:flex">
            {PUBLIC_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="text-[13px] font-medium text-muted-foreground transition hover:text-foreground"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <Link
              href="/sign-in"
              className={cn(
                buttonVariants({ variant: "ghost", size: "sm" }),
                "hidden text-[13px] font-medium sm:inline-flex"
              )}
            >
              Masuk
            </Link>
            <Link
              href="/trial"
              className={cn(buttonVariants({ size: "sm" }), "h-9 px-4 text-[13px] font-semibold")}
            >
              Daftar Trial
            </Link>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="md:hidden"
              aria-label="Buka menu"
              onClick={() => setMenuOpen(true)}
            >
              <Menu className="h-5 w-5" />
            </Button>
          </div>
        </div>
      </header>

      <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
        <SheetContent side="right" className="w-72 max-w-[85vw]">
          <SheetHeader>
            <SheetTitle className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-[8px] bg-primary text-primary-foreground">
                <Sparkles className="h-4 w-4" />
              </span>
              BimbelKids OS
            </SheetTitle>
          </SheetHeader>
          <Separator className="my-2" />
          <div className="flex flex-col gap-1 px-4">
            {PUBLIC_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                className={cn(buttonVariants({ variant: "ghost" }), "min-h-[44px] justify-start text-sm")}
              >
                {item.label}
              </Link>
            ))}
            <Separator className="my-2" />
            <Link
              href="/sign-in"
              onClick={() => setMenuOpen(false)}
              className={cn(buttonVariants({ variant: "outline" }), "min-h-[44px] w-full")}
            >
              Masuk
            </Link>
            <Link
              href="/trial"
              onClick={() => setMenuOpen(false)}
              className={cn(buttonVariants({ variant: "default" }), "min-h-[44px] w-full")}
            >
              Daftar Trial Gratis
            </Link>
          </div>
        </SheetContent>
      </Sheet>

      <main className="min-w-0 flex-1">{children}</main>

      <footer className="border-t border-border bg-subtle text-foreground">
        <div className="mx-auto flex max-w-[1280px] flex-col items-center justify-between gap-4 px-4 py-10 text-center text-sm text-muted-foreground sm:flex-row sm:px-6 sm:text-left">
          <div className="flex items-center gap-2.5">
            <span className="flex h-7 w-7 items-center justify-center rounded-[6px] bg-primary text-primary-foreground">
              <Sparkles className="h-3.5 w-3.5" />
            </span>
            <p className="text-xs sm:text-sm">
              © 2026 <strong className="text-foreground">BimbelKids OS</strong>. Sistem operasional bimbel anak.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-5 text-xs font-medium">
            <Link href="/program" className="hover:text-foreground">
              Program
            </Link>
            <Link href="/kebijakan-privasi" className="hover:text-foreground">
              Kebijakan Privasi (UU PDP)
            </Link>
            <Link href="/dashboard" className="text-primary hover:underline">
              Masuk Demo Admin
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
