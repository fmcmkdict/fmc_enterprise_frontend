import type { Access } from "./types";

/**
 * Every access rule in one place, mirroring the guards in the FastAPI app.
 * When the backend moves to permission-only checks, drop `anyRole` here.
 */
const ORG_ROLES = ["system_admin", "hr_admin", "hr_officer"];
const ONBOARDING_ROLES = ["system_admin", "super_admin", "hr_admin"];

export const rules = {
  payroll: {
    viewAll: { anyPermission: ["payslip:view_all"] },
    upload: { anyPermission: ["payslip:upload"] },
    process: { anyPermission: ["payslip:process"] },
    review: { anyPermission: ["payslip:review"] },
    approve: { anyPermission: ["payslip:approve"] },
    reject: { anyPermission: ["payslip:reject"] },
    publish: { anyPermission: ["payslip:publish"] },
    cancel: { anyPermission: ["payslip:manage"] },
    archive: { anyPermission: ["payslip:archive"] },
    remove: { anyPermission: ["payslip:delete"] },
    download: { anyPermission: ["payslip:download"] },
    email: { anyPermission: ["payslip:email"] },
    replace: { anyPermission: ["payslip:replace"] },
  },
  leave: {
    // Proposed permissions: the leave backend does not exist yet.
    viewDepartment: { anyPermission: ["leave:view_department", "leave:review"] },
    review: { anyPermission: ["leave:review"] },
    recommend: { anyPermission: ["leave:recommend"] },
    approve: { anyPermission: ["leave:approve"] },
    manage: { anyPermission: ["leave:manage"] },
  },
  staff: {
    list: { anyPermission: ["user:manage"] },
    register: { anyRole: ["system_admin"], anyPermission: ["user:manage"] },
    onboarding: { anyRole: ONBOARDING_ROLES, anyPermission: ["user:manage"] },
    orgView: {
      anyRole: ORG_ROLES,
      anyPermission: ["department:manage", "department:view", "department:create", "department:update"],
    },
    orgWrite: {
      anyRole: ORG_ROLES,
      anyPermission: ["department:manage", "department:create", "department:update"],
    },
  },
  admin: {
    rbac: { anyRole: ["system_admin"], anyPermission: ["user:manage", "role:manage"] },
    assignRoles: { anyRole: ["system_admin"], anyPermission: ["user:manage"] },
    audit: { anyPermission: ["audit:view"] },
  },
} satisfies Record<string, Record<string, Access>>;
