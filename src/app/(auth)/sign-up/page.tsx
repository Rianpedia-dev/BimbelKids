"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Sparkles } from "lucide-react";
import { toast } from "sonner";
import { signUpParentSchema } from "@/lib/schemas";
import { useDemoStore } from "@/context/demo-store";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";

export default function SignUpPage() {
  const router = useRouter();
  const { setRole } = useDemoStore();
  const [form, setForm] = React.useState({
    fullName: "",
    phoneWa: "",
    email: "",
    password: "",
    agreePrivacy: false,
  });
  const [errors, setErrors] = React.useState<Record<string, string>>({});

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = signUpParentSchema.safeParse(form);
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "form");
        if (!next[key]) next[key] = issue.message;
      }
      setErrors(next);
      return;
    }
    setErrors({});
    setRole("parent");
    toast.success("Akun orang tua berhasil dibuat (mode demo).");
    router.push("/parent");
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 py-10">
      <Link href="/" className="mb-6 flex items-center gap-2.5">
        <div className="flex h-10 w-10 items-center justify-center rounded-[8px] bg-primary text-primary-foreground">
          <Sparkles className="h-5 w-5" />
        </div>
        <span className="text-xl font-semibold">BimbelKids OS</span>
      </Link>
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl">Daftar Akun Orang Tua</CardTitle>
          <CardDescription>Pantau kehadiran real-time, tagihan, dan rapor ananda dari satu akun.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="fullName">Nama Lengkap</Label>
              <Input
                id="fullName"
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                placeholder="Ibu / Bapak..."
              />
              {errors.fullName ? <p className="text-xs text-destructive">{errors.fullName}</p> : null}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="phoneWa">Nomor WhatsApp</Label>
              <Input
                id="phoneWa"
                value={form.phoneWa}
                onChange={(e) => setForm({ ...form, phoneWa: e.target.value })}
                placeholder="0812xxxxxxxx"
              />
              {errors.phoneWa ? <p className="text-xs text-destructive">{errors.phoneWa}</p> : null}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="nama@email.com"
              />
              {errors.email ? <p className="text-xs text-destructive">{errors.email}</p> : null}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="Minimal 8 karakter"
              />
              {errors.password ? <p className="text-xs text-destructive">{errors.password}</p> : null}
            </div>
            <label className="flex items-start gap-2.5 text-xs leading-relaxed text-muted-foreground">
              <Checkbox
                checked={form.agreePrivacy}
                onCheckedChange={(v) => setForm({ ...form, agreePrivacy: Boolean(v) })}
                className="mt-0.5"
              />
              <span>
                Saya menyetujui{" "}
                <Link href="/kebijakan-privasi" className="font-medium text-primary underline">
                  Kebijakan Privasi & Pemrosesan Data Anak (UU PDP)
                </Link>
                .
              </span>
            </label>
            {errors.agreePrivacy ? <p className="text-xs text-destructive">{errors.agreePrivacy}</p> : null}
            <Button type="submit" size="lg" className="min-h-[44px] w-full">
              Buat Akun Orang Tua
            </Button>
            <p className="text-center text-xs text-muted-foreground">
              Sudah punya akun?{" "}
              <Link href="/sign-in" className="font-semibold text-primary hover:underline">
                Masuk
              </Link>
            </p>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
