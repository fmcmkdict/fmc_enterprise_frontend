import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import { getBatch, getMyPayslip, getProgress, listAllPayslips, listBatches, listMyPayslips, type ListFilters } from "./api";

export const payslipKeys = {
  all: ["payslips"] as const,
  mine: (f: ListFilters) => ["payslips", "mine", f] as const,
  history: ["payslips", "my-history"] as const,
  mineOne: (id: string) => ["payslips", "mine", id] as const,
  list: (f: ListFilters) => ["payslips", "all", f] as const,
  batches: (f: ListFilters) => ["payslips", "batches", f] as const,
  batch: (id: string, page: number) => ["payslips", "batch", id, page] as const,
  progress: (id: string) => ["payslips", "progress", id] as const,
};

// Salary data should not linger in memory after the page is left.
const SENSITIVE = { gcTime: 60_000 };

export const useMyPayslips = (filters: ListFilters) =>
  useQuery({ queryKey: payslipKeys.mine(filters), queryFn: () => listMyPayslips(filters), placeholderData: keepPreviousData, ...SENSITIVE });

// Search and summary counts need every payroll period. Only fetch metadata, never the PDFs.
export const useMyPayslipHistory = () =>
  useQuery({
    queryKey: payslipKeys.history,
    ...SENSITIVE,
    queryFn: async ({ signal }) => {
      const first = await listMyPayslips({ page: 1, page_size: 50 }, signal);
      const items = [...first.items];
      const pages = Math.ceil(first.total / first.page_size);
      for (let page = 2; page <= pages; page++) {
        const next = await listMyPayslips({ page, page_size: first.page_size }, signal);
        items.push(...next.items);
      }
      return items.sort((a, b) =>
        (b.published_at ?? b.created_at).localeCompare(a.published_at ?? a.created_at),
      );
    },
  });

export const useMyPayslip = (id: string) =>
  useQuery({ queryKey: payslipKeys.mineOne(id), queryFn: () => getMyPayslip(id), ...SENSITIVE });

export const useAllPayslips = (filters: ListFilters) =>
  useQuery({ queryKey: payslipKeys.list(filters), queryFn: () => listAllPayslips(filters), placeholderData: keepPreviousData, ...SENSITIVE });

export const useBatches = (filters: ListFilters) =>
  useQuery({ queryKey: payslipKeys.batches(filters), queryFn: () => listBatches(filters), placeholderData: keepPreviousData });

export const isProcessing = (status?: string) => status === "UPLOADED" || status === "PROCESSING";

export const useBatch = (id: string, page: number) =>
  useQuery({
    queryKey: payslipKeys.batch(id, page),
    queryFn: () => getBatch(id, page),
    placeholderData: keepPreviousData,
    // Poll only while the server is still splitting the PDF.
    refetchInterval: (query) => (isProcessing(query.state.data?.status) ? 3000 : false),
    ...SENSITIVE,
  });

export const useProgress = (id: string, enabled: boolean) =>
  useQuery({ queryKey: payslipKeys.progress(id), queryFn: () => getProgress(id), enabled, refetchInterval: enabled ? 3000 : false });

export function useRefreshPayslips() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: payslipKeys.all });
}
