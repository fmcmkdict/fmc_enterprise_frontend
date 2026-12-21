import { useQuery } from "@tanstack/react-query";

export interface PayslipStats {
  total_available: number;
  total_this_year: number;
  year: number;
}

/** Dummy stand-in for a fictional `GET /api/v1/payslips/me/stats` endpoint. */
export async function fetchPayslipStats(): Promise<PayslipStats> {
  await new Promise((resolve) => setTimeout(resolve, 500));
  return { total_available: 47, total_this_year: 11, year: new Date().getFullYear() };
}

export const usePayslipStats = () =>
  useQuery({ queryKey: ["payslips", "mine", "stats"], queryFn: fetchPayslipStats, gcTime: 60_000 });
