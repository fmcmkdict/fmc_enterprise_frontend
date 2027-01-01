import api from "@/api/api";
import type { Permission, Role, UserAccess } from "@/modules/auth/types";

const RBAC = "/api/v1/rbac";

export interface LocationImportResult {
  states_created: number;
  states_existing: number;
  local_govts_created: number;
  local_govts_existing: number;
  duplicate_rows: number;
}

export async function uploadLocations(file: File) {
  if (!/\.xlsx?$/i.test(file.name)) throw new Error("Choose an .xlsx or .xls file.");
  if (!file.size) throw new Error("The selected file is empty.");
  if (file.size > 2 * 1024 * 1024) throw new Error("The file exceeds the 2 MB limit.");

  const form = new FormData();
  form.append("file", file);
  const { data } = await api.post<LocationImportResult>("/api/v1/locations/upload", form, {
    timeout: 120_000,
  });
  return data;
}

export interface ActivationResend {
  message: string;
  user_id: number;
  issued_at: string;
  expires_at: string;
}

/** Emails a new activation link and invalidates the previous one. */
export const resendActivation = async (user_id: number) =>
  (await api.post<ActivationResend>(`/api/v1/onboarding/users/${user_id}/resend-activation`)).data;

/** Finds one user by IPPIS number, with their roles and flattened permissions. */
export const searchUserByIppis = async (ippis_number: string) =>
  (await api.get<UserAccess>("/api/v1/users/search", { params: { ippis_number } })).data;

export const listRoles = async () => (await api.get<Role[]>(`${RBAC}/roles`)).data;
export const createRole = (data: { name: string; description: string | null }) => api.post(`${RBAC}/roles`, data);
export const deleteRole = (name: string) => api.delete(`${RBAC}/roles/${name}`);
export const setRolePermissions = (name: string, permissionNames: string[]) =>
  api.put(`${RBAC}/roles/${name}/permissions`, permissionNames);

/** Takes one role away from a user, by ids. Roles are added through `assignRoles`. */
export const revokeUserRole = (userId: number, roleId: number) =>
  api.delete<UserAccess>(`${RBAC}/users/${userId}/roles/${roleId}`);

export const listPermissions = async () => (await api.get<Permission[]>(`${RBAC}/permissions`)).data;
export const createPermission = (data: { name: string; description: string | null }) => api.post(`${RBAC}/permissions`, data);
export const deletePermission = (name: string) => api.delete(`${RBAC}/permissions/${name}`);

export interface AuditEntry { id: string; actor_label: string; action: string; target: string; ip: string | null; created_at: string }
/** Proposed endpoint: payroll actions are audited but cannot be read yet. */
export const listAuditLog = async (page: number) =>
  (await api.get<{ items: AuditEntry[]; total: number; page: number; page_size: number }>("/api/v1/audit-logs", { params: { page } })).data;
