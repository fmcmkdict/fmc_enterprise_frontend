import type { Access, AccessRule, Permission, Principal } from "./types";

function hasPermission(user: Principal, permission: Permission) {
  if (user.permission_names.includes(permission)) return true;
  // The payslip API treats payslip:manage as a superset of payslip:*.
  return permission.startsWith("payslip:") && user.permission_names.includes("payslip:manage");
}

function matches(user: Principal, rule: AccessRule) {
  const roleOk = !rule.anyRole?.length || rule.anyRole.some((r) => user.role_names.includes(r));
  const permissionOk =
    !rule.anyPermission?.length || rule.anyPermission.some((p) => hasPermission(user, p));
  return roleOk && permissionOk;
}

/**
 * Mirrors the backend for navigation and UX only; the API stays the authority.
 * No rule means "any signed-in user".
 */
export function can(user: Principal | null | undefined, access?: Access): boolean {
  if (!user) return false;
  if (!access || user.is_superuser) return true;
  return Array.isArray(access) ? access.some((r) => matches(user, r)) : matches(user, access);
}

/** True unless the API sends scoped assignments and none of them has a scope. */
export function hasOrgScope(user: Principal) {
  if (user.is_superuser || !user.role_assignments) return true;
  return user.role_assignments.some((a) => a.department_id !== null || a.unit_id !== null);
}
