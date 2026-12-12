import api from "@/api/api";
import type { LeaveAction, LeaveBalance, LeavePage, LeaveRequest, QueueStage } from "./types";

const BASE = "/api/v1/leave";

export interface LeaveFilters { stage?: QueueStage; status?: string; page?: number; page_size?: number }

export const listMyBalances = async () => (await api.get<LeaveBalance[]>(`${BASE}/balances/me`)).data;

export const listMyRequests = async (params: LeaveFilters) =>
  (await api.get<LeavePage>(`${BASE}/requests/me`, { params })).data;

/** The server limits results to the caller's department or unit scope. */
export const listRequests = async (params: LeaveFilters) =>
  (await api.get<LeavePage>(`${BASE}/requests`, { params })).data;

export const applyForLeave = async (body: { leave_type_id: number; start_date: string; end_date: string; reason: string }) =>
  (await api.post<LeaveRequest>(`${BASE}/requests`, body)).data;

export const actOnRequest = (id: number, action: LeaveAction, comment?: string) =>
  api.post(`${BASE}/requests/${id}/${action}`, { comment: comment || null });
