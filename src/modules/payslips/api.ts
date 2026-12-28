import api from "@/api/api";
import { downloadFile } from "@/lib/download";
import { periodLabel } from "@/lib/format";
import type { Batch, BatchDetail, Page, Payslip, Progress } from "./types";

const BASE = "/api/v1/payslips";

export interface ListFilters { year?: number; month?: number; status?: string; page?: number; page_size?: number }

const get = async <T>(url: string, params?: object) => (await api.get<T>(url, { params })).data;

export const listMyPayslips = async (filters: ListFilters, signal?: AbortSignal) =>
  (await api.get<Page<Payslip>>(`${BASE}/me`, { params: filters, signal })).data;
export const getMyPayslip = (id: string) => get<Payslip>(`${BASE}/me/${id}`);
export const setEmailPreference = (payslip_email_opt_in: boolean) =>
  api.patch(`${BASE}/me/notifications`, { payslip_email_opt_in });

const fileName = (p: Payslip) => `payslip-${periodLabel(p.payroll_year, p.payroll_month).replace(" ", "-")}.pdf`;
export const downloadMyPayslip = (p: Payslip) => downloadFile(`${BASE}/me/${p.id}/download`, fileName(p));
export const downloadAnyPayslip = (p: Payslip) => downloadFile(`${BASE}/${p.id}/download`, fileName(p));

export const listAllPayslips = (filters: ListFilters) => get<Page<Payslip>>(BASE, filters);
export const listBatches = (filters: ListFilters) => get<Page<Batch>>(`${BASE}/batches`, filters);
export const getBatch = (id: string, payslip_page: number) => get<BatchDetail>(`${BASE}/batches/${id}`, { payslip_page });
export const getProgress = (id: string) => get<Progress>(`${BASE}/batches/${id}/progress`);

export const uploadBatch = async (form: FormData, onProgress: (percent: number) => void) =>
  (
    await api.post<Batch>(`${BASE}/batches`, form, {
      timeout: 10 * 60_000, // payroll PDFs can be 50 MB
      onUploadProgress: (e) => e.total && onProgress(Math.round((e.loaded / e.total) * 100)),
    })
  ).data;

export type BatchAction = "process" | "rematch" | "submit" | "approve" | "publish" | "cancel";
export const batchAction = (id: string, action: BatchAction) => api.post(`${BASE}/batches/${id}/${action}`);
export const batchReasonAction = (id: string, action: "reject" | "archive", reason: string) =>
  api.post(`${BASE}/batches/${id}/${action}`, { reason });
export const deleteBatch = (id: string) => api.delete(`${BASE}/batches/${id}`);

export const assignGroup = (batchId: string, groupId: string, ippis_number: string) =>
  api.post(`${BASE}/batches/${batchId}/groups/${groupId}/assign`, { ippis_number });
export const discardGroup = (batchId: string, groupId: string) =>
  api.post(`${BASE}/batches/${batchId}/groups/${groupId}/discard`);
export const discardPayslip = (batchId: string, payslipId: string) =>
  api.post(`${BASE}/batches/${batchId}/payslips/${payslipId}/discard`);

export const resendEmail = (id: string) => api.post(`${BASE}/${id}/resend-email`);
export const replacePayslip = (id: string, form: FormData) =>
  api.post(`${BASE}/${id}/replace`, form, { timeout: 5 * 60_000 });
export const approveReplacement = (id: string) => api.post(`${BASE}/${id}/approve-replacement`);
export const rejectReplacement = (id: string, reason: string) => api.post(`${BASE}/${id}/reject-replacement`, { reason });
