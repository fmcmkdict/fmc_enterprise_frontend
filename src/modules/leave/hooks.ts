import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import { listMyBalances, listMyRequests, listRequests, type LeaveFilters } from "./api";

export const leaveKeys = {
  all: ["leave"] as const,
  balances: ["leave", "balances"] as const,
  mine: (f: LeaveFilters) => ["leave", "mine", f] as const,
  queue: (f: LeaveFilters) => ["leave", "queue", f] as const,
};

export const useMyBalances = () => useQuery({ queryKey: leaveKeys.balances, queryFn: listMyBalances });

export const useMyRequests = (filters: LeaveFilters) =>
  useQuery({ queryKey: leaveKeys.mine(filters), queryFn: () => listMyRequests(filters), placeholderData: keepPreviousData });

export const useLeaveQueue = (filters: LeaveFilters) =>
  useQuery({ queryKey: leaveKeys.queue(filters), queryFn: () => listRequests(filters), placeholderData: keepPreviousData });

export function useRefreshLeave() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: leaveKeys.all });
}
