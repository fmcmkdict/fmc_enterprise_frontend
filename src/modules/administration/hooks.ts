import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { authKeys } from "@/modules/auth/useAuth";
import { staffKeys } from "@/modules/staff/hooks";
import { listPermissions, listRoles, resendActivation, searchUserByIppis } from "./api";

export const adminKeys = {
  all: ["admin"] as const,
  roles: ["admin", "roles"] as const,
  permissions: ["admin", "permissions"] as const,
  userSearch: (ippis: string) => ["admin", "user-search", ippis] as const,
};

export function useRoles() {
  return useQuery({ queryKey: adminKeys.roles, queryFn: listRoles });
}

export const usePermissions = () => useQuery({ queryKey: adminKeys.permissions, queryFn: listPermissions });

/** Looks a user up by IPPIS number. Idle until `ippis` is set; "not found" is an
 * ordinary answer, so it is never retried. */
export const useUserSearch = (ippis: string) =>
  useQuery({
    queryKey: adminKeys.userSearch(ippis),
    queryFn: () => searchUserByIppis(ippis),
    enabled: ippis.length > 0,
    retry: false,
    staleTime: 0,
  });

export function useResendActivation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: resendActivation,
    // Also on failure: the API may have issued the new link before erroring.
    onSettled: () => queryClient.invalidateQueries({ queryKey: staffKeys.onboarding }),
  });
}

export function useRefreshAccess() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: adminKeys.all }),
      queryClient.invalidateQueries({ queryKey: authKeys.me }),
    ]);
}
