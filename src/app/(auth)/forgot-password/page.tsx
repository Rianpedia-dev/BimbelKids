"use client";

import * as React from "react";
import Link from "next/link";
import { CheckCircle2, Mail } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

export default function ForgotPasswordPage() {
  const [email, setEmail] = React.useState("");
  const [sent, setSent] = React.useState(false);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-10">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            {sent ? <CheckCircle2 className="h-6 w-6" /> : <Mail className="h-6 w-6" />}
          </div>
          <CardTitle className="text-xl">{sent ? "Tautan Reset Terkirim" : "Lupa Password"}</CardTitle>
          <CardDescription>
            {sent
              ? `Jika email ${email} terdaftar, tautan reset password berlaku selama 60 menit telah dikirim.`
              : "Masukkan email akun Anda untuk menerima tautan pengaturan ulang password."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {sent ? (
            <Link href="/sign-in" className={cn(buttonVariants({ size: "lg" }), "min-h-[44px] w-full")}>
              Kembali ke Halaman Masuk
            </Link>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (email.trim()) setSent(true);
              }}
              className="space-y-4"
            >
              <div className="space-y-1.5">
                <Label htmlFor="email">Email Terdaftar</Label>
                <Input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@email.com"
                  className="h-10"
                />
              </div>
              <Button type="submit" size="lg" className="min-h-[44px] w-full">
                Kirim Tautan Reset
              </Button>
              <Link
                href="/sign-in"
                className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "w-full text-xs text-muted-foreground")}
              >
                Kembali ke Login
              </Link>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
