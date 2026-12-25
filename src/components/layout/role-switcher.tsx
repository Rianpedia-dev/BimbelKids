"use client";

import { useRouter } from "next/navigation";
import { ShieldCheck, Users } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useDemoStore } from "@/context/demo-store";
import { ROLE_META } from "@/lib/status-maps";
import type { AppRole } from "@/types/domain";

const ROLE_DESTINATIONS: { role: AppRole; label: string; href: string }[] = [
  { role: "owner", label: "Owner", href: "/dashboard" },
  { role: "admin_branch", label: "Admin Cabang", href: "/dashboard" },
  { role: "tutor", label: "Tentor", href: "/tutor" },
  { role: "parent", label: "Orang Tua", href: "/parent" },
  { role: "student", label: "Siswa", href: "/student" },
];

export function RoleSwitcher() {
  const { role, setRole, activeBranch } = useDemoStore();
  const router = useRouter();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="inline-flex h-9 items-center gap-2 rounded-lg border bg-card px-3 text-xs font-medium transition hover:bg-muted">
        <Users className="h-3.5 w-3.5 text-primary" />
        <span className="font-semibold text-foreground">{ROLE_META[role].label}</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52 max-w-[calc(100vw-2rem)]">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-primary" />
            Ganti Role
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          {ROLE_DESTINATIONS.map((item) => (
            <DropdownMenuItem
              key={item.role}
              onClick={() => {
                setRole(item.role);
                router.push(item.href);
              }}
              className="flex items-center justify-between py-2"
            >
              <span className="text-sm font-medium">{item.label}</span>
              {role === item.role ? (
                <span className="rounded-full bg-accent px-2 py-0.5 text-[10px] font-semibold text-accent-foreground">
                  Aktif
                </span>
              ) : null}
            </DropdownMenuItem>
          ))}
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onClick={() => router.push(`/kiosk/${activeBranch.slug}`)}
          className="font-medium text-primary"
        >
          Tablet Kiosk →
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
