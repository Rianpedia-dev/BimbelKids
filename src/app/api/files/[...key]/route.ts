import { NextResponse } from "next/server";
import { requireActiveBranch } from "@/lib/dal";
import { AppError, toErrorResponse } from "@/lib/errors";
import { createPresignedDownload } from "@/lib/storage";

export async function GET(
  _request: Request,
  context: { params: Promise<{ key: string[] }> }
) {
  try {
    const ctx = await requireActiveBranch();
    const { key } = await context.params;
    const objectKey = key.join("/");

    // Tenant isolation guard: key harus berada di dalam prefix cabang aktif
    if (!objectKey.startsWith(`tenants/${ctx.branchId}/`)) {
      throw new AppError("FORBIDDEN_RESOURCE", 403, "Anda tidak memiliki akses ke file cabang lain.");
    }

    const signedUrl = await createPresignedDownload(objectKey);
    const res = NextResponse.redirect(signedUrl, 302);
    res.headers.set("Cache-Control", "private, no-store");
    return res;
  } catch (error) {
    return toErrorResponse(error);
  }
}
