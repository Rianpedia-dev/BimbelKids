"use client";

import * as React from "react";
import Link from "next/link";
import { BookOpen, FileText, Plus, Search, Video } from "lucide-react";
import { toast } from "sonner";
import { useDemoStore } from "@/context/demo-store";
import { AppSelect } from "@/components/shared/app-select";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { ResponsiveTabsList } from "@/components/shared/responsive-tabs-list";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import type { MaterialItem } from "@/types/domain";

export default function TutorMaterialsPage() {
  const { activeBranch, materials, programs, addMaterial } = useDemoStore();
  const [open, setOpen] = React.useState(false);
  const [preview, setPreview] = React.useState<MaterialItem | null>(null);
  const [filterFmt, setFilterFmt] = React.useState<"all" | "PDF" | "Video Link">("all");
  const [query, setQuery] = React.useState("");

  const [title, setTitle] = React.useState("");
  const [levelName, setLevelName] = React.useState("Calistung Lancar (B)");
  const [sessionOrder, setSessionOrder] = React.useState(String(materials.length + 1));
  const [description, setDescription] = React.useState("");
  const [format, setFormat] = React.useState<"PDF" | "Video Link">("PDF");
  const [url, setUrl] = React.useState("");

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return materials.filter((m) => {
      if (filterFmt !== "all" && m.format !== filterFmt) return false;
      if (!q) return true;
      return (
        m.title.toLowerCase().includes(q) ||
        m.levelName.toLowerCase().includes(q) ||
        m.description.toLowerCase().includes(q)
      );
    });
  }, [materials, filterFmt, query]);

  return (
    <div className="space-y-4">
      <PageHeader
        className="mb-0"
        title="Materi"
        actions={
          <Button
            size="sm"
            className="min-h-[40px] w-full sm:w-auto"
            onClick={() => {
              setSessionOrder(String(materials.length + 1));
              setOpen(true);
            }}
          >
            <Plus className="mr-1.5 h-4 w-4" />
            Tambah
          </Button>
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Tabs
          value={filterFmt}
          onValueChange={(v) => setFilterFmt(v as "all" | "PDF" | "Video Link")}
          className="gap-0"
        >
          <ResponsiveTabsList>
            <TabsTrigger value="all">Semua ({materials.length})</TabsTrigger>
            <TabsTrigger value="PDF">
              PDF ({materials.filter((m) => m.format === "PDF").length})
            </TabsTrigger>
            <TabsTrigger value="Video Link">
              Video ({materials.filter((m) => m.format === "Video Link").length})
            </TabsTrigger>
          </ResponsiveTabsList>
        </Tabs>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari judul atau level..."
            className="h-10 pl-9"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="Materi tidak ditemukan"
          description="Belum ada materi untuk filter ini atau coba tambahkan LKPD baru."
        />
      ) : (
        <div className="grid grid-cols-1 items-stretch gap-3 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {filtered.map((m) => (
            <Card key={m.id} className="py-0">
              <CardContent className="flex h-full flex-col justify-between gap-3 p-4">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    {m.format === "Video Link" ? (
                      <Video className="h-5 w-5" />
                    ) : (
                      <FileText className="h-5 w-5" />
                    )}
                  </div>
                  <div className="min-w-0 space-y-1">
                    <p className="font-display text-sm font-semibold leading-snug">{m.title}</p>
                    <p className="text-xs text-muted-foreground">
                      {m.levelName} · Sesi {m.sessionOrder}
                    </p>
                    <p className="line-clamp-2 text-xs text-muted-foreground">{m.description}</p>
                  </div>
                </div>
                <div className="space-y-2.5">
                  <Separator />
                  <div className="flex items-center justify-between gap-2">
                    <StatusBadge label={`${m.format} · ${m.sizeLabel}`} tone="info" />
                    <Button
                      size="xs"
                      variant="outline"
                      className="min-h-[32px] shrink-0"
                      onClick={() => setPreview(m)}
                    >
                      Pratinjau
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Dialog Tambah Materi */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Tambah Materi / LKPD</DialogTitle>
            <DialogDescription>
              Lengkapi informasi materi untuk memudahkan siswa & tentor lain.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="mat-title">Judul Materi *</Label>
              <Input
                id="mat-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="cth. LKPD Berhitung 1–30"
              />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="mat-level">Level</Label>
                <Input
                  id="mat-level"
                  value={levelName}
                  onChange={(e) => setLevelName(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="mat-order">Sesi ke-</Label>
                <Input
                  id="mat-order"
                  type="number"
                  min={1}
                  value={sessionOrder}
                  onChange={(e) => setSessionOrder(e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="mat-desc">Deskripsi Singkat</Label>
              <Textarea
                id="mat-desc"
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Tujuan latihan atau instruksi penggunaan..."
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="mat-fmt">Format</Label>
              <AppSelect
                id="mat-fmt"
                value={format}
                onValueChange={(v) => setFormat(v as "PDF" | "Video Link")}
                options={[
                  { value: "PDF", label: "File PDF" },
                  { value: "Video Link", label: "Tautan Video" },
                ]}
              />
            </div>
            {format === "Video Link" ? (
              <div className="space-y-1.5">
                <Label htmlFor="mat-url">Tautan Video (HTTPS)</Label>
                <Input
                  id="mat-url"
                  placeholder="https://..."
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                />
              </div>
            ) : null}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Batal
            </Button>
            <Button
              onClick={() => {
                if (!title.trim()) {
                  toast.error("Judul materi wajib diisi.");
                  return;
                }
                addMaterial({
                  branchId: activeBranch.id,
                  programId: programs[0].id,
                  levelName: levelName.trim() || "Level Dasar",
                  sessionOrder: Math.max(1, Number(sessionOrder) || 1),
                  title: title.trim(),
                  description: description.trim() || "Materi baru diunggah tentor.",
                  format,
                  sizeLabel: format === "PDF" ? "1.2 MB" : "External HTTPS",
                  url: format === "Video Link" && url.trim() ? url.trim() : "#demo",
                });
                setTitle("");
                setDescription("");
                setUrl("");
                setOpen(false);
                toast.success("Materi berhasil ditambahkan.");
              }}
            >
              Simpan
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog Pratinjau Materi */}
      <Dialog open={Boolean(preview)} onOpenChange={(o) => !o && setPreview(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{preview?.title}</DialogTitle>
            <DialogDescription>
              {preview?.levelName} · Sesi {preview?.sessionOrder} · {preview?.format}
            </DialogDescription>
          </DialogHeader>
          {preview ? (
            <div className="space-y-3 text-sm">
              <div className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed bg-muted/40 p-6 text-center">
                {preview.format === "Video Link" ? (
                  <Video className="mb-2 h-10 w-10 text-primary" />
                ) : (
                  <FileText className="mb-2 h-10 w-10 text-primary" />
                )}
                <p className="text-xs font-semibold">
                  {preview.format} · {preview.sizeLabel}
                </p>
                <p className="mt-1 text-[11px] text-muted-foreground">
                  Pratinjau lampiran materi
                </p>
              </div>
              <p className="text-xs leading-relaxed text-muted-foreground">
                {preview.description}
              </p>
              <p className="text-[11px] text-muted-foreground">
                Diunggah oleh <strong className="text-foreground">{preview.uploadedByName}</strong> ·{" "}
                {preview.createdAt}
              </p>
            </div>
          ) : null}
          <DialogFooter>
            <Button variant="outline" onClick={() => setPreview(null)}>
              Tutup
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
