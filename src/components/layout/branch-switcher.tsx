"use client";

import { Building2, Check, ChevronsUpDown } from "lucide-react";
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
import { cn } from "@/lib/utils";

export function BranchSwitcher({ compact = false }: { compact?: boolean }) {
  const { branches, activeBranchId, setActiveBranchId, activeBranch } = useDemoStore();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={cn(
          "flex w-full items-center justify-between gap-2 rounded-xl border bg-card px-3 py-2 text-left text-sm transition hover:bg-muted/70",
          compact ? "h-9 w-auto" : ""
        )}
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <Building2 className="h-4 w-4" />
          </div>
          <div className="min-w-0 leading-tight">
            <p className="truncate font-semibold text-foreground">{activeBranch.name}</p>
            {!compact ? (
              <p className="truncate text-[11px] text-muted-foreground">
                {activeBranch.code} · {activeBranch.city}
              </p>
            ) : null}
          </div>
        </div>
        <ChevronsUpDown className="h-4 w-4 shrink-0 text-muted-foreground" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-60 max-w-[calc(100vw-2rem)]">
        <DropdownMenuGroup>
          <DropdownMenuLabel>Pilih Cabang Aktif</DropdownMenuLabel>
          <DropdownMenuSeparator />
          {branches.map((branch) => {
            const selected = branch.id === activeBranchId;
            return (
              <DropdownMenuItem
                key={branch.id}
                onClick={() => setActiveBranchId(branch.id)}
                className="flex items-center justify-between gap-2 py-2"
              >
                <div>
                  <p className="font-medium">{branch.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {branch.code} · {branch.city}
                  </p>
                </div>
                {selected ? <Check className="h-4 w-4 text-primary" /> : null}
              </DropdownMenuItem>
            );
          })}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
