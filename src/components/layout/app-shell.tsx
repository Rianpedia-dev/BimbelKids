"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTheme } from "@/components/providers/theme-provider";
import {
  Award,
  BookOpen,
  Calendar,
  CheckSquare,
  ClipboardCheck,
  FileText,
  GraduationCap,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  QrCode,
  Receipt,
  Settings,
  ShieldCheck,
  Sparkles,
  Sun,
  TrendingDown,
  UserPlus,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useDemoStore } from "@/context/demo-store";
import { BranchSwitcher } from "@/components/layout/branch-switcher";
import { RoleSwitcher } from "@/components/layout/role-switcher";
import { CommandPalette } from "@/components/layout/command-palette";
import { UserAvatar } from "@/components/shared/user-avatar";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

interface NavItem {
  label: string;
  shortLabel?: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
  matchPrefix?: string;
  exact?: boolean;
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { theme, setTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const {
    activeBranch,
    dlq,
    reschedules,
    creditNotes,
    activeChildId,
    setActiveChildId,
    students,
    parents,
    staff,
    sessions,
    submissions,
    badges,
    invoices,
    activeParentId,
    activeTutorId,
    activeStudentId,
  } = useDemoStore();

  const isTutorRoute = pathname === "/tutor" || pathname.startsWith("/tutor/");
  const isParentRoute = pathname === "/parent" || pathname.startsWith("/parent/");
  const isStudentRoute = pathname === "/student" || pathname.startsWith("/student/");
  const portalKind: "admin" | "tutor" | "parent" | "student" = isTutorRoute
    ? "tutor"
    : isParentRoute
      ? "parent"
      : isStudentRoute
        ? "student"
        : "admin";

  const pendingReschedules = reschedules.filter((r) => r.status === "pending_approval").length;
  const openDlq = dlq.filter((d) => !d.resolvedAt).length;
  const pendingCn = creditNotes.filter((c) => c.status === "pending_approval").length;

  // Tutor context
  const activeTutor = staff.find((s) => s.id === activeTutorId);
  const tutorDisplayName = activeTutor?.nickname ?? "Kak Rina";
  const ungradedCount = submissions.filter((s) => s.status === "submitted").length;
  const firstTutorSession = sessions.find((s) => s.tutorId === activeTutorId);

  // Parent context
  const parentChildren = students.filter((s) => s.parentId === activeParentId);
  const activeParentProfile = parents.find((p) => p.id === activeParentId);
  const activeChildProfile =
    parentChildren.find((c) => c.id === activeChildId) ?? parentChildren[0] ?? students[0];
  const parentPendingInvoices = invoices.filter(
    (i) => i.parentId === activeParentId && (i.status === "pending" || i.status === "expired")
  ).length;
  const childDetailHref = activeChildProfile
    ? `/parent/children/${activeChildProfile.id}`
    : "/parent/consents";

  // Student context
  const activeStudent = students.find((s) => s.id === activeStudentId) ?? students[0];
  const studentBadgesCount = badges.filter((b) => b.studentId === activeStudent?.id).length;

  const isNavItemActive = (item: NavItem) => {
    if (item.exact) return pathname === item.href;
    if (item.matchPrefix) return pathname.startsWith(item.matchPrefix);
    if (item.href === "/reports" && pathname.startsWith("/reports/retention")) return false;
    return pathname === item.href || pathname.startsWith(`${item.href}/`);
  };

  // Konfigurasi Sidebar & Bottom Nav per portal
  const portalMeta = {
    admin: {
      homeHref: "/dashboard",
      title: "BimbelKids OS",
      subtitle: activeBranch.code,
      nav: [
        { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard, exact: true },
        { label: "Pendaftar", href: "/leads", icon: UserPlus },
        { label: "Siswa", href: "/students", icon: GraduationCap },
        { label: "Jadwal", href: "/schedules", icon: Calendar, badge: pendingReschedules || undefined },
        { label: "Absensi", href: "/attendance", icon: CheckSquare },
        { label: "Materi", href: "/learning", icon: BookOpen },
        { label: "Tagihan", href: "/billing", icon: Receipt, badge: pendingCn || undefined },
        { label: "Rapor", href: "/reports", icon: FileText },
        { label: "Retensi", href: "/reports/retention", icon: TrendingDown },
        { label: "Pengaturan", href: "/settings", icon: Settings, badge: openDlq || undefined },
      ] as NavItem[],
      bottomNav: [] as NavItem[],
      showKioskFooter: true,
      mainMaxW: "max-w-[1440px]",
    },
    tutor: {
      homeHref: "/tutor",
      title: "Portal Tentor",
      subtitle: tutorDisplayName,
      nav: [
        { label: "Hari Ini", href: "/tutor", icon: Home, exact: true },
        ...(firstTutorSession
          ? [
              {
                label: "Absensi",
                href: `/tutor/sessions/${firstTutorSession.id}`,
                icon: CheckSquare,
                matchPrefix: "/tutor/sessions/",
              } as NavItem,
            ]
          : []),
        {
          label: "Tugas",
          href: "/tutor/grading",
          icon: ClipboardCheck,
          badge: ungradedCount || undefined,
        },
        { label: "Materi", href: "/tutor/materials", icon: BookOpen },
      ] as NavItem[],
      bottomNav: [
        { label: "Hari Ini", href: "/tutor", icon: Home, exact: true },
        ...(firstTutorSession
          ? [
              {
                label: "Absensi",
                href: `/tutor/sessions/${firstTutorSession.id}`,
                icon: CheckSquare,
                matchPrefix: "/tutor/sessions/",
              } as NavItem,
            ]
          : []),
        {
          label: "Tugas",
          href: "/tutor/grading",
          icon: ClipboardCheck,
          badge: ungradedCount || undefined,
        },
        { label: "Materi", href: "/tutor/materials", icon: BookOpen },
      ] as NavItem[],
      showKioskFooter: false,
      mainMaxW: "max-w-[1440px]",
    },
    parent: {
      homeHref: "/parent",
      title: "BimbelKids",
      subtitle: activeParentProfile?.fullName ?? "Orang Tua",
      nav: [
        { label: "Beranda", href: "/parent", icon: Home, exact: true },
        {
          label: "Profil Anak",
          shortLabel: "Anak",
          href: childDetailHref,
          icon: Users,
          matchPrefix: "/parent/children/",
        },
        { label: "Izin", href: "/parent/reschedule", icon: Calendar },
        {
          label: "Tagihan",
          href: "/parent/invoices",
          icon: Receipt,
          badge: parentPendingInvoices || undefined,
        },
        { label: "Rapor", href: "/parent/reports", icon: FileText },
        { label: "Privasi", href: "/parent/consents", icon: ShieldCheck },
      ] as NavItem[],
      bottomNav: [
        { label: "Beranda", href: "/parent", icon: Home, exact: true },
        {
          label: "Anak",
          href: childDetailHref,
          icon: Users,
          matchPrefix: "/parent/children/",
        },
        { label: "Izin", href: "/parent/reschedule", icon: Calendar },
        {
          label: "Tagihan",
          href: "/parent/invoices",
          icon: Receipt,
          badge: parentPendingInvoices || undefined,
        },
        { label: "Rapor", href: "/parent/reports", icon: FileText },
      ] as NavItem[],
      showKioskFooter: false,
      mainMaxW: "max-w-[1440px]",
    },
    student: {
      homeHref: "/student",
      title: `Halo, ${activeStudent?.nickname ?? "Siswa"}`,
      subtitle: "Belajar",
      nav: [
        { label: "Tugas", href: "/student", icon: BookOpen, exact: true },
        {
          label: "Bintangku",
          shortLabel: "Bintang",
          href: "/student/badges",
          icon: Award,
          badge: studentBadgesCount || undefined,
        },
      ] as NavItem[],
      bottomNav: [
        { label: "Tugas", href: "/student", icon: BookOpen, exact: true },
        {
          label: "Bintangku",
          shortLabel: "Bintang",
          href: "/student/badges",
          icon: Award,
          badge: studentBadgesCount || undefined,
        },
      ] as NavItem[],
      showKioskFooter: false,
      mainMaxW: "max-w-[1280px]",
    },
  }[portalKind];

  const renderChildPills = (fullWidth = false) =>
    parentChildren.length > 1 ? (
      <div
        role="group"
        aria-label="Pilih anak aktif"
        className={cn(
          "inline-flex rounded-full border border-border bg-muted/70 p-0.5",
          fullWidth && "w-full"
        )}
      >
        {parentChildren.map((child) => (
          <Button
            key={child.id}
            type="button"
            variant={activeChildId === child.id ? "default" : "ghost"}
            size="xs"
            onClick={() => setActiveChildId(child.id)}
            className={cn("h-7 rounded-full px-3 text-xs font-medium", fullWidth && "flex-1")}
          >
            {child.nickname}
          </Button>
        ))}
      </div>
    ) : activeChildProfile ? (
      <Badge variant="secondary" className="h-7 rounded-full px-3 text-xs font-medium">
        {activeChildProfile.nickname}
      </Badge>
    ) : null;

  const renderSidebarContext = () => {
    if (portalKind === "admin") {
      return <BranchSwitcher />;
    }
    if (portalKind === "tutor") {
      return (
        <div className="flex items-center gap-2.5 rounded-xl border border-border bg-card p-2.5">
          <UserAvatar name={tutorDisplayName} />
          <div className="min-w-0 leading-tight">
            <p className="truncate text-sm font-semibold">{tutorDisplayName}</p>
            <p className="truncate text-[11px] text-muted-foreground">
              Tentor · {activeBranch.name}
            </p>
          </div>
        </div>
      );
    }
    if (portalKind === "parent") {
      return (
        <div className="space-y-2 rounded-xl border border-border bg-card p-2.5">
          <div className="flex items-center gap-2">
            <UserAvatar name={activeParentProfile?.fullName ?? "Orang Tua"} className="h-7 w-7 text-[11px]" />
            <div className="min-w-0 leading-tight">
              <p className="truncate text-xs font-semibold">
                {activeParentProfile?.fullName ?? "Orang Tua"}
              </p>
              <p className="text-[10px] text-muted-foreground">
                {parentChildren.length > 1 ? "Pilih Anak Aktif" : "Anak Aktif"}
              </p>
            </div>
          </div>
          {renderChildPills(true)}
        </div>
      );
    }
    // student
    return (
      <div className="flex items-center gap-2.5 rounded-xl border border-border bg-card p-2.5">
        <UserAvatar name={activeStudent?.fullName ?? "Siswa"} />
        <div className="min-w-0 flex-1 leading-tight">
          <p className="truncate font-display text-sm font-semibold">
            {activeStudent?.nickname ?? "Siswa"}
          </p>
          <p className="truncate text-[11px] text-muted-foreground">
            {activeStudent?.levelName ?? "Siswa Aktif"}
          </p>
        </div>
      </div>
    );
  };

  const renderSidebarContent = (onNavigate?: () => void) => (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center gap-2.5 px-4">
        <Link href={portalMeta.homeHref} onClick={onNavigate} className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] bg-primary text-primary-foreground">
            <Sparkles className="h-4.5 w-4.5" />
          </div>
          <div className="min-w-0 leading-tight">
            <p className="truncate font-display text-sm font-semibold">{portalMeta.title}</p>
            <p className="truncate text-[11px] text-muted-foreground">{portalMeta.subtitle}</p>
          </div>
        </Link>
      </div>
      <Separator />
      <div className="p-3">{renderSidebarContext()}</div>
      <nav aria-label={`Navigasi ${portalMeta.title}`} className="flex-1 space-y-1 overflow-y-auto px-3 pb-4">
        {portalMeta.nav.map((item) => {
          const active = isNavItemActive(item);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              className={cn(
                "flex min-h-[40px] items-center justify-between gap-2 rounded-xl px-3 py-2 text-sm font-medium transition",
                active
                  ? "bg-sidebar-accent text-sidebar-accent-foreground"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              )}
            >
              <span className="flex min-w-0 items-center gap-2.5">
                <item.icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </span>
              {item.badge ? (
                <Badge
                  variant="secondary"
                  className={cn(
                    "shrink-0 text-[11px] font-semibold",
                    portalKind === "student"
                      ? "bg-status-warn/15 text-status-warn"
                      : "bg-status-warn/15 text-status-warn"
                  )}
                >
                  {item.badge}
                </Badge>
              ) : null}
            </Link>
          );
        })}
      </nav>
      <Separator />
      <div className="space-y-1.5 p-3">
        {portalMeta.showKioskFooter ? (
          <Link
            href={`/kiosk/${activeBranch.slug}`}
            onClick={onNavigate}
            className={cn(
              buttonVariants({ variant: "secondary", size: "sm" }),
              "h-9 w-full justify-start bg-primary/10 text-xs font-semibold text-primary hover:bg-primary/15"
            )}
          >
            <QrCode className="h-4 w-4" />
            Buka Tablet Kiosk
          </Link>
        ) : null}
        <Link
          href="/sign-in"
          onClick={onNavigate}
          className={cn(
            buttonVariants({ variant: "ghost", size: "sm" }),
            "h-9 w-full justify-start text-xs text-muted-foreground"
          )}
        >
          <LogOut className="h-4 w-4" />
          Keluar
        </Link>
      </div>
    </div>
  );

  const hasBottomNav = portalMeta.bottomNav.length > 0;

  return (
    <div
      className={cn(
        "flex min-h-screen overflow-x-clip bg-background",
        hasBottomNav && "pb-[calc(4.75rem+env(safe-area-inset-bottom))] lg:pb-0"
      )}
    >
      {/* Unified Desktop Sidebar (semua role: Admin, Tentor, Orang Tua, Siswa) */}
      <aside className="no-print sticky top-0 hidden h-screen w-[224px] shrink-0 border-r border-sidebar-border bg-sidebar lg:block xl:w-[240px]">
        {renderSidebarContent()}
      </aside>

      {/* Mobile & iPad Portrait Navigation Drawer */}
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="w-72 max-w-[85vw] p-0" showCloseButton={false}>
          <SheetHeader className="sr-only">
            <SheetTitle>Menu Navigasi</SheetTitle>
          </SheetHeader>
          {renderSidebarContent(() => setMobileOpen(false))}
        </SheetContent>
      </Sheet>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="no-print sticky top-0 z-20 flex h-16 items-center justify-between gap-2 border-b border-border bg-card px-3 sm:px-4 lg:px-6">
          <div className="flex min-w-0 items-center gap-2">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="lg:hidden"
              aria-label="Buka menu navigasi"
              onClick={() => setMobileOpen(true)}
            >
              <Menu className="h-5 w-5" />
            </Button>

            {portalKind === "admin" ? (
              <CommandPalette />
            ) : (
              <Link
                href={portalMeta.homeHref}
                className="flex min-w-0 items-center gap-2 lg:hidden"
              >
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] bg-primary text-primary-foreground">
                  <Sparkles className="h-4 w-4" />
                </div>
                <span className="truncate text-sm font-semibold">
                  {portalMeta.title}
                </span>
              </Link>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {portalKind === "parent" ? (
              <div className="hidden sm:block lg:hidden">{renderChildPills()}</div>
            ) : null}
            <Tooltip>
              <TooltipTrigger
                render={
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="Ubah tema warna"
                    onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
                  />
                }
              >
                {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </TooltipTrigger>
              <TooltipContent>Ganti tema terang/gelap</TooltipContent>
            </Tooltip>
            <RoleSwitcher />
          </div>
        </header>

        {/* Sub-bar Pilih Anak khusus Parent di mobile <sm agar header 360px lega */}
        {portalKind === "parent" ? (
          <div className="no-print flex items-center justify-between gap-2 border-b border-border/70 bg-muted/30 px-3 py-2 sm:hidden">
            <span className="text-[11px] font-medium text-muted-foreground">
              {parentChildren.length > 1 ? "Pilih Anak:" : "Anak Aktif:"}
            </span>
            {renderChildPills()}
          </div>
        ) : null}

        <main
          className={cn(
            "mx-auto w-full min-w-0 flex-1 px-4 py-5 sm:px-6 lg:px-8 lg:py-6",
            portalMeta.mainMaxW
          )}
        >
          {children}
        </main>
      </div>

      {/* Bottom Navigation khusus Mobile & iPad Portrait (<lg) */}
      {hasBottomNav ? (
        <nav
          aria-label={`Navigasi bawah ${portalMeta.title}`}
          className="no-print fixed inset-x-0 bottom-0 z-30 border-t border-border bg-card pb-[env(safe-area-inset-bottom)] lg:hidden"
        >
          <div
            className={cn(
              "mx-auto grid max-w-3xl",
              portalMeta.bottomNav.length === 5 && "grid-cols-5",
              portalMeta.bottomNav.length === 4 && "grid-cols-4",
              portalMeta.bottomNav.length === 3 && "grid-cols-3",
              portalMeta.bottomNav.length === 2 && "grid-cols-2"
            )}
          >
            {portalMeta.bottomNav.map((tab) => {
              const active = isNavItemActive(tab);
              return (
                <Link
                  key={tab.href}
                  href={tab.href}
                  className={cn(
                    "relative flex min-h-[58px] flex-col items-center justify-center gap-0.5 px-1 text-[10px] font-medium transition sm:text-[11px]",
                    active ? "text-primary" : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <span className="relative">
                    <tab.icon className="h-5 w-5" />
                    {tab.badge ? (
                      <span
                        className={cn(
                          "absolute -right-2 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[9px] font-bold",
                          portalKind === "student"
                            ? "bg-primary text-primary-foreground"
                            : "bg-status-warn text-white"
                        )}
                      >
                        {tab.badge}
                      </span>
                    ) : null}
                  </span>
                  <span className="truncate">{tab.shortLabel ?? tab.label}</span>
                </Link>
              );
            })}
          </div>
        </nav>
      ) : null}
    </div>
  );
}
