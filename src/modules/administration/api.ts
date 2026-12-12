import api from "@/api/api";
import type { Permission, Role } from "@/modules/auth/types";

const RBAC = "/api/v1/rbac";

export const listRoles = async () => (await api.get<Role[]>(`${RBAC}/roles`)).data;
export const createRole = (data: { name: string; description: string | null }) => api.post(`${RBAC}/roles`, data);
export const deleteRole = (name: string) => api.delete(`${RBAC}/roles/${name}`);
export const setRolePermissions = (name: string, permissionNames: string[]) =>
  api.put(`${RBAC}/roles/${name}/permissions`, permissionNames);

export const listPermissions = async () => (await api.get<Permission[]>(`${RBAC}/permissions`)).data;
export const createPermission = (data: { name: string; description: string | null }) => api.post(`${RBAC}/permissions`, data);
export const deletePermission = (name: string) => api.delete(`${RBAC}/permissions/${name}`);

export interface AuditEntry { id: string; actor_label: string; action: string; target: string; ip: string | null; created_at: string }
/** Proposed endpoint: payroll actions are audited but cannot be read yet. */
export const listAuditLog = async (page: number) =>
  (await api.get<{ items: AuditEntry[]; total: number; page: number; page_size: number }>("/api/v1/audit-logs", { params: { page } })).data;
