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

/** The eight states in the API's `ActivationStatus` enum. */
export const ACTIVATION_STATUSES = [
  "PENDING", "EXPIRED", "ACTIVATED", "PASSWORD_CHANGE_REQUIRED",
  "PASSWORD_EXPIRED", "SETUP_COMPLETE", "NOT_REQUIRED", "UNKNOWN",
] as const;
export type ActivationStatus = (typeof ACTIVATION_STATUSES)[number];

/** `ActivationRead` in the API: one account's onboarding state. */
export interface ActivationRead {
  user_id: number; username: string; email: string | null; batch_id: number | null;
  is_active: boolean; activation_method: string; must_change_password: boolean;
  temporary_password_expires_at: string | null; temporary_password_claimed_at: string | null;
  activation_status: ActivationStatus; activation_issued_at: string | null;
  activation_sent_at: string | null; activation_expires_at: string | null;
  activated_at: string | null; has_valid_token: boolean;
}

/** `ActivationPage` in the API: `total` counts every match, `items` only this page. */
export interface ActivationPage { total: number; items: ActivationRead[] }

/** `ActivationSummary` in the API: counts per account state, plus usable invitations. */
export interface ActivationSummary {
  total_accounts: number; email_activation_required: number; password_change_required: number;
  password_expired: number; setup_complete: number; activated: number; pending: number;
  expired: number; not_required: number; unknown: number; valid_outstanding_tokens: number;
  /** Null when there is nothing to measure. */
  activation_rate: number | null;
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

export interface StaffListParams { search: string; skip: number; limit: number }
export interface UserPage { total: number; items: StaffUser[] }

export const listStaff = async (params: StaffListParams, signal?: AbortSignal) =>
  (await api.get<UserPage>(`${V1}/users`, { params, signal })).data;

export const registerStaff = async (data: NewStaff) => (await api.post<RegisteredStaff>(`${V1}/auth/register`, data)).data;
export const assignRoles = (userId: number, role_ids: number[]) => api.post(`${V1}/users/${userId}/roles`, { role_ids });
// Revoking lives on the RBAC router: see `revokeUserRole` in modules/administration/api.
export const toggleSuperuser = (userId: number) => api.patch(`${V1}/users/${userId}/superuser`);

export const downloadTemplate = () => downloadFile(`${V1}/onboarding/template`, "onboarding_template.csv");
export const bulkUpload = (form: FormData) => api.post(`${V1}/onboarding/bulk-upload`, form, { timeout: 5 * 60_000 });
export const listOnboardingBatches = () => get<OnboardingBatch[]>(`${V1}/onboarding/batches`);
export const getOnboardingBatch = (id: number) => get<OnboardingBatchDetail>(`${V1}/onboarding/batches/${id}`);
export interface ActivationListParams extends StaffListParams {
  /** Omit to list accounts in every state. */
  status?: ActivationStatus;
}
/** Accounts by activation state. `search` matches name, username, email,
 * IPPIS or file number; `total` counts every match, not just this page. */
export const listActivations = async ({ search, status, skip, limit }: ActivationListParams, signal?: AbortSignal) =>
  (await api.get<ActivationPage>(`${V1}/onboarding/activations`, {
    params: { search: search || undefined, status, skip, limit },
    signal,
  })).data;
/** One account's activation state, for the row-level "View" action. */
export const getUserActivationStatus = (userId: number) =>
  get<ActivationRead>(`${V1}/onboarding/users/${userId}/activation-status`);
/** Counts accounts in each activation state. Pass `batchId` to limit it to one
 * onboarding batch; omit it for the whole organization. */
export const getActivationSummary = (batchId?: number) =>
  get<ActivationSummary>(`${V1}/onboarding/activation-summary`, batchId ? { batch_id: batchId } : undefined);
