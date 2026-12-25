"use client";

import { QRCodeSVG } from "qrcode.react";
import { Printer, RefreshCw, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Branch, Student } from "@/types/domain";

export function QrBadgeCard({
  student,
  branch,
  onRotate,
}: {
  student: Student;
  branch: Branch;
  onRotate?: () => void;
}) {
  return (
    <div className="space-y-3">
      <div className="print-card mx-auto w-full max-w-[320px] overflow-hidden rounded-2xl border bg-white text-slate-900 shadow-sm">
        <div className="flex items-center justify-between bg-primary px-5 py-3.5 text-primary-foreground">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-amber-300" />
            <span className="font-display text-sm font-bold">BimbelKids OS</span>
          </div>
          <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-medium">
            {branch.code}
          </span>
        </div>
        <div className="flex flex-col items-center px-6 py-6 text-center">
          <div className="rounded-2xl border-2 border-dashed border-primary/30 bg-slate-50 p-4">
            <QRCodeSVG value={student.qrPayload} size={160} level="M" includeMargin={false} />
          </div>
          <h3 className="mt-4 font-display text-xl font-bold text-slate-900">{student.nickname}</h3>
          <p className="text-xs text-slate-500">{student.fullName}</p>
          <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
            <span className="rounded-full bg-slate-100 px-3 py-1 font-mono text-xs font-semibold text-slate-700">
              {student.studentCode}
            </span>
            <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-medium text-amber-800">
              QR v{student.qrVersion}
            </span>
          </div>
          <p className="mt-3 text-[11px] text-slate-400">
            Scan di Tablet Kiosk {branch.name} saat tiba & pulang
          </p>
        </div>
      </div>
      <div className="no-print flex flex-wrap justify-center gap-2">
        <Button type="button" variant="outline" size="sm" onClick={() => window.print()}>
          <Printer className="mr-1.5 h-3.5 w-3.5" />
          Cetak Kartu
        </Button>
        {onRotate ? (
          <Button type="button" variant="outline" size="sm" onClick={onRotate}>
            <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
            Rotate QR
          </Button>
        ) : null}
      </div>
    </div>
  );
}
