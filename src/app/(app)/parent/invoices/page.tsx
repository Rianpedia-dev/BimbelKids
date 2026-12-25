"use client";

import * as React from "react";
import Link from "next/link";
import { QRCodeSVG } from "qrcode.react";
import {
  Building2,
  CheckCircle2,
  Copy,
  Download,
  Eye,
  QrCode,
  Receipt,
  RefreshCw,
  Smartphone,
} from "lucide-react";
import { toast } from "sonner";
import { useDemoStore } from "@/context/demo-store";
import { INVOICE_STATUS_META } from "@/lib/status-maps";
import { CurrencyText } from "@/components/shared/currency-text";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { ResponsiveTabsList } from "@/components/shared/responsive-tabs-list";
import { StatusBadge } from "@/components/shared/status-badge";
import { Badge } from "@/components/ui/badge";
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
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsTrigger } from "@/components/ui/tabs";
import type { Invoice } from "@/types/domain";
import { cn } from "@/lib/utils";

export default function ParentInvoicesPage() {
  const { invoices, students, activeParentId, payInvoiceDemo } = useDemoStore();
  const [payTarget, setPayTarget] = React.useState<Invoice | null>(null);
  const [detailTarget, setDetailTarget] = React.useState<Invoice | null>(null);
  const [method, setMethod] = React.useState<"QRIS" | "VA BCA" | "GoPay">("QRIS");

  const myInvoices = invoices.filter((i) => i.parentId === activeParentId);
  const unpaidInvoices = myInvoices.filter((i) => i.status === "pending" || i.status === "expired");
  const paidInvoices = myInvoices.filter(
    (i) => i.status === "paid" || i.status === "partially_refunded" || i.status === "refunded"
  );

  const totalUnpaid = unpaidInvoices.reduce((sum, i) => sum + i.totalIdr, 0);
  const totalPaid = paidInvoices.reduce((sum, i) => sum + i.paidIdr, 0);

  const renderList = (list: Invoice[], emptyTitle: string, emptyDesc: string) => {
    if (list.length === 0) {
      return <EmptyState icon={Receipt} title={emptyTitle} description={emptyDesc} />;
    }
    return (
      <div className="grid grid-cols-1 items-stretch gap-4 md:grid-cols-2 xl:grid-cols-3">
        {list.map((inv) => {
          const stu = students.find((s) => s.id === inv.studentId);
          const canPay = inv.status === "pending" || inv.status === "expired";
          return (
            <Card key={inv.id} className="py-0">
              <CardContent className="flex h-full flex-col justify-between gap-3 p-4 sm:p-5">
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-mono text-xs text-muted-foreground">{inv.invoiceNumber}</p>
                      <p className="font-display text-sm font-semibold">{inv.items[0]?.description}</p>
                      <p className="text-xs text-muted-foreground">Siswa: {stu?.fullName ?? "-"}</p>
                    </div>
                    <StatusBadge meta={INVOICE_STATUS_META[inv.status]} />
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                    <span>Jatuh tempo: {inv.dueAt.slice(0, 10)}</span>
                    {inv.discountIdr > 0 ? (
                      <Badge variant="secondary" className="text-[10px]">
                        Diskon <CurrencyText amount={inv.discountIdr} />
                      </Badge>
                    ) : null}
                  </div>
                </div>

                <div className="space-y-3">
                  <Separator />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-[11px] text-muted-foreground">Total Tagihan</p>
                      <p className="font-display text-lg font-semibold tabular-nums">
                        <CurrencyText amount={inv.totalIdr} />
                      </p>
                    </div>
                    {!canPay ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                        <CheckCircle2 className="h-4 w-4 shrink-0" />
                        Lunas ({inv.paymentMethodLabel ?? "Verified"})
                      </span>
                    ) : null}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="min-h-[40px] flex-1 sm:flex-none"
                      onClick={() => setDetailTarget(inv)}
                    >
                      <Eye className="mr-1.5 h-3.5 w-3.5" />
                      Rincian
                    </Button>
                    {canPay ? (
                      <Button
                        size="sm"
                        className="min-h-[40px] flex-1 sm:flex-none"
                        onClick={() => setPayTarget(inv)}
                      >
                        Bayar Sekarang
                      </Button>
                    ) : (
                      <Button
                        variant="outline"
                        size="sm"
                        className="min-h-[40px] flex-1 sm:flex-none"
                        onClick={() =>
                          toast.info(`Membuka kwitansi PDF ${inv.invoiceNumber} (/api/invoices/${inv.id}/pdf)`)
                        }
                      >
                        <Download className="mr-1.5 h-3.5 w-3.5" />
                        Kwitansi PDF
                      </Button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    );
  };

  const demoVaNumber = payTarget ? `88080${payTarget.id.replace(/\D/g, "").padStart(9, "102938475")}` : "";

  return (
    <div className="space-y-4">
      <PageHeader className="mb-0" title="Tagihan" />

      <Tabs defaultValue="all" className="space-y-4">
        <ResponsiveTabsList>
          <TabsTrigger value="all">Semua ({myInvoices.length})</TabsTrigger>
          <TabsTrigger value="unpaid">Belum Bayar ({unpaidInvoices.length})</TabsTrigger>
          <TabsTrigger value="paid">Lunas ({paidInvoices.length})</TabsTrigger>
        </ResponsiveTabsList>
        <TabsContent value="all">
          {renderList(myInvoices, "Belum ada tagihan", "Semua tagihan belajar akan muncul di sini.")}
        </TabsContent>
        <TabsContent value="unpaid">
          {renderList(
            unpaidInvoices,
            "Tidak ada tagihan tertunda",
            "Terima kasih! Seluruh tagihan belajar sudah dilunasi."
          )}
        </TabsContent>
        <TabsContent value="paid">
          {renderList(
            paidInvoices,
            "Belum ada pembayaran lunas",
            "Riwayat pembayaran dan kwitansi PDF akan tampil setelah terverifikasi."
          )}
        </TabsContent>
      </Tabs>

      {/* Dialog Rincian Invoice */}
      <Dialog open={Boolean(detailTarget)} onOpenChange={(o) => !o && setDetailTarget(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-mono text-base">{detailTarget?.invoiceNumber}</DialogTitle>
            <DialogDescription>
              Terbit: {detailTarget?.issuedAt.slice(0, 10)} · Jatuh tempo: {detailTarget?.dueAt.slice(0, 10)}
            </DialogDescription>
          </DialogHeader>
          {detailTarget ? (
            <div className="space-y-3 text-sm">
              <div className="space-y-2 rounded-xl border border-border p-3">
                {detailTarget.items.map((item) => (
                  <div key={item.id} className="flex items-start justify-between gap-2 text-xs">
                    <span className="min-w-0">
                      {item.description} × {item.quantity}
                    </span>
                    <CurrencyText amount={item.amountIdr} className="shrink-0 font-medium tabular-nums" />
                  </div>
                ))}
              </div>
              <Separator />
              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Subtotal</span>
                  <CurrencyText amount={detailTarget.subtotalIdr} className="tabular-nums" />
                </div>
                {detailTarget.discountIdr > 0 ? (
                  <div className="flex justify-between text-emerald-700 dark:text-emerald-300">
                    <span>Diskon / Promo</span>
                    <span>
                      -<CurrencyText amount={detailTarget.discountIdr} className="tabular-nums" />
                    </span>
                  </div>
                ) : null}
                {detailTarget.creditAppliedIdr > 0 ? (
                  <div className="flex justify-between text-primary">
                    <span>Saldo Kredit</span>
                    <span>
                      -<CurrencyText amount={detailTarget.creditAppliedIdr} className="tabular-nums" />
                    </span>
                  </div>
                ) : null}
                <div className="flex justify-between border-t pt-2 text-sm font-semibold">
                  <span>Total</span>
                  <CurrencyText amount={detailTarget.totalIdr} className="tabular-nums" />
                </div>
              </div>
            </div>
          ) : null}
          <DialogFooter>
            <Button variant="outline" onClick={() => setDetailTarget(null)}>
              Tutup
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog Pembayaran */}
      <Dialog open={Boolean(payTarget)} onOpenChange={(o) => !o && setPayTarget(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Pilih Metode Pembayaran</DialogTitle>
            <DialogDescription>
              {payTarget?.invoiceNumber} ·{" "}
              <CurrencyText amount={payTarget?.totalIdr ?? 0} className="font-semibold text-foreground" />
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            {(
              [
                { id: "QRIS", label: "QRIS (Semua E-Wallet & Mobile Banking)", icon: QrCode },
                { id: "VA BCA", label: "Virtual Account BCA / Mandiri / BRI", icon: Building2 },
                { id: "GoPay", label: "E-Wallet (GoPay / OVO / DANA)", icon: Smartphone },
              ] as const
            ).map((m) => (
              <Button
                key={m.id}
                type="button"
                variant="outline"
                onClick={() => setMethod(m.id)}
                className={cn(
                  "flex h-auto min-h-[48px] w-full items-center justify-start gap-3 rounded-xl p-3 text-left text-sm whitespace-normal",
                  method === m.id && "border-primary bg-primary/5 font-semibold"
                )}
              >
                <m.icon className="h-5 w-5 shrink-0 text-primary" />
                <span>{m.label}</span>
              </Button>
            ))}
          </div>

          {method === "QRIS" && payTarget ? (
            <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed bg-muted/40 p-4 text-center">
              <div className="rounded-lg bg-white p-2.5 shadow-xs">
                <QRCodeSVG
                  value={`SIM-QRIS:${payTarget.invoiceNumber}:${payTarget.totalIdr}`}
                  size={132}
                  level="M"
                />
              </div>
              <p className="text-[11px] text-muted-foreground">
                Pindai kode QRIS di atas untuk menyelesaikan pembayaran.
              </p>
            </div>
          ) : null}

          {method === "VA BCA" && payTarget ? (
            <div className="flex items-center justify-between gap-2 rounded-xl border bg-muted/40 p-3">
              <div>
                <p className="text-[11px] text-muted-foreground">Nomor Virtual Account (Demo)</p>
                <p className="font-mono text-base font-semibold tabular-nums">{demoVaNumber}</p>
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  navigator.clipboard?.writeText(demoVaNumber);
                  toast.success("Nomor VA disalin!");
                }}
              >
                <Copy className="mr-1 h-3.5 w-3.5" />
                Salin
              </Button>
            </div>
          ) : null}

          <DialogFooter className="flex-col gap-2 sm:flex-row">
            <Button
              variant="outline"
              onClick={() => toast.info("Status pembayaran masih menunggu konfirmasi (demo).")}
            >
              <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
              Cek Status
            </Button>
            <Button
              onClick={() => {
                if (!payTarget) return;
                payInvoiceDemo(payTarget.id, method);
                toast.success("Pembayaran berhasil dikonfirmasi.");
                setPayTarget(null);
              }}
            >
              Simulasi Bayar Lunas
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
