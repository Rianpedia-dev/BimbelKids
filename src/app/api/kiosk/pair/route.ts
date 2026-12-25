import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { kioskDevices } from "@/db/schema";
import { writeAuditLog } from "@/lib/audit";
import { generateOpaqueToken, hashWithPepper } from "@/lib/crypto";
import { requirePermission } from "@/lib/dal";
import { toErrorResponse } from "@/lib/errors";

const pairSchema = z.object({
  name: z.string().min(2).max(80),
  location: z.string().min(2).max(100).default("Lobby Utama"),
});

export async function POST(request: Request) {
  try {
    const ctx = await requirePermission("master", ["create"]);
    const body = pairSchema.parse(await request.json());

    const rawToken = generateOpaqueToken(32);
    const tokenHash = hashWithPepper(rawToken);

    const [device] = await db
      .insert(kioskDevices)
      .values({
        branchId: ctx.branchId,
        name: body.name,
        location: body.location,
        tokenHash,
      })
      .returning({ id: kioskDevices.id, name: kioskDevices.name, location: kioskDevices.location });

    await writeAuditLog(db, {
      branchId: ctx.branchId,
      actorId: ctx.userId,
      actorRole: ctx.role,
      action: "kiosk.pair",
      entityType: "kiosk_device",
      entityId: device.id,
      afterJson: { name: device.name, location: device.location },
      reason: "Pairing perangkat tablet kiosk baru",
    });

    const response = NextResponse.json({ ok: true, device, token: rawToken }, { status: 201 });
    response.cookies.set("bk_kiosk_token", rawToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: 60 * 60 * 24 * 365,
      path: "/",
    });
    return response;
  } catch (error) {
    return toErrorResponse(error);
  }
}
