import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import { getActivationSummary, getOnboardingBatch, getUserActivationStatus, listDepartments, listOnboardingBatches, listPendingActivations, listStaff, listUnits, type StaffListParams } from "./api";

export const staffKeys = {
  all: ["staff"] as const,
  departments: ["staff", "departments"] as const,
  units: ["staff", "units"] as const,
  people: (params: StaffListParams) => ["staff", "people", params] as const,
  onboarding: ["staff", "onboarding"] as const,
  pendingActivations: ["staff", "onboarding", "activations", "PENDING"] as const,
  activationSummary: (batchId?: number) => ["staff", "onboarding", "activation-summary", batchId ?? null] as const,
  activationStatus: (userId: number | null) => ["staff", "onboarding", "activation-status", userId] as const,
};

export const useDepartments = (enabled = true) => useQuery({ queryKey: staffKeys.departments, queryFn: listDepartments, enabled });
export const useUnits = (enabled = true) => useQuery({ queryKey: staffKeys.units, queryFn: listUnits, enabled });

export const useStaff = (params: StaffListParams) =>
  useQuery({
    queryKey: staffKeys.people(params),
    queryFn: ({ signal }) => listStaff(params, signal),
  });

export const useOnboardingBatches = () =>
  useQuery({
    queryKey: staffKeys.onboarding,
    queryFn: listOnboardingBatches,
    refetchInterval: (q) => (q.state.data?.some((b) => ["PENDING", "PROCESSING"].includes(b.status)) ? 4000 : false),
  });

export const useOnboardingBatch = (id: number | null) =>
  useQuery({ queryKey: [...staffKeys.onboarding, id], queryFn: () => getOnboardingBatch(id!), enabled: id !== null });

export const usePendingActivations = (params: StaffListParams) =>
  useQuery({
    queryKey: [...staffKeys.pendingActivations, params],
    queryFn: ({ signal }) => listPendingActivations(params, signal),
    // Keeps the table on screen while the next page or search loads.
    placeholderData: keepPreviousData,
  });

/** One account's activation state. Idle until `userId` is set. */
export const useUserActivationStatus = (userId: number | null) =>
  useQuery({
    queryKey: staffKeys.activationStatus(userId),
    queryFn: () => getUserActivationStatus(userId!),
    enabled: userId !== null,
  });

/** Activation counts, for the whole organization or one onboarding batch. */
export const useActivationSummary = (batchId?: number) =>
  useQuery({ queryKey: staffKeys.activationSummary(batchId), queryFn: () => getActivationSummary(batchId) });

export function useRefreshStaff() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: staffKeys.all });
}
