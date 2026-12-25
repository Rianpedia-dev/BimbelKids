"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Command } from "cmdk";
import {
  BookOpen,
  Calendar,
  FileText,
  GraduationCap,
  LayoutDashboard,
  QrCode,
  Receipt,
  Search,
  Settings,
  UserPlus,
  Users,
} from "lucide-react";
import { useDemoStore } from "@/context/demo-store";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export function CommandPalette() {
  const [open, setOpen] = React.useState(false);
  const router = useRouter();
  const { students, invoices, activeBranch } = useDemoStore();

  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const go = (href: string) => {
    setOpen(false);
    router.push(href);
  };

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="icon"
        aria-label="Cari siswa atau menu"
        onClick={() => setOpen(true)}
        className="md:hidden"
      >
        <Search className="h-4 w-4" />
      </Button>

      <Button
        type="button"
        variant="outline"
        onClick={() => setOpen(true)}
        className="hidden h-9 w-56 justify-start gap-2 bg-muted/40 text-xs font-normal text-muted-foreground hover:bg-muted md:inline-flex"
      >
        <Search className="h-3.5 w-3.5" />
        <span className="flex-1 text-left">Cari siswa, menu...</span>
        <kbd className="rounded border bg-background px-1.5 py-0.5 font-mono text-[10px]">
          Ctrl K
        </kbd>
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="overflow-hidden p-0 sm:max-w-lg" showCloseButton={false}>
          <DialogHeader className="sr-only">
            <DialogTitle>Pencarian Cepat</DialogTitle>
          </DialogHeader>
          <Command label="Command Menu">
            <div className="flex items-center border-b px-3">
              <Search className="mr-2 h-4 w-4 shrink-0 text-muted-foreground" />
              <Command.Input
                autoFocus
                placeholder="Ketik nama siswa, invoice, atau halaman..."
                className="h-12 w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
              />
            </div>
            <Command.List className="max-h-80 overflow-y-auto p-2 text-sm">
              <Command.Empty className="py-6 text-center text-xs text-muted-foreground">
                Tidak ada hasil yang cocok.
              </Command.Empty>
              <Command.Group
                heading="Navigasi Cepat"
                className="px-1 py-1 text-[11px] font-medium text-muted-foreground"
              >
                {[
                  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
                  { label: "Lead & Trial", href: "/leads", icon: UserPlus },
                  { label: "Siswa & Kuota", href: "/students", icon: GraduationCap },
                  { label: "Jadwal & Reschedule", href: "/schedules", icon: Calendar },
                  { label: "Materi & Tugas", href: "/learning", icon: BookOpen },
                  { label: "Billing & Invoice", href: "/billing", icon: Receipt },
                  { label: "Rapor & Retensi", href: "/reports", icon: FileText },
                  { label: "Pengaturan", href: "/settings", icon: Settings },
                  {
                    label: `Buka Kiosk (${activeBranch.code})`,
                    href: `/kiosk/${activeBranch.slug}`,
                    icon: QrCode,
                  },
                ].map((item) => (
                  <Command.Item
                    key={item.href}
                    value={item.label}
                    onSelect={() => go(item.href)}
                    className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2.5 text-foreground aria-selected:bg-muted"
                  >
                    <item.icon className="h-4 w-4 text-muted-foreground" />
                    <span>{item.label}</span>
                  </Command.Item>
                ))}
              </Command.Group>
              <Command.Group
                heading="Siswa"
                className="mt-1 px-1 py-1 text-[11px] font-medium text-muted-foreground"
              >
                {students.map((s) => (
                  <Command.Item
                    key={s.id}
                    value={`${s.fullName} ${s.nickname} ${s.studentCode}`}
                    onSelect={() => go(`/students/${s.id}`)}
                    className="flex cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-foreground aria-selected:bg-muted"
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <Users className="h-3.5 w-3.5 shrink-0 text-primary" />
                      <span className="truncate">{s.fullName}</span>
                    </span>
                    <span className="shrink-0 font-mono text-[11px] text-muted-foreground">
                      {s.studentCode}
                    </span>
                  </Command.Item>
                ))}
              </Command.Group>
              <Command.Group
                heading="Invoice"
                className="mt-1 px-1 py-1 text-[11px] font-medium text-muted-foreground"
              >
                {invoices.slice(0, 5).map((inv) => (
                  <Command.Item
                    key={inv.id}
                    value={inv.invoiceNumber}
                    onSelect={() => go(`/billing/${inv.id}`)}
                    className="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 font-mono text-xs text-foreground aria-selected:bg-muted"
                  >
                    <Receipt className="h-3.5 w-3.5 text-amber-600" />
                    {inv.invoiceNumber}
                  </Command.Item>
                ))}
              </Command.Group>
            </Command.List>
          </Command>
        </DialogContent>
      </Dialog>
    </>
  );
}
