import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import { getOnboardingBatch, listDepartments, listOnboardingBatches, listStaff, listUnits } from "./api";

export const staffKeys = {
  all: ["staff"] as const,
  departments: ["staff", "departments"] as const,
  units: ["staff", "units"] as const,
  people: (skip: number, limit: number) => ["staff", "people", skip, limit] as const,
  onboarding: ["staff", "onboarding"] as const,
};

export const useDepartments = (enabled = true) => useQuery({ queryKey: staffKeys.departments, queryFn: listDepartments, enabled });
export const useUnits = (enabled = true) => useQuery({ queryKey: staffKeys.units, queryFn: listUnits, enabled });

export const useStaff = (skip: number, limit: number) =>
  useQuery({ queryKey: staffKeys.people(skip, limit), queryFn: () => listStaff(skip, limit), placeholderData: keepPreviousData });

export const useOnboardingBatches = () =>
  useQuery({
    queryKey: staffKeys.onboarding,
    queryFn: listOnboardingBatches,
    refetchInterval: (q) => (q.state.data?.some((b) => ["PENDING", "PROCESSING"].includes(b.status)) ? 4000 : false),
  });

export const useOnboardingBatch = (id: number | null) =>
  useQuery({ queryKey: [...staffKeys.onboarding, id], queryFn: () => getOnboardingBatch(id!), enabled: id !== null });

export function useRefreshStaff() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: staffKeys.all });
}
