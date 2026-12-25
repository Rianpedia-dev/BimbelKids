import { createAccessControl } from "better-auth/plugins/access";
import { adminAc, defaultStatements, ownerAc } from "better-auth/plugins/organization/access";

export const statements = {
  ...defaultStatements,
  branch: ["read", "update"],
  master: ["create", "read", "update", "delete"],
  lead: ["create", "read", "update", "delete", "convert"],
  student: ["create", "read", "update", "delete", "read_pii"],
  enrollment: ["create", "read", "update", "adjust_quota"],
  schedule: ["create", "read", "update", "delete", "substitute"],
  attendance: ["create", "read", "update", "correct"],
  reschedule: ["create", "read", "approve", "cancel"],
  learning: ["create", "read", "update", "delete", "grade"],
  billing: ["create", "read", "update", "void", "export"],
  creditNote: ["request", "read", "approve"],
  report: ["create", "read", "update", "publish", "export"],
  notification: ["read", "retry"],
  audit: ["read", "export"],
} as const;

export const ac = createAccessControl(statements);

export const ownerRole = ac.newRole({
  ...ownerAc.statements,
  branch: ["read", "update"],
  master: ["create", "read", "update", "delete"],
  lead: ["create", "read", "update", "delete", "convert"],
  student: ["create", "read", "update", "delete", "read_pii"],
  enrollment: ["create", "read", "update", "adjust_quota"],
  schedule: ["create", "read", "update", "delete", "substitute"],
  attendance: ["create", "read", "update", "correct"],
  reschedule: ["create", "read", "approve", "cancel"],
  learning: ["create", "read", "update", "delete", "grade"],
  billing: ["create", "read", "update", "void", "export"],
  creditNote: ["request", "read", "approve"],
  report: ["create", "read", "update", "publish", "export"],
  notification: ["read", "retry"],
  audit: ["read", "export"],
});

export const adminBranchRole = ac.newRole({
  ...adminAc.statements,
  branch: ["read"],
  master: ["create", "read", "update"],
  lead: ["create", "read", "update", "delete", "convert"],
  student: ["create", "read", "update", "read_pii"],
  enrollment: ["create", "read", "update", "adjust_quota"],
  schedule: ["create", "read", "update", "delete", "substitute"],
  attendance: ["create", "read", "update", "correct"],
  reschedule: ["create", "read", "approve", "cancel"],
  learning: ["create", "read", "update", "delete"],
  billing: ["create", "read", "update", "export"],
  creditNote: ["request", "read"],
  report: ["create", "read", "update", "export"],
  notification: ["read", "retry"],
  audit: ["read"],
});

export const tutorRole = ac.newRole({
  branch: ["read"],
  master: ["read"],
  lead: ["read", "update"],
  student: ["read"],
  enrollment: ["read"],
  schedule: ["read"],
  attendance: ["create", "read", "update"],
  reschedule: ["create", "read"],
  learning: ["create", "read", "update", "delete", "grade"],
  report: ["create", "read", "update"],
});

export const parentRole = ac.newRole({
  master: ["read"],
  student: ["read", "update"],
  enrollment: ["read"],
  schedule: ["read"],
  attendance: ["read"],
  reschedule: ["create", "read", "cancel"],
  learning: ["read"],
  billing: ["read"],
  creditNote: ["read"],
  report: ["read", "export"],
});

export const studentRole = ac.newRole({
  student: ["read"],
  enrollment: ["read"],
  schedule: ["read"],
  learning: ["read"],
});

export const ROLE_MAP = {
  owner: ownerRole,
  admin_branch: adminBranchRole,
  tutor: tutorRole,
  parent: parentRole,
  student: studentRole,
} as const;

export type BimbelRoleName = keyof typeof ROLE_MAP;
