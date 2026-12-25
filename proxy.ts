import { NextRequest, NextResponse } from "next/server";
import { getSessionCookie } from "better-auth/cookies";

/**
 * Next.js 16 request proxy — optimistic session redirect only.
 * Full DB session & RBAC authorization MUST still run in src/lib/dal.ts.
 *
 * Saat mode demo/preview frontend aktif (NEXT_PUBLIC_DEMO_MODE !== "false"),
 * proxy membiarkan akses halaman UI agar demo statis dapat ditinjau tanpa DB.
 * Aktifkan NEXT_PUBLIC_DEMO_MODE=false di produksi setelah DATABASE_URL terpasang.
 */
export async function proxy(request: NextRequest) {
  if (process.env.NEXT_PUBLIC_DEMO_MODE !== "false") {
    return NextResponse.next();
  }

  const sessionCookie = getSessionCookie(request);
  if (!sessionCookie) {
    const signInUrl = new URL("/sign-in", request.url);
    signInUrl.searchParams.set("callbackUrl", request.nextUrl.pathname);
    return NextResponse.redirect(signInUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/leads/:path*",
    "/students/:path*",
    "/schedules/:path*",
    "/attendance/:path*",
    "/learning/:path*",
    "/billing/:path*",
    "/reports/:path*",
    "/settings/:path*",
    "/tutor/:path*",
    "/parent/:path*",
    "/student/:path*",
  ],
};
