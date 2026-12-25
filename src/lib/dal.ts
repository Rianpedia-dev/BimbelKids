import { and, eq, isNull } from "drizzle-orm";
import { headers } from "next/headers";
import { db } from "@/db";
import {
  branches,
  classSessions,
  kioskDevices,
  member,
  parentProfiles,
  parentStudentLinks,
} from "@/db/schema";
import { auth } from "@/lib/auth";
import { hashWithPepper } from "@/lib/crypto";
import { AppError } from "@/lib/errors";
import { ROLE_MAP, type BimbelRoleName, type statements } from "@/lib/permissions";

export interface AuthenticatedContext {
  userId: string;
  userEmail: string;
  userName: string;
  activeOrganizationId: string;
  branchId: string;
  branchCode: string;
  branchTimezone: string;
  role: BimbelRoleName;
}

export async function requireSession() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    throw new AppError("UNAUTHORIZED", 401, "Sesi login diperlukan.");
  }
  return session;
}

export async function requireActiveBranch(): Promise<AuthenticatedContext> {
  const session = await requireSession();
  const activeOrgId = session.session.activeOrganizationId;

  const memberships = await db
    .select()
    .from(member)
    .where(
      activeOrgId
        ? and(eq(member.userId, session.user.id), eq(member.organizationId, activeOrgId))
        : eq(member.userId, session.user.id)
    )
    .limit(1);

  const activeMember = memberships[0];
  if (!activeMember) {
    throw new AppError("FORBIDDEN_BRANCH", 403, "Anda tidak terdaftar pada cabang aktif.");
  }

  const [branch] = await db
    .select()
    .from(branches)
    .where(eq(branches.organizationId, activeMember.organizationId))
    .limit(1);

  if (!branch || !branch.isActive) {
    throw new AppError("BRANCH_NOT_FOUND", 404, "Cabang tidak ditemukan atau non-aktif.");
  }

  const roleName = (activeMember.role in ROLE_MAP ? activeMember.role : "parent") as BimbelRoleName;

  return {
    userId: session.user.id,
    userEmail: session.user.email,
    userName: session.user.name,
    activeOrganizationId: activeMember.organizationId,
    branchId: branch.id,
    branchCode: branch.code,
    branchTimezone: branch.timezone,
    role: roleName,
  };
}

export async function requirePermission<R extends keyof typeof statements>(
  resource: R,
  actions: readonly (typeof statements)[R][number][]
): Promise<AuthenticatedContext> {
  const ctx = await requireActiveBranch();
  const roleDef = ROLE_MAP[ctx.role];
  const result = roleDef.authorize({ [resource]: [...actions] } as never);
  if (!result.success) {
    throw new AppError(
      "FORBIDDEN_RESOURCE",
      403,
      `Peran ${ctx.role} tidak memiliki izin (${String(resource)}:${actions.join(",")}).`
    );
  }
  return ctx;
}

export async function assertParentOfStudent(userId: string, studentId: string): Promise<void> {
  const [parent] = await db
    .select({ id: parentProfiles.id })
    .from(parentProfiles)
    .where(eq(parentProfiles.userId, userId))
    .limit(1);
  if (!parent) {
    throw new AppError("FORBIDDEN_RESOURCE", 403, "Profil orang tua tidak ditemukan.");
  }
  const [link] = await db
    .select({ id: parentStudentLinks.id })
    .from(parentStudentLinks)
    .where(and(eq(parentStudentLinks.parentId, parent.id), eq(parentStudentLinks.studentId, studentId)))
    .limit(1);
  if (!link) {
    throw new AppError("FORBIDDEN_RESOURCE", 403, "Anda tidak memiliki akses ke data siswa ini.");
  }
}

export async function assertTutorAssignedToSession(userId: string, sessionId: string): Promise<void> {
  const [ses] = await db
    .select({ tutorId: classSessions.tutorId })
    .from(classSessions)
    .where(eq(classSessions.id, sessionId))
    .limit(1);
  if (!ses || ses.tutorId !== userId) {
    throw new AppError("FORBIDDEN_RESOURCE", 403, "Anda tidak ditugaskan pada sesi kelas ini.");
  }
}

export function assertResourceInBranch(entityBranchId: string, activeBranchId: string): void {
  if (entityBranchId !== activeBranchId) {
    throw new AppError("FORBIDDEN_BRANCH", 403, "Resource berada di luar cabang aktif Anda.");
  }
}

export async function requireKioskDevice(request: Request, branchSlug: string) {
  const rawToken =
    request.headers.get("x-kiosk-token") ??
    request.headers.get("cookie")?.match(/bk_kiosk_token=([^;]+)/)?.[1];
  if (!rawToken) {
    throw new AppError("UNAUTHORIZED", 401, "Token perangkat kiosk diperlukan.");
  }
  const [branch] = await db
    .select()
    .from(branches)
    .where(eq(branches.slug, branchSlug))
    .limit(1);
  if (!branch || !branch.isActive) {
    throw new AppError("NOT_FOUND", 404, "Cabang kiosk tidak ditemukan.");
  }
  const tokenHash = hashWithPepper(decodeURIComponent(rawToken));
  const [device] = await db
    .select()
    .from(kioskDevices)
    .where(
      and(
        eq(kioskDevices.branchId, branch.id),
        eq(kioskDevices.tokenHash, tokenHash),
        isNull(kioskDevices.revokedAt)
      )
    )
    .limit(1);
  if (!device) {
    throw new AppError("UNAUTHORIZED", 401, "Token kiosk tidak valid atau sudah di-revoke.");
  }

  await db
    .update(kioskDevices)
    .set({ lastSeenAt: new Date() })
    .where(eq(kioskDevices.id, device.id));

  return { device, branch };
}
