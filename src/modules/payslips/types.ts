// Mirrors src/payslips/schemas.py in the API.
export interface Page<T> { items: T[]; total: number; page: number; page_size: number }

export interface Payslip {
  id: string; batch_id: string; user_id: number | null; ippis_number: string | null;
  page_start: number; page_end: number; file_size: number | null; status: string; version: number;
  payroll_year: number | null; payroll_month: number | null; published_at: string | null;
  available: boolean; email_status: string | null; created_at: string;
}

export interface Batch {
  id: string; payroll_year: number; payroll_month: number; description: string | null;
  original_filename: string; file_size: number; page_count: number; status: string;
  staff_matched: number; unmatched: number; duplicates: number; upload_failed: number;
  pages_unassigned: number; missing_staff_count: number; expected_staff_count: number | null;
  uploaded_by_id: number | null; replaces_batch_id: string | null;
  submitted_at: string | null; published_at: string | null; created_at: string;
}

export interface PageGroup {
  id: string; page_start: number; page_end: number; extracted_ippis: string | null;
  reason: string; resolution: string;
}

export interface BatchDetail extends Batch {
  groups: PageGroup[];
  approvals: { id: string; action: string; actor_label: string; reason: string | null; created_at: string }[];
  errors: { id: string; stage: string; message: string; created_at: string }[];
  payslips: Payslip[];
  payslip_total: number;
}

export interface Progress {
  batch_id: string; status: string; page_count: number; staff_matched: number; unmatched: number;
  duplicates: number; upload_failed: number; pages_unassigned: number; stored: number; published: number;
}

export const BATCH_STATUSES = [
  "UPLOADED", "PROCESSING", "PROCESSING_FAILED", "PROCESSING_COMPLETED", "PENDING_APPROVAL",
  "APPROVED", "REJECTED", "PUBLISHED", "CANCELLED", "ARCHIVED", "SUPERSEDED",
];
