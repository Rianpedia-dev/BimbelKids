"use client";

import Link from "next/link";
import { ArrowRight, Lock, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { useDemoStore } from "@/context/demo-store";
import {
  CREDIT_NOTE_STATUS_META,
  INVOICE_STATUS_META,
  PAYMENT_METHOD_LABEL,
} from "@/lib/status-maps";
import { formatDateTimeBranch } from "@/lib/formatters";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { CurrencyText } from "@/components/shared/currency-text";
import { ResponsiveTabsList } from "@/components/shared/responsive-tabs-list";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

export default function BillingPage() {
  const {
    role,
    activeBranch,
    invoices,
    payments,
    creditNotes,
    students,
    parents,
    reviewCreditNote,
  } = useDemoStore();

  if (role === "tutor" || role === "student") {
    return (
      <Alert variant="destructive" className="mx-auto max-w-md p-6">
        <Lock className="h-5 w-5" />
        <AlertTitle className="text-base font-bold">403 Forbidden — Akses Ditolak</AlertTitle>
        <AlertDescription className="mt-1">
          Role <strong>{role}</strong> tidak memiliki akses ke endpoint penagihan, invoice, atau refund.
        </AlertDescription>
      </Alert>
    );
  }

  const branchInv = invoices.filter((i) => i.branchId === activeBranch.id);
  const branchPay = payments.filter((p) => p.branchId === activeBranch.id);
  const branchCn = creditNotes.filter((c) => c.branchId === activeBranch.id);

  const totalPaid = branchInv.filter((i) => i.status === "paid").reduce((s, i) => s + i.paidIdr, 0);
  const totalPending = branchInv.filter((i) => i.status === "pending").reduce((s, i) => s + i.totalIdr, 0);
  const totalExpired = branchInv.filter((i) => i.status === "expired").reduce((s, i) => s + i.totalIdr, 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Tagihan"
        description={activeBranch.name}
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="py-0 shadow-xs">
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Total Lunas</p>
            <p className="mt-1 font-display text-xl font-bold text-emerald-700 sm:text-2xl dark:text-emerald-300">
              <CurrencyText amount={totalPaid} />
            </p>
          </CardContent>
        </Card>
        <Card className="py-0 shadow-xs">
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Menunggu Pembayaran</p>
            <p className="mt-1 font-display text-xl font-bold text-amber-700 sm:text-2xl dark:text-amber-300">
              <CurrencyText amount={totalPending} />
            </p>
          </CardContent>
        </Card>
        <Card className="py-0 shadow-xs">
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Kedaluwarsa / Tunggakan</p>
            <p className="mt-1 font-display text-xl font-bold text-rose-700 sm:text-2xl dark:text-rose-300">
              <CurrencyText amount={totalExpired} />
            </p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="invoices" className="space-y-4">
        <ResponsiveTabsList>
          <TabsTrigger value="invoices">Invoice ({branchInv.length})</TabsTrigger>
          <TabsTrigger value="payments">Pembayaran ({branchPay.length})</TabsTrigger>
          <TabsTrigger value="credit-notes">Credit Note / Refund ({branchCn.length})</TabsTrigger>
        </ResponsiveTabsList>

        <TabsContent value="invoices">
          {/* Mobile & iPad Portrait Cards */}
          <div className="grid gap-3 md:grid-cols-2 lg:hidden">
            {branchInv.map((inv) => {
              const stu = students.find((s) => s.id === inv.studentId);
              const par = parents.find((p) => p.id === inv.parentId);
              return (
                <Card key={inv.id} className="py-0">
                  <CardContent className="space-y-2.5 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-mono text-xs font-semibold">{inv.invoiceNumber}</p>
                        <p className="text-xs text-muted-foreground">{stu?.fullName} · {par?.fullName}</p>
                      </div>
                      <StatusBadge meta={INVOICE_STATUS_META[inv.status]} />
                    </div>
                    <div className="flex items-center justify-between border-t pt-2.5">
                      <CurrencyText amount={inv.totalIdr} className="font-display text-base font-bold" />
                      <Link
                        href={`/billing/${inv.id}`}
                        className={cn(buttonVariants({ variant: "link", size: "xs" }), "px-0 font-semibold")}
                      >
                        Buka <ArrowRight className="ml-1 h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
          {/* Desktop Table */}
          <Card className="hidden overflow-hidden py-0 shadow-xs lg:block">
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/50">
                    <TableHead className="px-4">No. Invoice</TableHead>
                    <TableHead className="px-4">Siswa / Wali</TableHead>
                    <TableHead className="px-4">Total</TableHead>
                    <TableHead className="px-4">Metode</TableHead>
                    <TableHead className="px-4">Status</TableHead>
                    <TableHead className="px-4 text-right">Detail</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {branchInv.map((inv) => {
                    const stu = students.find((s) => s.id === inv.studentId);
                    const par = parents.find((p) => p.id === inv.parentId);
                    return (
                      <TableRow key={inv.id}>
                        <TableCell className="px-4 font-mono text-xs font-semibold">{inv.invoiceNumber}</TableCell>
                        <TableCell className="px-4 text-xs">
                          <p className="font-semibold text-foreground">{stu?.fullName ?? "-"}</p>
                          <p className="text-muted-foreground">{par?.fullName ?? "-"}</p>
                        </TableCell>
                        <TableCell className="px-4 font-semibold">
                          <CurrencyText amount={inv.totalIdr} />
                        </TableCell>
                        <TableCell className="px-4 text-xs text-muted-foreground">
                          {inv.paymentMethodLabel ?? inv.provider ?? "-"}
                        </TableCell>
                        <TableCell className="px-4">
                          <StatusBadge meta={INVOICE_STATUS_META[inv.status]} />
                        </TableCell>
                        <TableCell className="px-4 text-right">
                          <Link
                            href={`/billing/${inv.id}`}
                            className={cn(buttonVariants({ variant: "link", size: "xs" }), "px-0 font-semibold")}
                          >
                            Buka <ArrowRight className="ml-1 h-3.5 w-3.5" />
                          </Link>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="payments">
          {/* Mobile & iPad Portrait Cards */}
          <div className="grid gap-3 md:grid-cols-2 lg:hidden">
            {branchPay.map((pay) => (
              <Card key={pay.id} className="py-0">
                <CardContent className="space-y-1.5 p-4 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-semibold">{pay.providerRef}</span>
                    <CurrencyText amount={pay.amountIdr} className="font-bold text-foreground" />
                  </div>
                  <p className="text-muted-foreground">{pay.invoiceNumber} · {PAYMENT_METHOD_LABEL[pay.method]}</p>
                  <p className="text-muted-foreground">{pay.verifiedByName} · {formatDateTimeBranch(pay.paidAt, activeBranch.timezone)}</p>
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
                    <TableHead className="px-4">Ref Provider</TableHead>
                    <TableHead className="px-4">Invoice</TableHead>
                    <TableHead className="px-4">Metode</TableHead>
                    <TableHead className="px-4">Nominal</TableHead>
                    <TableHead className="px-4">Verifikasi</TableHead>
                    <TableHead className="px-4">Waktu</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {branchPay.map((pay) => (
                    <TableRow key={pay.id}>
                      <TableCell className="px-4 font-mono text-xs">{pay.providerRef}</TableCell>
                      <TableCell className="px-4 font-mono text-xs">{pay.invoiceNumber}</TableCell>
                      <TableCell className="px-4 text-xs">{PAYMENT_METHOD_LABEL[pay.method]}</TableCell>
                      <TableCell className="px-4 font-semibold"><CurrencyText amount={pay.amountIdr} /></TableCell>
                      <TableCell className="px-4 text-xs text-muted-foreground">{pay.verifiedByName}</TableCell>
                      <TableCell className="px-4 text-xs tabular-nums text-muted-foreground">
                        {formatDateTimeBranch(pay.paidAt, activeBranch.timezone)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="credit-notes" className="space-y-3">
          {branchCn.map((cnNote) => (
            <Card key={cnNote.id} className="py-0 shadow-xs">
              <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-sm font-bold">{cnNote.creditNoteNumber}</span>
                    <StatusBadge meta={CREDIT_NOTE_STATUS_META[cnNote.status]} />
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Ref: {cnNote.invoiceNumber} · Nominal: <CurrencyText amount={cnNote.amountIdr} className="font-semibold text-foreground" /> · Pengaju: {cnNote.requestedByName}
                  </p>
                  <p className="text-xs">Alasan: {cnNote.reason}</p>
                </div>
                {cnNote.status === "pending_approval" ? (
                  role === "owner" ? (
                    <div className="flex flex-wrap gap-2">
                      <Button
                        size="sm"
                        onClick={() => {
                          reviewCreditNote(cnNote.id, "approved", "Disetujui Owner via panel Billing");
                          toast.success("Credit note disetujui & tercatat di audit log.");
                        }}
                      >
                        <ShieldCheck className="mr-1 h-3.5 w-3.5" /> Setujui (Owner)
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          reviewCreditNote(cnNote.id, "rejected", "Belum memenuhi kebijakan refund");
                          toast.info("Credit note ditolak.");
                        }}
                      >
                        Tolak
                      </Button>
                    </div>
                  ) : (
                    <StatusBadge label="Menunggu Approval Owner" tone="warning" />
                  )
                ) : null}
              </CardContent>
            </Card>
          ))}
        </TabsContent>
      </Tabs>
    </div>
  );
}
