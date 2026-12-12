// Proposed contract: the API has no leave module yet. See docs/backend-contract.md.
export type LeaveStatus =
  | "PENDING_REVIEW"
  | "PENDING_RECOMMENDATION"
  | "PENDING_APPROVAL"
  | "APPROVED"
  | "REJECTED"
  | "CANCELLED";

export type LeaveAction = "review" | "recommend" | "approve" | "reject" | "cancel";

export interface LeaveRequest {
  id: number;
  applicant: { id: number; full_name: string; department_name: string | null; unit_name: string | null };
  leave_type_id: number;
  leave_type_name: string;
  start_date: string;
  end_date: string;
  working_days: number;
  reason: string | null;
  status: LeaveStatus;
  /** Decided by the server from permission, scope, stage and ownership. */
  allowed_actions: LeaveAction[];
  created_at: string;
}

export interface LeaveBalance {
  leave_type_id: number;
  leave_type_name: string;
  entitled_days: number;
  used_days: number;
  pending_days: number;
  remaining_days: number;
}

export interface LeavePage {
  items: LeaveRequest[];
  total: number;
  page: number;
  page_size: number;
}

export type QueueStage = "review" | "recommendation" | "approval";
