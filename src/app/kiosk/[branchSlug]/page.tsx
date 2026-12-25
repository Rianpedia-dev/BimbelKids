"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Delete,
  KeyRound,
  LogOut,
  QrCode,
  Sparkles,
  Wifi,
} from "lucide-react";
import { useDemoStore, type KioskCheckResult } from "@/context/demo-store";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";

const PICKUP_OPTIONS = ["Mama / Ibu", "Papa / Ayah", "Kakek / Nenek", "Wali / Lainnya"];

export default function KioskPage() {
  const params = useParams<{ branchSlug: string }>();
  const branchSlug = params.branchSlug ?? "kemang";
  const { branches, students, processKioskCheck } = useDemoStore();
  const branch = branches.find((b) => b.slug === branchSlug) ?? branches[0];
  const branchStudents = students.filter((s) => s.branchId === branch.id);

  const [mode, setMode] = React.useState<"qr" | "pin">("qr");
  const [qrInput, setQrInput] = React.useState("");
  const [pin, setPin] = React.useState("");
  const [pickedUpBy, setPickedUpBy] = React.useState(PICKUP_OPTIONS[0]);
  const [result, setResult] = React.useState<KioskCheckResult | null>(null);
  const [clock, setClock] = React.useState("");

  React.useEffect(() => {
    const tick = () => {
      const now = new Date();
      setClock(
        new Intl.DateTimeFormat("id-ID", {
          weekday: "short",
          day: "numeric",
          month: "short",
          hour: "2-digit",
          minute: "2-digit",
          hour12: false,
          timeZone: branch.timezone,
        })
          .format(now)
          .replace(/\./g, ":")
      );
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [branch.timezone]);

  const showOutcome = (res: KioskCheckResult) => {
    setResult(res);
    setPin("");
    setQrInput("");
    window.setTimeout(() => setResult(null), 4500);
  };

  const handlePinDigit = (d: string) => {
    if (pin.length >= 6) return;
    const next = pin + d;
    setPin(next);
    if (next.length === 6) {
      const res = processKioskCheck({ branchSlug: branch.slug, pin: next, pickedUpBy });
      showOutcome(res);
    }
  };

  const handleQrSubmit = (code?: string) => {
    const val = (code ?? qrInput).trim();
    if (!val) return;
    const res = processKioskCheck({ branchSlug: branch.slug, codeOrQr: val, pickedUpBy });
    showOutcome(res);
  };

  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-background text-foreground">
      {/* Top Bar */}
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-card px-4 py-3 sm:px-6 sm:py-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[8px] bg-primary text-primary-foreground">
            <Sparkles className="h-5 w-5" />
          </div>
          <div className="leading-tight">
            <h1 className="text-base font-semibold sm:text-lg">{branch.name}</h1>
            <p className="text-xs text-muted-foreground">Tablet Kiosk · {branch.code}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="secondary" className="hidden h-8 gap-1.5 rounded-full px-3 text-xs sm:inline-flex">
            <Clock className="h-3.5 w-3.5 text-muted-foreground" />
            <span className="tabular-nums">{clock}</span>
          </Badge>
          <Badge
            variant="outline"
            className="h-8 gap-1.5 rounded-full border-status-ok/30 bg-status-ok/10 px-3 text-xs font-medium text-status-ok"
          >
            <Wifi className="h-3.5 w-3.5" />
            Online
          </Badge>
          <Link
            href="/dashboard"
            className={cn(buttonVariants({ variant: "outline", size: "sm" }), "h-8")}
          >
            <ArrowLeft className="mr-1 h-3.5 w-3.5" />
            Keluar
          </Link>
        </div>
      </header>

      {/* Main Content */}
      <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center px-4 py-6 sm:px-6 sm:py-8">
        {result ? (
          <Card
            role="status"
            aria-live="polite"
            className={cn(
              "mb-6 w-full max-w-xl border-2 py-0 text-center text-white",
              result.outcome === "check_in" && "border-status-ok bg-status-ok",
              result.outcome === "check_out" && "border-status-info bg-status-info",
              result.outcome === "cooldown" && "border-status-warn bg-status-warn",
              result.outcome === "not_found" && "border-status-danger bg-status-danger"
            )}
          >
            <CardContent className="p-6 sm:p-8">
              <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-white/20">
                {result.outcome === "check_out" ? (
                  <LogOut className="h-7 w-7" />
                ) : result.outcome === "not_found" || result.outcome === "cooldown" ? (
                  <AlertCircle className="h-7 w-7" />
                ) : (
                  <CheckCircle2 className="h-7 w-7" />
                )}
              </div>
              <h2 className="text-2xl font-semibold sm:text-3xl">
                {result.outcome === "check_in" && `Halo, ${result.studentNickname}!`}
                {result.outcome === "check_out" && `Hati-hati di jalan, ${result.studentNickname}!`}
                {result.outcome === "cooldown" && `Sudah Tercatat, ${result.studentNickname}`}
                {result.outcome === "not_found" && "Belum Ditemukan"}
              </h2>
              <p className="mt-2 text-sm text-white/90 sm:text-base">{result.message}</p>
              {result.timeLabel ? (
                <Badge
                  variant="secondary"
                  className="mt-3 rounded-full bg-black/20 px-4 py-1 text-sm font-medium text-white tabular-nums"
                >
                  Pukul {result.timeLabel}
                </Badge>
              ) : null}
            </CardContent>
          </Card>
        ) : null}

        {/* Mode Switcher */}
        <div className="mb-6 grid w-full max-w-md grid-cols-2 gap-1.5 rounded-[10px] border border-border bg-subtle p-1">
          <Button
            type="button"
            variant={mode === "qr" ? "default" : "ghost"}
            onClick={() => setMode("qr")}
            className="min-h-[46px] text-xs font-semibold sm:text-sm"
          >
            <QrCode className="mr-1.5 h-4 w-4" />
            Scan QR
          </Button>
          <Button
            type="button"
            variant={mode === "pin" ? "default" : "ghost"}
            onClick={() => setMode("pin")}
            className="min-h-[46px] text-xs font-semibold sm:text-sm"
          >
            <KeyRound className="mr-1.5 h-4 w-4" />
            PIN 6 Digit
          </Button>
        </div>

        <div className="grid w-full grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-12">
          <Card className="py-0 lg:col-span-7">
            <CardContent className="p-4 sm:p-6">
              {mode === "qr" ? (
                <div className="space-y-5 text-center">
                  <div className="mx-auto flex h-52 w-full max-w-xs flex-col items-center justify-center rounded-[12px] border-2 border-dashed border-primary/35 bg-accent p-4 sm:h-56">
                    <QrCode className="mb-3 h-14 w-14 text-primary" />
                    <p className="text-sm font-semibold text-foreground">
                      Arahkan Kartu QR ke Kamera
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Atau ketik kode siswa di bawah ini.
                    </p>
                  </div>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleQrSubmit();
                    }}
                    className="flex flex-col gap-2 sm:flex-row"
                  >
                    <Input
                      value={qrInput}
                      onChange={(e) => setQrInput(e.target.value)}
                      placeholder="cth. STD-JKT01-0001"
                      className="h-12 font-mono text-sm"
                    />
                    <Button type="submit" size="lg" className="min-h-[48px] px-6 font-semibold">
                      Scan
                    </Button>
                  </form>
                </div>
              ) : (
                <div className="space-y-5">
                  <div className="text-center">
                    <p className="text-sm font-semibold text-foreground">
                      Masukkan 6 Digit PIN Anak
                    </p>
                    <div
                      className="mt-3 flex justify-center gap-2 sm:gap-2.5"
                      aria-label={`${pin.length} dari 6 digit terisi`}
                    >
                      {Array.from({ length: 6 }).map((_, idx) => (
                        <div
                          key={idx}
                          className={cn(
                            "flex h-12 w-10 items-center justify-center rounded-[8px] border-2 text-2xl font-semibold",
                            pin[idx]
                              ? "border-primary bg-accent text-primary"
                              : "border-border bg-subtle text-muted-foreground"
                          )}
                        >
                          {pin[idx] ? "•" : ""}
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="mx-auto grid max-w-[270px] grid-cols-3 gap-2 sm:gap-3">
                    {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((digit) => (
                      <Button
                        key={digit}
                        type="button"
                        variant="outline"
                        onClick={() => handlePinDigit(digit)}
                        className="h-[58px] w-full rounded-[10px] bg-subtle text-2xl font-semibold hover:bg-accent active:scale-95 sm:h-[64px]"
                      >
                        {digit}
                      </Button>
                    ))}
                    <Button
                      type="button"
                      variant="destructive"
                      onClick={() => setPin("")}
                      className="h-[58px] w-full rounded-[10px] text-xs font-semibold sm:h-[64px]"
                    >
                      Ulang
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => handlePinDigit("0")}
                      className="h-[58px] w-full rounded-[10px] bg-subtle text-2xl font-semibold hover:bg-accent active:scale-95 sm:h-[64px]"
                    >
                      0
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      aria-label="Hapus digit"
                      onClick={() => setPin((p) => p.slice(0, -1))}
                      className="h-[58px] w-full rounded-[10px] sm:h-[64px]"
                    >
                      <Delete className="h-5 w-5" />
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="py-0 lg:col-span-5">
            <CardContent className="space-y-4 p-5">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Penjemput
                </p>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  {PICKUP_OPTIONS.map((opt) => (
                    <Button
                      key={opt}
                      type="button"
                      variant={pickedUpBy === opt ? "default" : "outline"}
                      size="sm"
                      onClick={() => setPickedUpBy(opt)}
                      className="min-h-[40px] rounded-[8px] text-xs font-medium"
                    >
                      {opt}
                    </Button>
                  ))}
                </div>
              </div>

              <Separator />

              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Pilih Cepat (Demo)
                </p>
                <div className="space-y-2">
                  {branchStudents.map((s) => (
                    <Button
                      key={s.id}
                      type="button"
                      variant="outline"
                      onClick={() => handleQrSubmit(s.studentCode)}
                      className="flex h-auto w-full items-center justify-between rounded-[8px] bg-subtle/60 px-3 py-2.5 text-left text-xs hover:bg-accent"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-foreground">{s.nickname}</p>
                        <p className="font-mono text-[11px] text-muted-foreground tabular-nums">
                          {s.studentCode} · PIN {s.kioskDemoPin}
                        </p>
                      </div>
                      <QrCode className="h-4 w-4 shrink-0 text-primary" />
                    </Button>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
