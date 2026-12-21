import { useQuery } from "@tanstack/react-query";

export interface LatestPayslip {
  id: string;
  payroll_year: number;
  payroll_month: number;
  published_at: string;
  file_size: number;
}

/** Dummy stand-in for a fictional `GET /api/v1/payslips/me/latest` endpoint. */
export async function fetchLatestPayslip(): Promise<LatestPayslip> {
  await new Promise((resolve) => setTimeout(resolve, 600));
  return {
    id: "psl_2026_11",
    payroll_year: 2026,
    payroll_month: 11,
    published_at: "2026-11-28T09:30:00Z",
    file_size: 184_320,
  };
}

/** Dummy stand-in for a fictional `GET /api/v1/payslips/me/latest/download` endpoint. */
export async function downloadLatestPayslip(_payslip: LatestPayslip) {
  await new Promise((resolve) => setTimeout(resolve, 800));
}

export const useLatestPayslip = () =>
  useQuery({ queryKey: ["payslips", "mine", "latest"], queryFn: fetchLatestPayslip, gcTime: 60_000 });
