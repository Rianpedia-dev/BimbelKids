"use client";

import * as React from "react";
import { Bell, RefreshCw, ShieldCheck, Tag, TabletSmartphone } from "lucide-react";
import { toast } from "sonner";
import { useDemoStore } from "@/context/demo-store";
import { NOTIFICATION_STATUS_META, ROLE_META } from "@/lib/status-maps";
import { formatDateTimeBranch } from "@/lib/formatters";
import { PageHeader } from "@/components/shared/page-header";
import { ResponsiveTabsList } from "@/components/shared/responsive-tabs-list";
import { StatusBadge } from "@/components/shared/status-badge";
import { CurrencyText } from "@/components/shared/currency-text";
import { ConfirmReasonDialog } from "@/components/shared/confirm-reason-dialog";
import { UserAvatar } from "@/components/shared/user-avatar";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsTrigger } from "@/components/ui/tabs";

export default function SettingsPage() {
  const {
    branches,
    rooms,
    packages,
    holidays,
    staff,
    kiosks,
    notifications,
    dlq,
    auditLogs,
    promos,
    retryDlqJob,
    revokeKiosk,
    addHoliday,
    togglePromo,
  } = useDemoStore();

  const [revokeId, setRevokeId] = React.useState<string | null>(null);
  const [holDate, setHolDate] = React.useState("2027-02-12");
  const [holName, setHolName] = React.useState("");

  const openDlq = dlq.filter((d) => !d.resolvedAt);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Pengaturan"
      />

      <Tabs defaultValue="master" className="space-y-4">
        <ResponsiveTabsList>
          <TabsTrigger value="master">Cabang</TabsTrigger>
          <TabsTrigger value="staff">Staf</TabsTrigger>
          <TabsTrigger value="kiosk">Kiosk</TabsTrigger>
          <TabsTrigger value="notif">Notifikasi ({openDlq.length})</TabsTrigger>
          <TabsTrigger value="promos">Promo</TabsTrigger>
          <TabsTrigger value="audit">Riwayat ({auditLogs.length})</TabsTrigger>
        </ResponsiveTabsList>

        <TabsContent value="master" className="grid gap-5 xl:grid-cols-2">
          <Card>
            <CardHeader><CardTitle className="text-[15px]">Daftar Cabang</CardTitle></CardHeader>
            <CardContent className="space-y-3 text-xs">
              {branches.map((b) => (
                <div key={b.id} className="rounded-xl border p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-sm font-bold">{b.name}</span>
                    <StatusBadge label={b.code} tone="info" />
                  </div>
                  <p className="mt-1 text-muted-foreground">{b.address}</p>
                  <p className="mt-1 text-muted-foreground">
                    TZ: {b.timezone} · Toleransi telat: {b.lateThresholdMinutes} mnt · Cutoff izin: H-{b.rescheduleCutoffHours} jam
                  </p>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-base">Ruangan & Paket Belajar</CardTitle></CardHeader>
            <CardContent className="space-y-4 text-xs">
              <div>
                <p className="mb-2 font-semibold text-muted-foreground">Ruangan Aktif</p>
                <div className="flex flex-wrap gap-2">
                  {rooms.map((r) => (
                    <StatusBadge key={r.id} label={`${r.name} (kap. ${r.capacity})`} tone="neutral" />
                  ))}
                </div>
              </div>
              <Separator />
              <div className="space-y-2">
                <p className="font-semibold text-muted-foreground">Paket & Kebijakan Kuota</p>
                {packages.map((p) => (
                  <div key={p.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2.5">
                    <div className="min-w-0">
                      <p className="font-semibold text-foreground">{p.name}</p>
                      <p className="text-muted-foreground">
                        {p.sessionCount} sesi · {p.validDays} hari · carry-over {p.maxCarryOverSessions} · izin {p.maxExcusedReschedule}×
                      </p>
                    </div>
                    <CurrencyText amount={p.priceIdr} className="shrink-0 font-bold text-primary" />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card className="xl:col-span-2">
            <CardHeader>
              <CardTitle className="text-base">Kalender Hari Libur (Otomatis Dilewati Generator Jadwal)</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-wrap gap-2">
                {holidays.map((h) => (
                  <StatusBadge
                    key={h.id}
                    label={`${h.date} · ${h.name} ${h.branchId ? "(Cabang)" : "(Nasional)"}`}
                    tone="warning"
                  />
                ))}
              </div>
              <Separator />
              <form
                className="flex flex-col gap-2 sm:flex-row sm:flex-wrap"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!holName.trim()) return;
                  addHoliday(holDate, holName, null);
                  setHolName("");
                  toast.success("Hari libur ditambahkan.");
                }}
              >
                <Input type="date" value={holDate} onChange={(e) => setHolDate(e.target.value)} className="w-full sm:w-44" />
                <Input placeholder="Nama hari libur..." value={holName} onChange={(e) => setHolName(e.target.value)} className="w-full sm:w-64 sm:flex-1" />
                <Button type="submit" size="sm" className="min-h-[36px]">Tambah Libur</Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="staff">
          {/* Mobile & iPad Portrait Cards */}
          <div className="grid gap-2.5 md:grid-cols-2 lg:hidden">
            {staff.map((m) => (
              <Card key={m.id} className="py-0">
                <CardContent className="flex items-center justify-between gap-2 p-4">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <UserAvatar name={m.name} />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">{m.name}</p>
                      <p className="truncate text-xs text-muted-foreground">{m.email}</p>
                    </div>
                  </div>
                  <StatusBadge meta={ROLE_META[m.role]} />
                </CardContent>
              </Card>
            ))}
          </div>
          {/* Desktop Table */}
          <Card className="hidden overflow-hidden py-0 shadow-xs lg:block">
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/50">
                    <TableHead className="px-4">Nama</TableHead>
                    <TableHead className="px-4">Email</TableHead>
                    <TableHead className="px-4">Role</TableHead>
                    <TableHead className="px-4">2FA</TableHead>
                    <TableHead className="px-4">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {staff.map((m) => (
                    <TableRow key={m.id}>
                      <TableCell className="px-4">
                        <div className="flex items-center gap-2.5">
                          <UserAvatar name={m.name} />
                          <div>
                            <p className="font-semibold">{m.name}</p>
                            <p className="text-xs text-muted-foreground">{m.specialty ?? "-"}</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="px-4 text-xs">{m.email}</TableCell>
                      <TableCell className="px-4"><StatusBadge meta={ROLE_META[m.role]} /></TableCell>
                      <TableCell className="px-4">
                        <StatusBadge label={m.twoFactorEnabled ? "Aktif" : "Belum"} tone={m.twoFactorEnabled ? "success" : "neutral"} />
                      </TableCell>
                      <TableCell className="px-4">
                        <StatusBadge label={m.status === "active" ? "Aktif" : "Diundang"} tone={m.status === "active" ? "success" : "warning"} />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="kiosk" className="grid gap-4 md:grid-cols-2">
          {kiosks.map((k) => (
            <Card key={k.id} className="py-0">
              <CardContent className="flex items-center justify-between gap-3 p-4">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <TabletSmartphone className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{k.name}</p>
                    <p className="truncate text-xs text-muted-foreground">{k.location}</p>
                    <p className="text-[11px] text-muted-foreground">Seen: {formatDateTimeBranch(k.lastSeenAt)}</p>
                  </div>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-2">
                  <StatusBadge label={k.status} tone={k.status === "online" ? "success" : "danger"} />
                  {k.status !== "revoked" ? (
                    <Button size="xs" variant="destructive" onClick={() => setRevokeId(k.id)}>
                      Revoke
                    </Button>
                  ) : null}
                </div>
              </CardContent>
            </Card>
          ))}
        </TabsContent>

        <TabsContent value="notif" className="space-y-4">
          {openDlq.map((job) => (
            <Alert key={job.id} variant="destructive" className="p-4">
              <Bell className="h-4 w-4" />
              <AlertTitle className="font-bold">Dead-Letter Queue (DLQ) — Perlu Retry</AlertTitle>
              <AlertDescription className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="text-xs">
                  <p className="font-semibold text-foreground">{job.summary}</p>
                  <p className="font-mono text-destructive">{job.errorMessage} ({job.attempts}× percobaan)</p>
                </div>
                <Button
                  size="sm"
                  onClick={() => {
                    retryDlqJob(job.id);
                    toast.success("Job DLQ dikirim ulang & status notifikasi diperbarui menjadi delivered.");
                  }}
                >
                  <RefreshCw className="mr-1.5 h-3.5 w-3.5" /> Retry Sekarang
                </Button>
              </AlertDescription>
            </Alert>
          ))}

          {/* Mobile & iPad Portrait Cards */}
          <div className="grid gap-2.5 md:grid-cols-2 lg:hidden">
            {notifications.map((n) => (
              <Card key={n.id} className="py-0">
                <CardContent className="space-y-1.5 p-4 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold">{n.recipientName}</span>
                    <StatusBadge meta={NOTIFICATION_STATUS_META[n.status]} />
                  </div>
                  <p className="font-mono text-[11px] text-muted-foreground">{n.templateCode} · {n.recipientTarget}</p>
                  <p>{n.summary}</p>
                  {n.lastError ? <p className="text-destructive">{n.lastError}</p> : null}
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Desktop Table */}
          <Card className="hidden overflow-hidden pb-0 lg:block">
            <CardHeader><CardTitle className="text-base">Log Notifikasi WhatsApp</CardTitle></CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/50">
                    <TableHead className="px-4">Penerima</TableHead>
                    <TableHead className="px-4">Template</TableHead>
                    <TableHead className="px-4">Ringkasan</TableHead>
                    <TableHead className="px-4">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {notifications.map((n) => (
                    <TableRow key={n.id}>
                      <TableCell className="px-4 text-xs">
                        <p className="font-medium">{n.recipientName}</p>
                        <p className="text-muted-foreground">{n.recipientTarget}</p>
                      </TableCell>
                      <TableCell className="px-4 font-mono text-[11px]">{n.templateCode}</TableCell>
                      <TableCell className="px-4 text-xs">
                        <p>{n.summary}</p>
                        {n.lastError ? <p className="text-destructive">{n.lastError}</p> : null}
                      </TableCell>
                      <TableCell className="px-4"><StatusBadge meta={NOTIFICATION_STATUS_META[n.status]} /></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="promos" className="grid gap-4 md:grid-cols-2">
          {promos.map((p) => (
            <Card key={p.id} className="py-0">
              <CardContent className="flex items-center justify-between gap-3 p-4">
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2">
                    <Tag className="h-4 w-4 text-primary" />
                    <span className="font-mono text-sm font-bold">{p.code}</span>
                  </div>
                  <p className="text-sm font-medium">{p.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {p.discountLabel} · Terpakai {p.usedCount}/{p.quota} · sd {p.validUntil}
                  </p>
                </div>
                <Switch
                  checked={p.isActive}
                  onCheckedChange={() => {
                    togglePromo(p.id);
                    toast.success("Status promo diperbarui.");
                  }}
                />
              </CardContent>
            </Card>
          ))}
        </TabsContent>

        <TabsContent value="audit" className="grid grid-cols-1 gap-3 xl:grid-cols-2">
          {auditLogs.map((log) => (
            <Card key={log.id} className="shadow-xs">
              <CardHeader className="pb-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <CardTitle className="flex items-center gap-2 text-sm">
                    <ShieldCheck className="h-4 w-4 shrink-0 text-primary" />
                    <span className="font-mono">{log.action}</span>
                  </CardTitle>
                  <span className="text-xs tabular-nums text-muted-foreground">
                    {formatDateTimeBranch(log.createdAt)}
                  </span>
                </div>
                <CardDescription>
                  Oleh <strong>{log.actorName}</strong> ({log.actorRole}) · Target: {log.entityLabel}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-2 text-xs">
                <p><strong>Alasan:</strong> {log.reason}</p>
                {(log.beforeJson || log.afterJson) ? (
                  <div className="grid gap-2 sm:grid-cols-2">
                    {log.beforeJson ? (
                      <pre className="overflow-x-auto rounded-lg bg-rose-50 p-2 font-mono text-[11px] text-rose-900 dark:bg-rose-950/40 dark:text-rose-200">
                        {`BEFORE: ${JSON.stringify(log.beforeJson)}`}
                      </pre>
                    ) : null}
                    {log.afterJson ? (
                      <pre className="overflow-x-auto rounded-lg bg-emerald-50 p-2 font-mono text-[11px] text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">
                        {`AFTER: ${JSON.stringify(log.afterJson)}`}
                      </pre>
                    ) : null}
                  </div>
                ) : null}
              </CardContent>
            </Card>
          ))}
        </TabsContent>
      </Tabs>

      <ConfirmReasonDialog
        open={Boolean(revokeId)}
        onOpenChange={(o) => !o && setRevokeId(null)}
        title="Revoke Perangkat Kiosk"
        description="Token tablet kiosk ini akan langsung dibatalkan sehingga tidak bisa mengirim data check-in."
        confirmLabel="Revoke Token"
        destructive
        onConfirm={(reason) => {
          if (revokeId) {
            revokeKiosk(revokeId, reason);
            toast.success("Perangkat kiosk berhasil di-revoke.");
          }
        }}
      />
    </div>
  );
}
