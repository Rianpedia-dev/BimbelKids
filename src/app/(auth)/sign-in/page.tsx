"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, ShieldCheck, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { useDemoStore } from "@/context/demo-store";
import { loginSchema } from "@/lib/schemas";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import type { AppRole } from "@/types/domain";

export default function SignInPage() {
  const router = useRouter();
  const { setRole } = useDemoStore();
  const [email, setEmail] = React.useState("budi@bimbelkids.id");
  const [password, setPassword] = React.useState("Demo1234!");
  const [showPass, setShowPass] = React.useState(false);
  const [show2FA, setShow2FA] = React.useState(false);
  const [otp, setOtp] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);

  const loginAs = (role: AppRole, dest: string) => {
    setRole(role);
    toast.success(`Masuk mode demo sebagai ${role.replace("_", " ")}`);
    router.push(dest);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Periksa email dan password.");
      return;
    }
    setError(null);
    if (email.includes("owner") || email === "budi@bimbelkids.id") {
      setShow2FA(true);
      return;
    }
    loginAs("admin_branch", "/dashboard");
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 py-10">
      <Link href="/" className="mb-6 flex items-center gap-2.5">
        <div className="flex h-10 w-10 items-center justify-center rounded-[8px] bg-primary text-primary-foreground">
          <Sparkles className="h-5 w-5" />
        </div>
        <span className="text-xl font-semibold tracking-tight">BimbelKids OS</span>
      </Link>

      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl">{show2FA ? "Verifikasi 2FA Owner" : "Masuk ke Akun"}</CardTitle>
          <CardDescription>
            {show2FA
              ? "Masukkan 6 digit kode autentikator (demo: isi angka apa saja 6 digit)"
              : "Akses dashboard admin, portal tentor, atau portal orang tua."}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          {show2FA ? (
            <form
              className="space-y-4"
              onSubmit={(e) => {
                e.preventDefault();
                if (otp.trim().length !== 6) {
                  setError("Kode 2FA harus 6 digit.");
                  return;
                }
                loginAs("owner", "/dashboard");
              }}
            >
              <div className="flex items-center justify-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                  <ShieldCheck className="h-6 w-6" />
                </div>
              </div>
              <div className="flex flex-col items-center space-y-2">
                <Label htmlFor="otp">Kode OTP (6 digit)</Label>
                <InputOTP
                  id="otp"
                  maxLength={6}
                  value={otp}
                  onChange={(val) => setOtp(val.replace(/\D/g, ""))}
                >
                  <InputOTPGroup>
                    {[0, 1, 2, 3, 4, 5].map((i) => (
                      <InputOTPSlot key={i} index={i} className="size-10 text-base font-bold sm:size-12" />
                    ))}
                  </InputOTPGroup>
                </InputOTP>
                {error ? <p className="text-xs text-destructive">{error}</p> : null}
              </div>
              <Button type="submit" size="lg" className="min-h-[44px] w-full">
                Verifikasi & Masuk Dashboard
              </Button>
              <Button type="button" variant="ghost" className="w-full" onClick={() => setShow2FA(false)}>
                Kembali ke Login
              </Button>
            </form>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@email.com"
                  className="h-10"
                />
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="password">Password</Label>
                  <Link href="/forgot-password" className="text-xs font-medium text-primary hover:underline">
                    Lupa password?
                  </Link>
                </div>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPass ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="h-10 pr-10"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label="Tampilkan password"
                    onClick={() => setShowPass(!showPass)}
                    className="absolute right-1 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </Button>
                </div>
              </div>
              {error ? <p className="text-xs text-destructive">{error}</p> : null}
              <Button type="submit" size="lg" className="min-h-[44px] w-full">
                Masuk
              </Button>
            </form>
          )}

          <div className="flex items-center gap-3 py-1">
            <Separator className="flex-1" />
            <span className="text-[11px] uppercase text-muted-foreground">Akses Cepat Demo</span>
            <Separator className="flex-1" />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <Button variant="outline" size="sm" className="min-h-[38px]" onClick={() => loginAs("owner", "/dashboard")}>
              Owner
            </Button>
            <Button variant="outline" size="sm" className="min-h-[38px]" onClick={() => loginAs("admin_branch", "/dashboard")}>
              Admin Cabang
            </Button>
            <Button variant="outline" size="sm" className="min-h-[38px]" onClick={() => loginAs("tutor", "/tutor")}>
              Tentor (Mobile)
            </Button>
            <Button variant="outline" size="sm" className="min-h-[38px]" onClick={() => loginAs("parent", "/parent")}>
              Orang Tua
            </Button>
            <Button variant="outline" size="sm" className="col-span-2 min-h-[38px]" onClick={() => loginAs("student", "/student")}>
              Siswa (Aisyah)
            </Button>
          </div>

          <p className="text-center text-xs text-muted-foreground">
            Belum punya akun orang tua?{" "}
            <Link href="/sign-up" className="font-semibold text-primary hover:underline">
              Daftar di sini
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
