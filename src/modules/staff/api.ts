import api from "@/api/api";
import { downloadFile } from "@/lib/download";
import type { StaffUser } from "@/modules/auth/types";

export interface Department { id: number; name: string; description: string | null; created_at: string; updated_at: string }
export interface Unit { id: number; name: string; description: string | null; department_id: number | null }
export interface OrgInput { name: string; description: string | null }

export interface OnboardingBatch {
  id: number; original_filename: string; status: string; total_records: number; success_count: number;
  failure_count: number; error_report_url: string | null; credentials_report_url: string | null; created_at: string;
}
export interface OnboardingBatchDetail extends OnboardingBatch {
  errors: { id: number; row_number: number; row_identifier: string | null; field_name: string | null; error_message: string }[];
}

export interface NewStaff {
  sur_name: string; first_name: string; username: string; email?: string; ippis_number?: string;
  designation?: string; department_id?: number; unit_id?: number;
}
export type RegisteredStaff = StaffUser & { temporary_password: string | null; activation_email_sent: boolean };

const V1 = "/api/v1";
const get = async <T>(url: string, params?: object) => (await api.get<T>(url, { params })).data;

export const listDepartments = () => get<Department[]>(`${V1}/department`);
export const saveDepartment = (data: OrgInput, id?: number) =>
  id ? api.put(`${V1}/department/${id}`, data) : api.post(`${V1}/department`, data);

export const listUnits = () => get<Unit[]>(`${V1}/units`);
export const saveUnit = (data: OrgInput & { department_id: number }, id?: number) =>
  id ? api.put(`${V1}/units/${id}`, data) : api.post(`${V1}/units`, data);

export const listStaff = (skip: number, limit: number) => get<StaffUser[]>(`${V1}/users/users`, { skip, limit });
export const registerStaff = async (data: NewStaff) => (await api.post<RegisteredStaff>(`${V1}/auth/register`, data)).data;
export const assignRoles = (userId: number, role_ids: number[]) => api.post(`${V1}/users/${userId}/roles`, { role_ids });
/** Proposed endpoint: the API cannot revoke roles yet. */
export const removeRole = (userId: number, roleId: number) => api.delete(`${V1}/users/${userId}/roles/${roleId}`);
export const toggleSuperuser = (userId: number) => api.patch(`${V1}/users/${userId}/superuser`);

export const downloadTemplate = () => downloadFile(`${V1}/onboarding/template`, "onboarding_template.csv");
export const bulkUpload = (form: FormData) => api.post(`${V1}/onboarding/bulk-upload`, form, { timeout: 5 * 60_000 });
export const listOnboardingBatches = () => get<OnboardingBatch[]>(`${V1}/onboarding/batches`);
export const getOnboardingBatch = (id: number) => get<OnboardingBatchDetail>(`${V1}/onboarding/batches/${id}`);
export const resendActivation = (userId: number) => api.post(`${V1}/onboarding/users/${userId}/resend-activation`);
