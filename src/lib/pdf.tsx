import React from "react";
import { Document, Page, StyleSheet, Text, View, renderToBuffer } from "@react-pdf/renderer";

const styles = StyleSheet.create({
  page: { padding: 36, fontSize: 10, fontFamily: "Helvetica", color: "#0f172a" },
  header: { marginBottom: 18, borderBottomWidth: 1, borderBottomColor: "#cbd5e1", paddingBottom: 10 },
  brand: { fontSize: 16, fontWeight: "bold", color: "#0d7a8a" },
  subtitle: { fontSize: 9, color: "#475569", marginTop: 2 },
  title: { fontSize: 13, fontWeight: "bold", marginTop: 10, marginBottom: 6 },
  row: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 4, borderBottomWidth: 0.5, borderBottomColor: "#e2e8f0" },
  totalRow: { flexDirection: "row", justifyContent: "space-between", marginTop: 10, paddingTop: 6, borderTopWidth: 1, borderTopColor: "#0f172a", fontWeight: "bold", fontSize: 11 },
  box: { backgroundColor: "#f0fdfa", padding: 10, borderRadius: 6, marginTop: 12 },
  footer: { position: "absolute", bottom: 24, left: 36, right: 36, fontSize: 8, color: "#64748b", textAlign: "center" },
});

const idr = (n: number) => `Rp ${Math.round(n).toLocaleString("id-ID")}`;

export async function renderInvoicePdfBuffer(input: {
  branchName: string;
  invoiceNumber: string;
  parentName: string;
  status: string;
  items: Array<{ description: string; quantity: number; amountIdr: number }>;
  subtotalIdr: number;
  discountIdr: number;
  totalIdr: number;
  paidIdr: number;
}): Promise<Buffer> {
  const doc = (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <Text style={styles.brand}>BimbelKids OS — {input.branchName}</Text>
          <Text style={styles.subtitle}>Dokumen Invoice / Kwitansi Resmi</Text>
        </View>
        <Text style={styles.title}>{input.invoiceNumber}</Text>
        <Text>Ditagihkan kepada: {input.parentName}</Text>
        <Text style={{ marginBottom: 12 }}>Status: {input.status.toUpperCase()}</Text>
        {input.items.map((item, idx) => (
          <View key={idx} style={styles.row}>
            <Text>
              {item.description} (x{item.quantity})
            </Text>
            <Text>{idr(item.amountIdr)}</Text>
          </View>
        ))}
        <View style={[styles.row, { marginTop: 6 }]}>
          <Text>Subtotal</Text>
          <Text>{idr(input.subtotalIdr)}</Text>
        </View>
        {input.discountIdr > 0 ? (
          <View style={styles.row}>
            <Text>Diskon</Text>
            <Text>- {idr(input.discountIdr)}</Text>
          </View>
        ) : null}
        <View style={styles.totalRow}>
          <Text>Total Tagihan</Text>
          <Text>{idr(input.totalIdr)}</Text>
        </View>
        <Text style={{ marginTop: 6, fontSize: 9, color: "#475569" }}>
          Total Terbayar: {idr(input.paidIdr)}
        </Text>
        <Text style={styles.footer}>Dihasilkan otomatis oleh BimbelKids OS.</Text>
      </Page>
    </Document>
  );
  return Buffer.from(await renderToBuffer(doc));
}

export async function renderMonthlyReportPdfBuffer(input: {
  branchName: string;
  studentName: string;
  periodMonth: string;
  attendanceSummary: string;
  assignmentSummary: string;
  narrative: string;
}): Promise<Buffer> {
  const doc = (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <Text style={styles.brand}>BimbelKids OS — {input.branchName}</Text>
          <Text style={styles.subtitle}>Rapor Mini Perkembangan Siswa · Periode {input.periodMonth}</Text>
        </View>
        <Text style={styles.title}>{input.studentName}</Text>
        <View style={styles.row}>
          <Text>Ringkasan Kehadiran</Text>
          <Text>{input.attendanceSummary}</Text>
        </View>
        <View style={styles.row}>
          <Text>Ketuntasan Tugas</Text>
          <Text>{input.assignmentSummary}</Text>
        </View>
        <View style={styles.box}>
          <Text style={{ fontWeight: "bold", marginBottom: 4 }}>Catatan Perkembangan Tentor</Text>
          <Text>{input.narrative}</Text>
        </View>
        <Text style={styles.footer}>Terima kasih telah mempercayakan proses belajar ananda kepada kami.</Text>
      </Page>
    </Document>
  );
  return Buffer.from(await renderToBuffer(doc));
}
