"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MailCheck, UserCheck } from "lucide-react";
import { toast } from "sonner";
import { useDemoStore } from "@/context/demo-store";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

export default function AcceptInvitePage() {
  const router = useRouter();
  const { setRole } = useDemoStore();
  const [password, setPassword] = React.useState("");

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-10">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-300">
            <UserCheck className="h-6 w-6" />
          </div>
          <CardTitle className="text-xl">Terima Undangan Staf</CardTitle>
          <CardDescription>
            Anda diundang bergabung sebagai <strong>Tentor</strong> di <strong>BimbelKids Dago (BDG01)</strong>.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              setRole("tutor");
              toast.success("Undangan diterima. Selamat bergabung!");
              router.push("/tutor");
            }}
          >
            <Alert>
              <MailCheck className="h-4 w-4 text-primary" />
              <AlertDescription className="text-xs">
                Email: <strong className="text-foreground">fajar@bimbelkids.id</strong> • Berlaku 72 jam
              </AlertDescription>
            </Alert>
            <div className="space-y-1.5">
              <Label htmlFor="pw">Buat Password Baru</Label>
              <Input
                id="pw"
                type="password"
                required
                minLength={8}
                placeholder="Minimal 8 karakter"
                className="h-10"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            <Button type="submit" size="lg" className="min-h-[44px] w-full">
              Aktifkan Akun & Masuk Portal Tentor
            </Button>
            <Link
              href="/sign-in"
              className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "w-full text-xs text-muted-foreground")}
            >
              Sudah punya akun? Masuk
            </Link>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
