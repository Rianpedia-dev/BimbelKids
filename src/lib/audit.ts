import type { DbTransaction } from "@/db";
import { db } from "@/db";
import { auditLogs } from "@/db/schema";

export interface AuditInput {
  branchId?: string | null;
  actorId?: string | null;
  actorRole: string;
  action: string;
  entityType: string;
  entityId?: string | null;
  beforeJson?: unknown;
  afterJson?: unknown;
  reason?: string | null;
  ipAddress?: string | null;
  userAgent?: string | null;
}

export async function writeAuditLog(txOrDb: DbTransaction | typeof db, input: AuditInput) {
  await txOrDb.insert(auditLogs).values({
    branchId: input.branchId ?? null,
    actorId: input.actorId ?? null,
    actorRole: input.actorRole,
    action: input.action,
    entityType: input.entityType,
    entityId: input.entityId ?? null,
    beforeJson: input.beforeJson ?? null,
    afterJson: input.afterJson ?? null,
    reason: input.reason ?? null,
    ipAddress: input.ipAddress ?? null,
    userAgent: input.userAgent ?? null,
  });
}
