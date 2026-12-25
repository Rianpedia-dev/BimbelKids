"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { PlusCircle, Printer } from "lucide-react";
import { toast } from "sonner";
import { useDemoStore } from "@/context/demo-store";
import { INVOICE_STATUS_META } from "@/lib/status-maps";
import { formatDateTimeBranch } from "@/lib/formatters";
import { AppSelect } from "@/components/shared/app-select";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { CurrencyText } from "@/components/shared/currency-text";
import { ConfirmReasonDialog } from "@/components/shared/confirm-reason-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import type { CreditNoteType, PaymentMethod } from "@/types/domain";

export default function InvoiceDetailPage() {
  const params = useParams<{ id: string }>();
  const {
    invoices,
    branches,
    students,
    parents,
    recordManualPayment,
    voidInvoice,
    requestCreditNote,
  } = useDemoStore();

  const invoice = invoices.find((i) => i.id === params.id) ?? invoices[0];
  const branch = branches.find((b) => b.id === invoice.branchId) ?? branches[0];
  const student = students.find((s) => s.id === invoice.studentId);
  const parent = parents.find((p) => p.id === invoice.parentId);

  const [payOpen, setPayOpen] = React.useState(false);
  const [payMethod, setPayMethod] = React.useState<PaymentMethod>("bank_transfer_manual");
  const [payRef, setPayRef] = React.useState("");
  const [voidOpen, setVoidOpen] = React.useState(false);
  const [cnOpen, setCnOpen] = React.useState(false);
  const [cnType, setCnType] = React.useState<CreditNoteType>("refund_partial");
  const [cnAmount, setCnAmount] = React.useState("100000");
  const [cnReason, setCnReason] = React.useState("");

  return (
    <div className="space-y-4">
      <PageHeader
        title={invoice.invoiceNumber}
        description={`Diterbitkan ${formatDateTimeBranch(invoice.issuedAt, branch.timezone)}`}
        badge={<StatusBadge meta={INVOICE_STATUS_META[invoice.status]} />}
        actions={
          <div className="no-print flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={() => window.print()}>
              <Printer className="mr-1.5 h-3.5 w-3.5" /> Cetak / PDF
            </Button>
            {(invoice.status === "pending" || invoice.status === "draft" || invoice.status === "expired") && (
              <>
                <Button size="sm" onClick={() => setPayOpen(true)}>Catat Bayar Manual</Button>
                <Button size="sm" variant="destructive" onClick={() => setVoidOpen(true)}>Void</Button>
              </>
            )}
            {invoice.status === "paid" && (
              <Button size="sm" variant="outline" onClick={() => setCnOpen(true)}>
                <PlusCircle className="mr-1.5 h-3.5 w-3.5" /> Ajukan Credit Note
              </Button>
            )}
          </div>
        }
      />

      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-12">
      <Card className="print-card xl:col-span-8">
        <CardHeader className="border-b">
          <div className="flex flex-wrap justify-between gap-4">
            <div>
              <CardTitle className="text-lg">{branch.name}</CardTitle>
              <p className="text-xs text-muted-foreground">{branch.address}</p>
            </div>
            <div className="text-left sm:text-right">
              <p className="text-xs text-muted-foreground">Ditagihkan kepada</p>
              <p className="text-sm font-semibold">{parent?.fullName}</p>
              <p className="text-xs text-muted-foreground">Siswa: {student?.fullName}</p>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-6 pt-6">
          {/* Mobile Item Rows */}
          <div className="space-y-2.5 sm:hidden">
            {invoice.items.map((item) => (
              <div key={item.id} className="rounded-xl border bg-muted/30 p-3 text-xs">
                <p className="font-semibold text-foreground">{item.description}</p>
                <div className="mt-1.5 flex items-center justify-between text-muted-foreground">
                  <span>{item.quantity} × <CurrencyText amount={item.unitPriceIdr} /></span>
                  <CurrencyText amount={item.amountIdr} className="font-semibold text-foreground" />
                </div>
              </div>
            ))}
          </div>

          <div className="hidden sm:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Deskripsi</TableHead>
                  <TableHead className="text-center">Qty</TableHead>
                  <TableHead className="text-right">Harga Satuan</TableHead>
                  <TableHead className="text-right">Jumlah</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {invoice.items.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="font-medium">{item.description}</TableCell>
                    <TableCell className="text-center tabular-nums">{item.quantity}</TableCell>
                    <TableCell className="text-right"><CurrencyText amount={item.unitPriceIdr} /></TableCell>
                    <TableCell className="text-right font-semibold"><CurrencyText amount={item.amountIdr} /></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <div className="w-full space-y-2 text-sm sm:ml-auto sm:max-w-xs">
            <Separator />
            <div className="flex justify-between pt-2">
              <span className="text-muted-foreground">Subtotal</span>
              <CurrencyText amount={invoice.subtotalIdr} />
            </div>
            {invoice.discountIdr > 0 ? (
              <div className="flex justify-between text-emerald-700">
                <span>Diskon</span>
                <span>- <CurrencyText amount={invoice.discountIdr} /></span>
              </div>
            ) : null}
            <Separator />
            <div className="flex justify-between pt-1 text-base font-bold">
              <span>Total Tagihan</span>
              <CurrencyText amount={invoice.totalIdr} />
            </div>
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>Sudah Dibayar</span>
              <CurrencyText amount={invoice.paidIdr} />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="no-print xl:col-span-4">
        <CardHeader>
          <CardTitle className="text-[15px]">Ringkasan Tagihan</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">Status</span>
            <StatusBadge meta={INVOICE_STATUS_META[invoice.status]} />
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">Total</span>
            <CurrencyText amount={invoice.totalIdr} className="font-semibold tabular-nums" />
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">Terbayar</span>
            <CurrencyText amount={invoice.paidIdr} className="font-semibold text-status-ok tabular-nums" />
          </div>
          <Separator />
          <div className="space-y-1 text-xs">
            <p className="text-muted-foreground">Orang Tua / Wali</p>
            <p className="font-semibold text-foreground">{parent?.fullName}</p>
            <p className="text-muted-foreground">{parent?.phoneWa}</p>
          </div>
          <div className="space-y-1 text-xs">
            <p className="text-muted-foreground">Siswa</p>
            <p className="font-semibold text-foreground">{student?.fullName}</p>
          </div>
        </CardContent>
      </Card>
      </div>

      <Dialog open={payOpen} onOpenChange={setPayOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Catat Pembayaran Manual</DialogTitle>
            <DialogDescription>Tunai atau transfer bank yang sudah diverifikasi rekening cabang.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label>Metode</Label>
              <AppSelect
                value={payMethod}
                onValueChange={(v) => setPayMethod(v as PaymentMethod)}
                options={[
                  { value: "bank_transfer_manual", label: "Transfer Bank Manual" },
                  { value: "cash", label: "Tunai Front-Desk" },
                ]}
              />
            </div>
            <div className="space-y-1.5">
              <Label>No. Referensi / Kwitansi</Label>
              <Input value={payRef} onChange={(e) => setPayRef(e.target.value)} placeholder="cth. BCA-20261225-001" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPayOpen(false)}>Batal</Button>
            <Button
              onClick={() => {
                if (payRef.trim().length < 3) {
                  toast.error("Nomor referensi wajib diisi.");
                  return;
                }
                recordManualPayment(invoice.id, payMethod, invoice.totalIdr - invoice.paidIdr, payRef);
                toast.success("Pembayaran manual terverifikasi & invoice lunas.");
                setPayOpen(false);
              }}
            >
              Verifikasi Lunas
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={cnOpen} onOpenChange={setCnOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Ajukan Credit Note / Refund</DialogTitle>
            <DialogDescription>Akan masuk ke antrean approval <strong>Owner</strong> tanpa menghapus transaksi asli.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label>Tipe</Label>
              <AppSelect
                value={cnType}
                onValueChange={(v) => setCnType(v as CreditNoteType)}
                options={[
                  { value: "refund_partial", label: "Refund Parsial" },
                  { value: "refund_full", label: "Refund Penuh" },
                  { value: "prorata_credit", label: "Kredit Prorata Pindah Paket" },
                  { value: "goodwill_credit", label: "Kredit Kompensasi" },
                ]}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Nominal (IDR)</Label>
              <Input type="number" value={cnAmount} onChange={(e) => setCnAmount(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Alasan</Label>
              <Textarea rows={2} value={cnReason} onChange={(e) => setCnReason(e.target.value)} placeholder="Jelaskan alasan pengajuan..." />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCnOpen(false)}>Batal</Button>
            <Button
              onClick={() => {
                const amt = Number(cnAmount);
                if (!Number.isInteger(amt) || amt <= 0 || amt > invoice.paidIdr || cnReason.trim().length < 5) {
                  toast.error("Pastikan nominal > 0, ≤ nilai dibayar, dan alasan min. 5 karakter.");
                  return;
                }
                requestCreditNote(invoice.id, cnType, amt, cnReason);
                toast.success("Credit note diajukan & menunggu approval Owner.");
                setCnOpen(false);
              }}
            >
              Ajukan
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmReasonDialog
        open={voidOpen}
        onOpenChange={setVoidOpen}
        title="Void Invoice"
        description={`Invoice ${invoice.invoiceNumber} akan dibatalkan permanen dan dicatat di audit log.`}
        confirmLabel="Void Invoice"
        destructive
        onConfirm={(reason) => {
          voidInvoice(invoice.id, reason);
          toast.success("Invoice berhasil di-void.");
        }}
      />
    </div>
  );
}
